// Layar profil anak, riwayat pengukuran, form tambah data, dan hasil status gizi (wajib login)
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Bubble, Bulatan, Button, C, Card, Chip, Dekor, Empty, ErrorBox, F, Field, IconBox, InfoBox, Loading,
  Maskot, NADA, Screen, TombolIkon, nadaStatus, s,
} from '../components/ui';

// Batas yang sama dengan validasi di server (growth-service/pb_hooks/growth.js)
// Tinggi badan tidak dibatasi, cukup lebih dari 0.
const BATAS = { BERAT_MIN: 1, BERAT_MAKS: 150, USIA_MAKS: 228 };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const hariIni = () => new Date().toISOString().slice(0, 10);
export const tgl = (str) => (str || '').slice(0, 10);
const angka = (v) => Number(String(v).replace(',', '.'));
// Angka dengan koma desimal, contoh 11.2 -> "11,2"
export const koma = (x, d) => (x === null || x === undefined ? '-' : String(d === undefined ? x : Number(x).toFixed(d)).replace('.', ','));
const kapital = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');

export function tglIndo(str) {
  const t = tgl(str);
  if (!DATE_RE.test(t)) return t;
  const [y, m, d] = t.split('-');
  return `${Number(d)} ${BULAN[Number(m) - 1]} ${y}`;
}

export function bulanSejak(birth, sampai = new Date()) {
  const b = new Date(tgl(birth) + 'T00:00:00Z');
  return Math.floor((sampai.getTime() - b.getTime()) / 86400000 / 30.4375);
}

export function usiaTeks(birth) {
  const bulan = bulanSejak(birth);
  if (bulan < 12) return `${bulan} bulan`;
  return `${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan`;
}

// Usia ringkas untuk kartu anak, contoh "2 th 3 bln"
export function usiaSingkat(birth) {
  const bulan = bulanSejak(birth);
  if (bulan < 12) return `${bulan} bln`;
  return `${Math.floor(bulan / 12)} th ${bulan % 12} bln`;
}

const usiaBulanTeks = (bulan) => (bulan < 24 ? `${bulan} bulan` : `${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan`);
export const jenisKelamin = (sex) => (sex === 'L' ? 'Laki-laki' : 'Perempuan');

function validTanggal(str) {
  if (!DATE_RE.test(str)) return false;
  const d = new Date(str + 'T00:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

// Indikator yang ditampilkan per kelompok usia:
// balita (0-60 bulan): BB/U dan TB/U; anak & remaja (61-228 bulan): IMT/U dan TB/U
function indikatorUntuk(m) {
  return m.kelompok_usia === 'anak_remaja' ? ['imt_u', 'tb_u'] : ['bb_u', 'tb_u'];
}

// Satu label ringkas untuk chip: status pertama yang di luar normal, atau label normal
export function ringkasanStatus(m) {
  if (!m) return null;
  if (m.perlu_periksa) {
    const urutan = m.kelompok_usia === 'anak_remaja'
      ? ['status_imt_u', 'status_tb_u', 'status_bb_u'] : ['status_bb_u', 'status_tb_u'];
    for (const k of urutan) {
      const st = m[k];
      if (st && nadaStatus(st) !== 'green') return { label: kapital(st), tone: nadaStatus(st) };
    }
    return { label: 'Perlu dicek', tone: 'orange' };
  }
  return { label: m.kelompok_usia === 'anak_remaja' ? 'Gizi baik' : 'Normal', tone: 'green' };
}

// Ambil ulang data setiap kali layar dibuka
function useFocusLoad(fn) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async (isRefresh) => {
    if (isRefresh) setRefreshing(true);
    setError('');
    try {
      setData(await fn());
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
    }
  }, [fn]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { data, error, refreshing, reload: () => load(true) };
}

// Kartu hijau berisi ringkasan anak (dipakai di Beranda dan Profil Anak)
export function KartuAnak({ child, m, ring, statKetiga, usia, pose = 'ukur', onPress }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [{
      backgroundColor: C.greenCard, borderRadius: 28, padding: 20, marginBottom: 20, overflow: 'hidden',
    }, pressed && { opacity: 0.92 }]}>
      <Bulatan size={180} style={{ right: -50, top: -40 }} />
      <Bulatan size={120} opacity={0.1} style={{ right: -50, bottom: -70 }} />
      <Maskot pose={pose} size={92} style={{ position: 'absolute', right: 10, top: 18 }} />
      <Text style={{ fontFamily: F.judul, fontSize: 24, color: C.white, marginRight: 100 }} numberOfLines={1}>{child.name}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.white, marginTop: 4 }}>
        {jenisKelamin(child.sex)} · {usia || usiaSingkat(child.birth_date)}
      </Text>
      <View style={{ minHeight: 26, marginTop: 10, alignItems: 'flex-start' }}>
        {ring ? (
          <View style={[s.chip, { backgroundColor: C.white }]}>
            <Text style={[s.chipText, { color: NADA[ring.tone].teks }]}>{ring.tone === 'green' ? '🌱 ' : ''}{ring.label}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {[
          [m ? `${koma(m.weight_kg)} kg` : '-', 'Berat'],
          [m ? `${koma(m.height_cm)} cm` : '-', 'Tinggi'],
          statKetiga,
        ].map(([nilai, label]) => (
          <View key={label} style={{ flex: 1, height: 46, borderRadius: 16, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.22)' }}>
            <Text style={{ fontFamily: F.judulSemi, fontSize: 15, color: C.white }} numberOfLines={1}>{nilai}</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 10, color: C.white }}>{label}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

// ---------- Tab Anak ----------
export function AnakkuScreen({ navigation }) {
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getChildren(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useFocusLoad(fn);

  if (error && !data) return <Screen><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><Loading /></Screen>;
  return (
    <Screen>
      <FlatList
        contentContainerStyle={s.tabContent}
        data={data}
        keyExtractor={(c) => c.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
            <Text style={s.h1}>Anak</Text>
            <TombolIkon icon="plus" size={40} label="Tambah profil anak" onPress={() => navigation.navigate('TambahAnak')} />
          </View>
        )}
        ListEmptyComponent={(
          <Empty pose="halo" text="Belum ada profil anak. Tambahkan dulu untuk mulai mencatat pertumbuhan."
            action="Tambah Profil Anak" onAction={() => navigation.navigate('TambahAnak')} />
        )}
        renderItem={({ item }) => (
          <Card onPress={() => navigation.navigate('AnakDetail', { child: item })} style={[s.row, { gap: 12 }]}>
            <Avatar name={item.name} size={48} tone={item.sex === 'L' ? 'blue' : 'red'} />
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{item.name}</Text>
              <Text style={s.muted}>{jenisKelamin(item.sex)} · {usiaTeks(item.birth_date)}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={C.muted} />
          </Card>
        )}
      />
    </Screen>
  );
}

export function TambahAnakScreen({ navigation }) {
  const { auth } = useAuth();
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [sex, setSex] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (name.trim().length < 2) e.name = 'Nama anak minimal 2 huruf.';
    if (!validTanggal(birthDate)) e.birthDate = 'Gunakan format TTTT-BB-HH, contoh 2018-03-14.';
    else if (birthDate > hariIni()) e.birthDate = 'Tanggal lahir tidak boleh di masa depan.';
    else if (bulanSejak(birthDate) > BATAS.USIA_MAKS) {
      e.birthDate = 'JejakTumbuh hanya untuk anak usia 0 sampai 18 tahun.';
    }
    if (!sex) e.sex = 'Pilih jenis kelamin.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await Api.createChild(auth.token, { name: name.trim(), birthDate, sex });
      navigation.goBack();
    } catch (e) {
      setServerError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const PilihKelamin = ({ kode, label, emoji }) => {
    const aktif = sex === kode;
    const warna = kode === 'L' ? { bg: C.blueLight, garis: C.blue, teks: '#2563B8' } : { bg: C.dangerLight, garis: C.danger, teks: C.danger };
    return (
      <Pressable onPress={() => setSex(kode)} accessibilityRole="radio" accessibilityState={{ selected: aktif }}
        style={{
          flex: 1, height: 64, borderRadius: 22, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
          backgroundColor: aktif ? warna.bg : C.white, borderWidth: 2, borderColor: aktif ? warna.garis : C.border,
        }}>
        <Text style={{ fontSize: 16 }}>{emoji}</Text>
        <Text style={{ fontFamily: F.judulSemi, fontSize: 16, color: aktif ? warna.teks : C.muted }}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <AppBar title="Tambah Profil Anak" onBack={() => navigation.goBack()} />
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <Maskot pose="halo" size={104} />
        </View>
        <Field label="Nama anak" icon="user" value={name} onChangeText={setName} error={errors.name} placeholder="Nama anak" />
        <Field label="Tanggal lahir" icon="calendar" value={birthDate} onChangeText={setBirthDate} error={errors.birthDate}
          placeholder="TTTT-BB-HH, contoh 2018-03-14" keyboardType="numbers-and-punctuation" maxLength={10} />
        <Text style={s.label}>Jenis kelamin</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <PilihKelamin kode="L" label="Laki-laki" emoji="👦" />
          <PilihKelamin kode="P" label="Perempuan" emoji="👧" />
        </View>
        {errors.sex ? <Text style={s.error}>{errors.sex}</Text> : null}
        <InfoBox style={{ marginTop: 18 }}
          text="JejakTumbuh untuk anak 0 sampai 18 tahun. Status gizi dihitung otomatis dengan standar WHO dan Permenkes No. 2 Tahun 2020." />
        {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{serverError}</Text> : null}
        <Button title="Simpan Profil" onPress={submit} loading={loading} />
      </ScrollView>
    </Screen>
  );
}

// ---------- Grafik pertumbuhan ----------
const METRIK = {
  berat: { chip: 'BB/U', judul: 'Berat Badan', satuan: 'kg', ambil: (m) => m.weight_kg },
  tinggi: { chip: 'TB/U', judul: 'Tinggi Badan', satuan: 'cm', ambil: (m) => m.height_cm },
  imt: { chip: 'IMT/U', judul: 'IMT', satuan: 'kg/m²', ambil: (m) => (m.imt > 0 ? m.imt : null) },
};
const WARNA_GARIS = '#F5A524';

// Garis nilai pengukuran terhadap usia (bulan), dari terlama ke terbaru
function GrafikPertumbuhan({ items, nama }) {
  const [metrik, setMetrik] = useState('berat');
  const [lebar, setLebar] = useState(0);
  const adaImt = items.some((m) => m.imt > 0);
  const mt = METRIK[metrik];
  const data = [...items].reverse().map((m) => ({ x: m.age_months, y: mt.ambil(m) })).filter((p) => p.y != null);
  const T = 130;
  const pad = 8;

  let isi = null;
  if (data.length < 2) {
    isi = <Text style={[s.muted, { paddingVertical: 24, textAlign: 'center' }]}>Grafik muncul setelah ada minimal 2 pengukuran.</Text>;
  } else if (lebar > 0) {
    const xs = data.map((p) => p.x);
    const ys = data.map((p) => p.y);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    let [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const ruang = Math.max((y1 - y0) * 0.25, 0.5);
    y0 -= ruang; y1 += ruang;
    const px = (x) => pad + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (lebar - pad * 2);
    const py = (y) => pad + (1 - (y - y0) / (y1 - y0)) * (T - pad * 2);
    const d = data.map((p, i) => `${i ? 'L' : 'M'}${px(p.x)},${py(p.y)}`).join(' ');
    isi = (
      <Svg width={lebar} height={T}>
        <Line x1={0} y1={T - 1} x2={lebar} y2={T - 1} stroke={C.border} strokeWidth={1} />
        <Path d={d} stroke={WARNA_GARIS} strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((p, i) => (
          <Circle key={i} cx={px(p.x)} cy={py(p.y)} r={i === data.length - 1 ? 7 : 5.5}
            fill={i === data.length - 1 ? WARNA_GARIS : C.white} stroke={WARNA_GARIS} strokeWidth={2.5} />
        ))}
      </Svg>
    );
  }

  // Label sumbu usia: paling banyak 6 titik
  const label = [];
  if (data.length >= 2) {
    const langkah = Math.max(1, Math.ceil(data.length / 6));
    data.forEach((p, i) => { if (i % langkah === 0 || i === data.length - 1) label.push(p.x); });
  }

  return (
    <Card style={{ padding: 18 }}>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 12, gap: 8 }]}>
        <Text style={[s.h3, { flex: 1 }]} numberOfLines={1}>Grafik {mt.judul}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Object.entries(METRIK).filter(([k]) => k !== 'imt' || adaImt).map(([k, v]) => {
            const aktif = metrik === k;
            return (
              <Pressable key={k} onPress={() => setMetrik(k)} accessibilityRole="button" accessibilityState={{ selected: aktif }}
                style={{ paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: aktif ? C.primary : C.bg }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 11, color: aktif ? C.text : C.muted }}>{v.chip}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View onLayout={(e) => setLebar(Math.floor(e.nativeEvent.layout.width))}>{isi}</View>
      {label.length ? (
        <View style={[s.row, { justifyContent: 'space-between', marginTop: 10 }]}>
          {label.map((x, i) => (
            <Text key={i} style={[s.small, { fontSize: 10 }]}>{i === 0 || i === label.length - 1 ? `${x} bln` : x}</Text>
          ))}
        </View>
      ) : null}
      {data.length >= 2 ? (
        <View style={[s.row, { gap: 6, marginTop: 10 }]}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: WARNA_GARIS }} />
          <Text style={s.small}>{mt.judul} {nama} ({mt.satuan})</Text>
        </View>
      ) : null}
    </Card>
  );
}

export function AnakDetailScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { child } = route.params;
  const fn = useCallback(() => Api.getMeasurements(auth.token, child.id), [auth.token, child.id]);
  const { data, error, refreshing, reload } = useFocusLoad(fn);

  function hapus() {
    Alert.alert('Hapus profil anak?', `Data ${child.name} dan semua riwayat pengukurannya akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          try {
            await Api.deleteChild(auth.token, child.id);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Gagal', e.message);
          }
        },
      },
    ]);
  }

  const back = <AppBar title="Profil Anak" onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const terbaru = data[0];
  const ring = ringkasanStatus(terbaru);
  const tambah = () => navigation.navigate('TambahPengukuran', { child });

  return (
    <Screen>
      <FlatList
        contentContainerStyle={s.content}
        data={data}
        keyExtractor={(m) => m.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            {back}
            <KartuAnak child={child} m={terbaru} ring={ring} pose="senang" usia={usiaBulanTeks(bulanSejak(child.birth_date))}
              statKetiga={[String(data.length), 'Pengukuran']} />
            {terbaru && terbaru.perlu_periksa ? (
              <InfoBox tone="orange" icon="alert"
                text={`Hasil pengukuran terakhir ${child.name} ada yang di luar kategori normal. Periksakan ke posyandu, puskesmas, atau dokter.`}>
                <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Layanan', params: { jenis: 'puskesmas' } })}>
                  <Text style={[s.link, { color: C.orange, marginTop: 6 }]}>Cari puskesmas</Text>
                </Pressable>
              </InfoBox>
            ) : null}
            <Card onPress={() => navigation.navigate('KuisGizi', { child })} style={[s.row, { gap: 12 }]}>
              <IconBox name="check" tone="yellow" size={44} iconSize={22} radius={14} />
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>Kuis Gizi</Text>
                <Text style={s.muted}>Belajar gizi lewat 5 soal singkat</Text>
              </View>
              <Icon name="chevron-right" size={20} color={C.muted} />
            </Card>
            {data.length ? <GrafikPertumbuhan items={data} nama={child.name} /> : null}
            <View style={[s.row, { justifyContent: 'space-between', marginBottom: 14, marginTop: 6 }]}>
              <Text style={s.h2}>Riwayat Pengukuran</Text>
              <TombolIkon icon="plus" label="Tambah pengukuran" onPress={tambah} />
            </View>
          </View>
        )}
        ListEmptyComponent={<Empty pose="ukur" text="Belum ada data pengukuran." action="Catat Pengukuran" onAction={tambah} />}
        ListFooterComponent={<Button title="Hapus Profil Anak" variant="danger" onPress={hapus} style={{ marginTop: 8 }} />}
        renderItem={({ item }) => {
          const r = ringkasanStatus(item);
          return (
            <Card onPress={() => navigation.navigate('HasilPengukuran', { child, measurement: item })} style={[s.row, { gap: 14, padding: 12 }]}>
              <IconBox name="calendar" tone="orange" size={48} iconSize={22} radius={16} />
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{tglIndo(item.measured_at)}</Text>
                <Text style={[s.muted, { marginTop: 2 }]}>{koma(item.weight_kg)} kg · {koma(item.height_cm)} cm · {item.age_months} bln</Text>
              </View>
              {r ? <Chip label={r.label} tone={r.tone} style={{ alignSelf: 'center' }} /> : null}
            </Card>
          );
        }}
      />
    </Screen>
  );
}

// ---------- Catat pengukuran ----------
export function TambahPengukuranScreen({ navigation, route }) {
  const { auth } = useAuth();
  // Kalau ada "measurement", layar ini dipakai untuk mengubah pengukuran yang sudah ada
  const { child, measurement: lama } = route.params;
  const ubah = Boolean(lama);
  const [measuredAt, setMeasuredAt] = useState(ubah ? tgl(lama.measured_at) : hariIni());
  const [weight, setWeight] = useState(ubah ? koma(lama.weight_kg) : '');
  const [height, setHeight] = useState(ubah ? koma(lama.height_cm) : '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const bulan = bulanSejak(child.birth_date);
  const bayi = bulan < 24;

  function validate() {
    const e = {};
    if (!validTanggal(measuredAt)) e.measuredAt = 'Gunakan format TTTT-BB-HH.';
    else if (measuredAt > hariIni()) e.measuredAt = 'Tanggal tidak boleh di masa depan.';
    else if (measuredAt < tgl(child.birth_date)) e.measuredAt = 'Tanggal tidak boleh sebelum tanggal lahir anak.';
    const w = angka(weight);
    if (!weight) e.weight = 'Berat badan wajib diisi.';
    else if (isNaN(w) || w < BATAS.BERAT_MIN || w > BATAS.BERAT_MAKS) {
      e.weight = `Berat harus ${BATAS.BERAT_MIN}-${BATAS.BERAT_MAKS} kg.`;
    }
    const h = angka(height);
    if (!height) e.height = 'Tinggi badan wajib diisi.';
    else if (isNaN(h) || h <= 0) e.height = 'Tinggi harus angka lebih dari 0.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const isi = { measuredAt, weightKg: angka(weight), heightCm: angka(height) };
      const hasil = ubah
        ? await Api.updateMeasurement(auth.token, lama.id, isi)
        : await Api.createMeasurement(auth.token, { childId: child.id, ...isi });
      navigation.replace('HasilPengukuran', { child, measurement: hasil });
    } catch (e) {
      // Pesan dari server ditampilkan apa adanya
      setServerError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const Poin = ({ teks }) => (
    <View style={[s.row, { gap: 10, marginTop: 10 }]}>
      <Icon name="check" size={20} color={C.green} />
      <Text style={[s.muted, { flex: 1, fontSize: 13 }]}>{teks}</Text>
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <AppBar title={ubah ? 'Ubah Pengukuran' : 'Catat Pengukuran'} onBack={() => navigation.goBack()} />
        <Card style={[s.row, { gap: 12, marginBottom: 20, padding: 12 }]}>
          <Avatar name={child.name} size={44} tone="green" />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{child.name}</Text>
            <Text style={s.muted}>{jenisKelamin(child.sex)} · {usiaBulanTeks(bulan)}</Text>
          </View>
        </Card>
        <Field label="Tanggal pengukuran" icon="calendar" value={measuredAt} onChangeText={setMeasuredAt}
          error={errors.measuredAt} placeholder="TTTT-BB-HH" keyboardType="numbers-and-punctuation" maxLength={10} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Berat badan (kg)" icon="scale" value={weight} onChangeText={setWeight}
            error={errors.weight} placeholder="contoh 11,2" keyboardType="decimal-pad" />
          <Field style={{ flex: 1 }} label={bayi ? 'Panjang badan (cm)' : 'Tinggi badan (cm)'} icon="ruler" value={height}
            onChangeText={setHeight} error={errors.height} placeholder="contoh 86" keyboardType="decimal-pad" />
        </View>
        {bayi ? (
          <InfoBox text="Untuk anak di bawah 2 tahun, ukur panjang badan dengan posisi berbaring." />
        ) : null}
        <Card style={{ padding: 18, marginBottom: 12 }}>
          <Text style={s.h3}>Yang dihitung otomatis</Text>
          <Poin teks="Usia saat pengukuran (bulan)" />
          <Poin teks="Z-score BB/U dan TB/U (anak 0-5 tahun)" />
          <Poin teks="IMT dan status IMT/U, serta TB/U (anak di atas 5 sampai 18 tahun)" />
        </Card>
        <View style={[s.row, { justifyContent: 'flex-end', gap: 6, marginBottom: 18 }]}>
          <Bubble text="Aku bantu hitung! ✨" />
          <Maskot pose="berpikir" size={64} />
        </View>
        {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{serverError}</Text> : null}
        <Button title={ubah ? 'Simpan Perubahan' : 'Hitung Status Gizi'} onPress={submit} loading={loading} />
        <Text style={[s.small, { textAlign: 'center', marginTop: 14 }]}>
          Dihitung dengan standar WHO dan Permenkes No. 2 Tahun 2020.
        </Text>
      </ScrollView>
    </Screen>
  );
}

// ---------- Hasil pengukuran ----------
// Warna bilah indikator (frame 07 Hasil Pengukuran)
const BILAH = { merah: '#FF7B6E', oranye: '#FFC08A', hijau: '#7BD6A1', kuning: '#FFD470' };

// Kategori Permenkes 2/2020. Rentang z dipakai untuk posisi penanda di bilah warna.
const SKALA = {
  bb_u: {
    judul: 'Berat badan menurut umur', kode: 'BB/U',
    seg: [[-Infinity, -3, 'Sgt kurang', 'merah'], [-3, -2, 'Kurang', 'oranye'], [-2, 1, 'Normal', 'hijau', 2], [1, Infinity, 'Risiko lebih', 'kuning']],
  },
  tb_u: {
    judul: 'Tinggi badan menurut umur', kode: 'TB/U',
    seg: [[-Infinity, -3, 'Sgt pendek', 'merah'], [-3, -2, 'Pendek', 'oranye'], [-2, 3, 'Normal', 'hijau', 2], [3, Infinity, 'Tinggi', 'kuning']],
  },
  imt_u: {
    judul: 'IMT menurut umur', kode: 'IMT/U',
    seg: [[-Infinity, -3, 'Gizi buruk', 'merah'], [-3, -2, 'Kurang', 'oranye'], [-2, 1, 'Baik', 'hijau', 2], [1, 2, 'Lebih', 'kuning'], [2, Infinity, 'Obesitas', 'merah']],
  },
};

// Posisi penanda (0-1) di sepanjang bilah: tiap segmen selebar bobotnya,
// segmen paling luar mewakili 1 SD di luar batasnya.
function posisiZ(z, seg) {
  const total = seg.reduce((a, x) => a + (x[4] || 1), 0);
  let awal = 0;
  for (let i = 0; i < seg.length; i++) {
    let [lo, hi] = seg[i];
    const bobot = seg[i][4] || 1;
    if (lo === -Infinity) lo = hi - 1;
    if (hi === Infinity) hi = lo + 1;
    const terakhir = i === seg.length - 1;
    if (z < seg[i][1] || terakhir) {
      const f = Math.min(1, Math.max(0, (z - lo) / (hi - lo)));
      return (awal + f * bobot) / total;
    }
    awal += bobot;
  }
  return 1;
}

function KartuIndikator({ jenis, z, status }) {
  const sk = SKALA[jenis];
  const ada = z !== null && z !== undefined && status;
  const pos = ada ? posisiZ(z, sk.seg) : null;
  return (
    <Card style={{ padding: 18 }}>
      <View style={[s.row, { justifyContent: 'space-between', gap: 8 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{sk.judul}</Text>
          <Text style={s.muted}>{sk.kode} · z-score {ada ? koma(z, 2) : '-'}</Text>
        </View>
        {ada ? <Chip label={kapital(status)} tone={nadaStatus(status)} /> : null}
      </View>
      {ada ? (
        <>
          <View style={{ height: 20, justifyContent: 'center', marginTop: 12 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {sk.seg.map((x, i) => (
                <View key={i} style={{ flex: x[4] || 1, height: 10, borderRadius: 5, backgroundColor: BILAH[x[3]] }} />
              ))}
            </View>
            <View style={{
              position: 'absolute', left: `${pos * 100}%`, marginLeft: -10, width: 20, height: 20, borderRadius: 10,
              backgroundColor: C.white, borderWidth: 3, borderColor: C.text,
            }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }}>
            {sk.seg.map((x, i) => (
              <Text key={i} style={[s.small, { flex: x[4] || 1, fontSize: 10, textAlign: 'center' }]}>{x[2]}</Text>
            ))}
          </View>
        </>
      ) : (
        <Text style={[s.muted, { marginTop: 8 }]}>Belum dihitung untuk pengukuran ini.</Text>
      )}
    </Card>
  );
}

export function HasilPengukuranScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { child, measurement: m } = route.params;
  const remaja = m.kelompok_usia === 'anak_remaja';
  const periksa = !!m.perlu_periksa;
  const namaDepan = String(child.name || '').split(/\s+/)[0];
  const [menghapus, setMenghapus] = useState(false);

  // Form ubah menggantikan layar ini, jadi setelah disimpan riwayat tidak menumpuk
  const ubah = () => navigation.replace('TambahPengukuran', { child, measurement: m });

  function hapus() {
    Alert.alert('Hapus pengukuran?', `Pengukuran ${tglIndo(m.measured_at)} (${koma(m.weight_kg)} kg, ${koma(m.height_cm)} cm) akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          setMenghapus(true);
          try {
            await Api.deleteMeasurement(auth.token, m.id);
            navigation.goBack();
          } catch (e) {
            setMenghapus(false);
            Alert.alert('Gagal menghapus', e.message);
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <AppBar title="Hasil Pengukuran" onBack={() => navigation.goBack()} />
        <View style={{
          backgroundColor: periksa ? C.orangeLight : C.primaryLight, borderRadius: 28, paddingVertical: 20, paddingHorizontal: 20,
          alignItems: 'center', marginBottom: 16, overflow: 'hidden',
        }}>
          {periksa ? null : (
            <>
              <Dekor nama="bintang-oranye" width={18} height={18} style={{ left: 88, top: 40 }} />
              <Dekor nama="bintang-pink" width={14} height={14} style={{ right: 80, top: 70 }} />
              <Dekor nama="bintang-hijau" width={12} height={12} style={{ right: 40, top: 30 }} />
              <View style={{ position: 'absolute', left: 36, top: 22, width: 10, height: 5, borderRadius: 3, backgroundColor: '#FF9AA8', transform: [{ rotate: '20deg' }] }} />
              <View style={{ position: 'absolute', right: 40, top: 16, width: 10, height: 5, borderRadius: 3, backgroundColor: '#FF7B6E', transform: [{ rotate: '-30deg' }] }} />
              <View style={{ position: 'absolute', left: 40, top: 92, width: 10, height: 5, borderRadius: 3, backgroundColor: '#7EDBA4', transform: [{ rotate: '10deg' }] }} />
              <View style={{ position: 'absolute', right: 52, top: 150, width: 10, height: 5, borderRadius: 3, backgroundColor: '#FFB938', transform: [{ rotate: '-15deg' }] }} />
              <View style={{ position: 'absolute', left: 62, top: 150, width: 10, height: 5, borderRadius: 3, backgroundColor: '#3B82E0', transform: [{ rotate: '-40deg' }] }} />
            </>
          )}
          <Maskot pose={periksa ? 'sedih' : 'senang'} size={100} />
          <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 26, color: C.text, textAlign: 'center', marginTop: 8 }}>
            {periksa ? `${namaDepan} perlu diperiksa` : `Yeay! ${namaDepan} tumbuh sesuai standar 🎉`}
          </Text>
          <Text style={[s.muted, { textAlign: 'center', marginTop: 6 }]}>
            Diukur {tglIndo(m.measured_at)} · usia {usiaBulanTeks(m.age_months)}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, alignSelf: 'stretch' }}>
            <View style={[s.stat, { backgroundColor: C.white }]}>
              <Text style={s.statValue}>{koma(m.weight_kg)} kg</Text>
              <Text style={s.statLabel}>Berat</Text>
            </View>
            <View style={[s.stat, { backgroundColor: C.white }]}>
              <Text style={s.statValue}>{koma(m.height_cm)} cm</Text>
              <Text style={s.statLabel}>Tinggi</Text>
            </View>
            {remaja ? (
              <View style={[s.stat, { backgroundColor: C.white }]}>
                <Text style={s.statValue}>{m.imt > 0 ? koma(m.imt, 1) : '-'}</Text>
                <Text style={s.statLabel}>IMT (kg/m²)</Text>
              </View>
            ) : null}
          </View>
        </View>
        {indikatorUntuk(m).map((k) => (
          <KartuIndikator key={k} jenis={k} z={m[`z_${k}`]} status={m[`status_${k}`]} />
        ))}
        {periksa ? (
          <InfoBox tone="orange" icon="alert"
            text="Ada indikator di luar kategori normal. Periksakan anak ke posyandu, puskesmas, atau dokter untuk penilaian lebih lanjut." />
        ) : (
          <InfoBox tone="blue" text="Ukur lagi bulan depan di posyandu atau puskesmas, supaya grafiknya tetap terpantau." />
        )}
        <Button title="Kembali ke Profil Anak" onPress={() => navigation.goBack()} />
        <Button title="Cari Fasilitas Kesehatan" variant="secondary" style={{ marginTop: 12 }}
          onPress={() => navigation.navigate('Tabs', { screen: 'Layanan', params: { jenis: 'puskesmas' } })} />

        <Text style={[s.muted, { textAlign: 'center', marginTop: 24, marginBottom: 10 }]}>Salah input?</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button title="Ubah" variant="secondary" onPress={ubah} disabled={menghapus} style={{ flex: 1 }} />
          <Button title="Hapus" variant="danger" onPress={hapus} loading={menghapus} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </Screen>
  );
}
