// Layar Cek Jajanan: menilai kadar gula, garam, dan lemak jajanan dari label gizi
// memakai API CekJajan milik Kelompok MandaBita (lihat cekJajanCepat di ApiService.js).
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { AppBar, Bubble, Button, C, Card, ErrorBox, F, Field, Maskot, NADA, Screen, s } from '../components/ui';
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

export function CekJajanScreen({ navigation }) {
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
      const data = await Api.cekJajanCepat({
        takaranSaji: angka(f.takaranSaji),
        satuan,
        gula: angka(f.gula),
        natrium: angka(f.natrium),
        lemak: angka(f.lemak),
      });
      setHasil(data);
    } catch (ex) {
      setHasil(null);
      setError(ex.message);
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
          <AppBar title="Cek Jajanan" onBack={() => navigation.goBack()} />

          <Text style={{ fontFamily: F.judulSemi, fontSize: 15, color: C.text, marginBottom: 14 }}>
            Isi kandungan gizi dari label di kemasan jajanan.
          </Text>

          <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
            <View style={{ flex: 1 }}>
              <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
                <Text style={[s.label, { marginBottom: 0 }]}>Takaran saji</Text>
                {pilihSatuan}
              </View>
              <Field icon="scale" placeholder={satuan === 'g' ? '30' : '200'}
                keyboardType="decimal-pad" value={f.takaranSaji} onChangeText={ubah('takaranSaji')} error={err.takaranSaji} />
            </View>
            <Field style={{ flex: 1 }} label="Gula (g)" icon="apple" placeholder="6" keyboardType="decimal-pad"
              value={f.gula} onChangeText={ubah('gula')} error={err.gula} />
          </View>
          <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
            <Field style={{ flex: 1 }} label="Natrium (mg)" icon="scale" placeholder="110" keyboardType="decimal-pad"
              value={f.natrium} onChangeText={ubah('natrium')} error={err.natrium} />
            <Field style={{ flex: 1 }} label="Lemak (g)" icon="scale" placeholder="7" keyboardType="decimal-pad"
              value={f.lemak} onChangeText={ubah('lemak')} error={err.lemak} />
          </View>

          {error ? <ErrorBox message={error} onRetry={nilai} /> : null}
          {hasil ? <Hasil data={hasil} /> : null}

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
