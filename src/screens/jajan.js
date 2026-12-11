// Layar Cek Jajanan: menilai kadar gula, garam, dan lemak jajanan dari label gizi
// memakai API CekJajan milik Kelompok MandaBita (lihat cekJajanCepat di ApiService.js).
import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { AppBar, Bubble, Button, C, Card, Chip, ErrorBox, F, Field, InfoBox, Loading, Maskot, NADA, Screen, s } from '../components/ui';
import { KolomWaktu } from '../components/pemilihWaktu';
import { FormShell, PesanForm, PilihAnak } from '../components/formulir';
import { PERILAKU_KEYBOARD } from '../components/lembarAksi';
import { awalHari, ymdLokal } from '../utils/waktu';
import { LABEL_PERKIRAAN, nadaNutri } from './riwayatJajan';
import { koma } from './anak';

// Warna dari field "warna" di respons CekJajan
function nadaWarna(warna) {
  const w = String(warna || '').toLowerCase();
  if (w.startsWith('#')) return { bg: `${w}1A`, fg: w, teks: w };
  if (w.includes('merah')) return NADA.red;
  if (w.includes('kuning') || w.includes('oranye')) return NADA.orange;
  if (w.includes('hijau')) return NADA.green;
  return NADA.primary;
}

// Terima koma atau titik sebagai pemisah desimal
const angka = (t) => Number(String(t).trim().replace(',', '.'));

function validasi(f) {
  const err = {};
  const cek = (key, nama, boleh0) => {
    const t = String(f[key]).trim();
    const v = angka(t);
    if (!t) err[key] = `${nama} wajib diisi.`;
    else if (!Number.isFinite(v)) err[key] = `${nama} harus berupa angka.`;
    else if (boleh0 ? v < 0 : v <= 0) err[key] = `${nama} harus ${boleh0 ? '0 atau lebih' : 'lebih dari 0'}.`;
  };
  cek('takaranSaji', 'Takaran saji', false);
  cek('gula', 'Gula', true);
  cek('natrium', 'Natrium', true);
  cek('lemak', 'Lemak', true);
  return err;
}

function Lencana({ label, warna }) {
  const n = nadaWarna(warna);
  return (
    <View style={[s.chip, { backgroundColor: n.bg, alignSelf: 'center' }]}>
      <Text style={[s.chipText, { color: n.teks }]}>{label || '-'}</Text>
    </View>
  );
}

const NAMA_ZAT = { gula: 'Gula', garam: 'Garam', lemak: 'Lemak' };

// Kotak berwarna per zat: jumlah per sajian dan penanda dari CekJajan
function KotakZat({ nama, nilai, penanda }) {
  const n = nadaWarna(penanda?.warna);
  return (
    <View style={{ flex: 1, borderRadius: 18, backgroundColor: n.bg, paddingVertical: 12, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontFamily: F.judul, fontSize: 18, color: n.teks }}>{koma(nilai)} g</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 11, color: n.teks }}>{nama}</Text>
      {penanda?.label ? <Text style={{ fontFamily: F.semibold, fontSize: 10, color: n.teks }}>{penanda.label}</Text> : null}
    </View>
  );
}

function Hasil({ data }) {
  const p = data.penanda || {};
  const n = nadaWarna(p.warna);
  const zat = data.penanda_zat || {};
  const ggl = data.ggl_per_sajian || {};
  return (
    <Card style={{ padding: 18, borderRadius: 28 }}>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 14 }]}>
        <Text style={s.h3}>Hasil penilaian</Text>
        <Lencana label={p.label} warna={p.warna} />
      </View>

      <View style={[s.row, { gap: 14, marginBottom: 14 }]}>
        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: n.fg, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.judul, fontSize: 28, color: C.white }}>{data.nutri_level || '-'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.small}>Nutri-level</Text>
          <Text style={{ fontFamily: F.judul, fontSize: 20, color: n.teks }}>{p.label || '-'}</Text>
        </View>
      </View>

      <Text style={[s.label, { marginLeft: 0 }]}>Kandungan per sajian</Text>
      <View style={[s.row, { gap: 8, alignItems: 'stretch' }]}>
        {Object.keys(NAMA_ZAT).map((k) => (
          <KotakZat key={k} nama={NAMA_ZAT[k]} nilai={ggl[`${k}_g`]} penanda={zat[k]} />
        ))}
      </View>

      {data.ringkasan ? <Text style={[s.muted, { marginTop: 14, fontSize: 13, lineHeight: 20 }]}>{data.ringkasan}</Text> : null}
      {data.disclaimer ? (
        <Text style={[s.small, { marginTop: 10, lineHeight: 16, fontStyle: 'italic' }]}>{data.disclaimer}</Text>
      ) : null}
    </Card>
  );
}

const KOSONG = { takaranSaji: '', gula: '', natrium: '', lemak: '' };

export function CekJajanScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  // Tombol simpan hanya untuk orang tua yang login. Tanpa login, Cek Jajanan tetap bisa dipakai.
  const bolehSimpan = Boolean(auth) && role === 'orang_tua';
  const [f, setF] = useState(KOSONG);
  const [satuan, setSatuan] = useState('g');
  const [err, setErr] = useState({});
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Hasil lama dihapus begitu input berubah agar tidak menampilkan penilaian yang tidak cocok
  const ubah = (key) => (v) => {
    setF((x) => ({ ...x, [key]: v }));
    setErr((x) => ({ ...x, [key]: undefined }));
    setHasil(null);
  };
  const gantiSatuan = (v) => { setSatuan(v); setHasil(null); };

  // API hanya dipanggil di sini, saat tombol ditekan (batas 60 request per menit)
  async function nilai() {
    const e = validasi(f);
    setErr(e);
    setError('');
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      // Angka yang sama dengan yang dikirim ke CekJajan disimpan bersama hasilnya untuk riwayat jajan
      const input = {
        takaranSaji: angka(f.takaranSaji),
        satuan,
        gula: angka(f.gula),
        natrium: angka(f.natrium),
        lemak: angka(f.lemak),
      };
      const data = await Api.cekJajanCepat(input);
      setHasil({ data, input });
    } catch (ex) {
      setHasil(null);
      setError(pesanUntukPengguna(ex));
    } finally {
      setLoading(false);
    }
  }

  const pilihSatuan = (
    <View style={[s.row, { gap: 4 }]}>
      {['g', 'ml'].map((v) => (
        <Pressable key={v} onPress={() => gantiSatuan(v)} hitSlop={4}
          style={{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, backgroundColor: satuan === v ? C.primary : C.white }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 11, color: satuan === v ? C.text : C.muted }}>{v}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={PERILAKU_KEYBOARD}>
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
          <AppBar title="Cek Jajanan" onBack={() => navigation.goBack()} />

          <Text style={{ fontFamily: F.judulSemi, fontSize: 15, color: C.text, marginBottom: 14 }}>
            Isi kandungan gizi dari label di kemasan jajanan.
          </Text>

          <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
            <View style={{ flex: 1 }}>
              {/* tinggi baris label disamakan dengan kolom Gula supaya kedua kolom sejajar */}
              <View style={[s.row, { justifyContent: 'space-between', height: 24, marginBottom: 6 }]}>
                <Text style={[s.label, { marginBottom: 0 }]}>Takaran saji</Text>
                {pilihSatuan}
              </View>
              <Field icon="scale" placeholder={satuan === 'g' ? '30' : '200'}
                keyboardType="decimal-pad" value={f.takaranSaji} onChangeText={ubah('takaranSaji')} error={err.takaranSaji} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={[s.row, { height: 24, marginBottom: 6 }]}>
                <Text style={[s.label, { marginBottom: 0 }]}>Gula (g)</Text>
              </View>
              <Field icon="apple" placeholder="6" keyboardType="decimal-pad"
                value={f.gula} onChangeText={ubah('gula')} error={err.gula} />
            </View>
          </View>
          <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
            <Field style={{ flex: 1 }} label="Natrium (mg)" icon="scale" placeholder="110" keyboardType="decimal-pad"
              value={f.natrium} onChangeText={ubah('natrium')} error={err.natrium} />
            <Field style={{ flex: 1 }} label="Lemak (g)" icon="scale" placeholder="7" keyboardType="decimal-pad"
              value={f.lemak} onChangeText={ubah('lemak')} error={err.lemak} />
          </View>

          {error ? <ErrorBox message={error} onRetry={nilai} /> : null}
          {hasil ? <Hasil data={hasil.data} /> : null}
          {hasil && bolehSimpan ? (
            <Button title="Simpan ke riwayat anak" variant="secondary" style={{ marginBottom: 4 }}
              onPress={() => navigation.navigate('SimpanJajan', { input: hasil.input, hasil: hasil.data, childId: route.params?.child?.id })} />
          ) : null}
          {hasil && !auth ? (
            <Button title="Masuk untuk menyimpan ke riwayat anak" variant="secondary" style={{ marginBottom: 4 }}
              onPress={() => navigation.navigate('Login')} />
          ) : null}

          <View style={[s.row, { gap: 6, marginVertical: 16 }]}>
            <Maskot pose="berpikir" size={88} />
            <Bubble text="Cek dulu sebelum jajan ya! 🍭" />
          </View>

          <Button title="Nilai Jajanan" onPress={nilai} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// ---------- Simpan hasil Cek Jajanan ke riwayat anak (orang tua) ----------
// params: input (angka label gizi yang dikirim ke CekJajan), hasil (respons CekJajan apa adanya), childId (opsional)
export function SimpanJajanScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { anak, terpilih } = useAnak();
  const { input, hasil, childId: anakAwal } = route.params;
  const [childId, setChildId] = useState(anakAwal || terpilih?.id || null);
  const [nama, setNama] = useState('');
  const [tanggal, setTanggal] = useState(awalHari());
  const [porsi, setPorsi] = useState('1');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tersimpan, setTersimpan] = useState(null);
  useEffect(() => { if (!childId && terpilih) setChildId(terpilih.id); }, [childId, terpilih]);
  const hapusError = (k) => setErrors((e) => ({ ...e, [k]: undefined }));

  function validate() {
    const e = {};
    const p = angka(porsi);
    if (!childId) e.child = 'Pilih anak.';
    if (nama.trim().length < 2) e.nama = 'Tulis nama jajanan, minimal 2 huruf.';
    if (!tanggal) e.tanggal = 'Pilih tanggal makan.';
    else if (ymdLokal(tanggal) > ymdLokal()) e.tanggal = 'Tanggal makan tidak boleh setelah hari ini.';
    if (!String(porsi).trim()) e.porsi = 'Isi jumlah porsi.';
    else if (!Number.isFinite(p) || p <= 0) e.porsi = 'Jumlah porsi harus angka lebih dari 0.';
    else if (p > 20) e.porsi = 'Jumlah porsi terlalu banyak. Periksa lagi.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await Api.createSnackLog(auth.token, {
        childId,
        eatenAt: ymdLokal(tanggal),
        name: nama.trim(),
        servingSize: input.takaranSaji,
        servingUnit: input.satuan,
        portions: angka(porsi),
        gula: input.gula,
        natrium: input.natrium,
        lemak: input.lemak,
        hasil,
      });
      setTersimpan((anak || []).find((a) => a.id === childId) || { id: childId, name: 'anak' });
    } catch (e) {
      if (e.fields) {
        const fl = e.fields;
        setErrors({ child: fl.child, nama: fl.name, tanggal: fl.eaten_at, porsi: fl.portions });
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const back = () => navigation.goBack();
  if (tersimpan) {
    return (
      <FormShell title="Tersimpan" onBack={back}>
        <View style={{ alignItems: 'center', marginVertical: 16 }}>
          <Maskot pose="senang" size={120} />
          <Text style={[s.h2, { marginTop: 12, textAlign: 'center' }]}>{nama.trim()} tersimpan di riwayat jajan {tersimpan.name}</Text>
        </View>
        <InfoBox text={`${LABEL_PERKIRAAN}.`} />
        <Button title="Lihat Riwayat Jajan" onPress={() => navigation.replace('AnakDetail', { child: tersimpan, bagian: 'jajan' })} />
        <Button title="Cek Jajanan Lain" variant="secondary" onPress={back} style={{ marginTop: 12 }} />
      </FormShell>
    );
  }
  if (!anak) return <Screen><View style={s.content}><AppBar title="Simpan ke Riwayat" onBack={back} /></View><Loading /></Screen>;

  const p = angka(porsi);
  const kali = Number.isFinite(p) && p > 0 ? p : 0;
  return (
    <FormShell title="Simpan ke Riwayat" onBack={back}>
      <Card style={{ padding: 16 }}>
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
          <Text style={s.h3}>Label gizi per sajian</Text>
          {hasil?.nutri_level ? <Chip label={`Level ${hasil.nutri_level}`} tone={nadaNutri(hasil.nutri_level)} /> : null}
        </View>
        <Text style={s.small}>{`Takaran saji ${koma(input.takaranSaji)} ${input.satuan}`}</Text>
        <Text style={s.small}>{`Gula ${koma(input.gula)} g · Natrium ${koma(input.natrium)} mg · Lemak ${koma(input.lemak)} g`}</Text>
        {kali ? (
          <Text style={[s.small, { marginTop: 6, fontFamily: F.semibold, color: C.text }]}>
            {`Untuk ${koma(kali)} porsi: gula ${koma(Math.round(input.gula * kali * 10) / 10)} g, natrium ${koma(Math.round(input.natrium * kali * 10) / 10)} mg, lemak ${koma(Math.round(input.lemak * kali * 10) / 10)} g`}
          </Text>
        ) : null}
      </Card>
      <PilihAnak anak={anak} value={childId} onChange={(id) => { setChildId(id); hapusError('child'); }} error={errors.child}
        onTambah={() => navigation.navigate('TambahAnak')} />
      {anak.length ? (
        <>
          <Field label="Nama jajanan" icon="cookie" value={nama} maxLength={100} onChangeText={(t) => { setNama(t); hapusError('nama'); }}
            error={errors.nama} placeholder="Contoh: wafer cokelat" />
          <KolomWaktu label="Tanggal makan" mode="date" value={tanggal} maximumDate={new Date()} error={errors.tanggal}
            onChange={(d) => { setTanggal(d); hapusError('tanggal'); }} />
          <Field label="Jumlah porsi yang dimakan" icon="scale" value={porsi} keyboardType="decimal-pad"
            onChangeText={(t) => { setPorsi(t); hapusError('porsi'); }} error={errors.porsi}
            hint="1 porsi = 1 takaran saji di label. Boleh pecahan, misalnya 0,5." />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: -6, marginBottom: 16 }}>
            {['0,5', '1', '2'].map((v) => <Chip key={v} label={`${v} porsi`} active={porsi === v} onPress={() => { setPorsi(v); hapusError('porsi'); }} />)}
          </View>
          <PesanForm teks={serverError} />
          <Button title="Simpan" onPress={simpan} loading={loading} />
        </>
      ) : null}
    </FormShell>
  );
}
