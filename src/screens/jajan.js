// Layar Cek Jajanan: menilai kadar gula, garam, dan lemak jajanan dari label gizi
// memakai API CekJajan milik Kelompok MandaBita (lihat cekJajanCepat di ApiService.js).
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { AppBar, Button, C, Card, ErrorBox, F, Field, NADA, Screen, s } from '../components/ui';
import { koma } from './anak';

// Warna dari field "warna" di respons CekJajan
function nadaWarna(warna) {
  const w = String(warna || '').toLowerCase();
  if (w.startsWith('#')) return { bg: `${w}1A`, fg: w };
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

function Lencana({ label, warna, besar }) {
  const n = nadaWarna(warna);
  return (
    <View style={[s.chip, { backgroundColor: n.bg }, besar && { paddingHorizontal: 14, paddingVertical: 8 }]}>
      <Text style={[s.chipText, { color: n.fg }, besar && { fontSize: 15, fontFamily: F.semibold }]}>{label || '-'}</Text>
    </View>
  );
}

const NAMA_ZAT = { gula: 'Gula', garam: 'Garam', lemak: 'Lemak' };

function Hasil({ data }) {
  const p = data.penanda || {};
  const n = nadaWarna(p.warna);
  const zat = data.penanda_zat || {};
  const ggl = data.ggl_per_sajian || {};
  return (
    <Card style={[s.shadowCard, { padding: 16 }]}>
      <Text style={[s.h3, { marginBottom: 14 }]}>Hasil penilaian</Text>

      <View style={[s.row, { gap: 14, marginBottom: 16 }]}>
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: n.fg, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{data.nutri_level || '-'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.small}>Nutri-level</Text>
          <Text style={{ fontFamily: F.bold, fontSize: 22, color: n.fg }}>{p.label || '-'}</Text>
        </View>
      </View>

      {Object.keys(NAMA_ZAT).map((k) => (zat[k] ? (
        <View key={k} style={[s.row, { justifyContent: 'space-between', paddingVertical: 8, borderTopWidth: 1, borderColor: C.border }]}>
          <Text style={[s.body, { fontFamily: F.medium }]}>{NAMA_ZAT[k]}</Text>
          <Lencana label={zat[k].label} warna={zat[k].warna} />
        </View>
      ) : null))}

      <Text style={[s.label, { marginTop: 12 }]}>Kandungan per sajian</Text>
      <View style={[s.row, { gap: 8 }]}>
        <View style={s.stat}><Text style={s.statValue}>{koma(ggl.gula_g)} g</Text><Text style={s.statLabel}>Gula</Text></View>
        <View style={s.stat}><Text style={s.statValue}>{koma(ggl.garam_g)} g</Text><Text style={s.statLabel}>Garam</Text></View>
        <View style={s.stat}><Text style={s.statValue}>{koma(ggl.lemak_g)} g</Text><Text style={s.statLabel}>Lemak</Text></View>
      </View>

      {data.ringkasan ? <Text style={[s.body, { marginTop: 14, lineHeight: 20 }]}>{data.ringkasan}</Text> : null}
      {data.disclaimer ? (
        <Text style={[s.small, { marginTop: 12, lineHeight: 16, fontStyle: 'italic' }]}>{data.disclaimer}</Text>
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
        <Pressable key={v} onPress={() => gantiSatuan(v)}
          style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: satuan === v ? C.primary : C.bg }}>
          <Text style={{ fontFamily: F.medium, fontSize: 12, color: satuan === v ? C.white : C.muted }}>{v}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
          <AppBar title="Cek Jajanan" onBack={() => navigation.goBack()} />

          <Text style={[s.muted, { textAlign: 'center', marginBottom: 16 }]}>Isi dari label informasi nilai gizi kemasan</Text>

          <Field label="Takaran saji" icon="ruler" placeholder={satuan === 'g' ? 'contoh: 30' : 'contoh: 200'}
            keyboardType="decimal-pad" value={f.takaranSaji} onChangeText={ubah('takaranSaji')}
            error={err.takaranSaji} right={pilihSatuan} />
          <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
            <Field style={{ flex: 1 }} label="Gula (g)" icon="apple" placeholder="6" keyboardType="decimal-pad"
              value={f.gula} onChangeText={ubah('gula')} error={err.gula} />
            <Field style={{ flex: 1 }} label="Lemak (g)" icon="activity" placeholder="7" keyboardType="decimal-pad"
              value={f.lemak} onChangeText={ubah('lemak')} error={err.lemak} />
          </View>
          <Field label="Natrium (mg)" icon="activity" placeholder="110" keyboardType="decimal-pad"
            value={f.natrium} onChangeText={ubah('natrium')} error={err.natrium} />

          {error ? <ErrorBox message={error} onRetry={nilai} /> : null}
          {hasil ? <Hasil data={hasil} /> : null}

          <Button title="Nilai Jajanan" onPress={nilai} loading={loading} style={{ marginTop: 4 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
