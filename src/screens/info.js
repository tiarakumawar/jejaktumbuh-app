// Layar Beranda, artikel, dan fasilitas kesehatan
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Bulatan, Button, C, Card, Chip, Dekor, Empty, ErrorBox, F, IconBox, Loading, Maskot, NADA, Screen,
  SearchBar, SectionHeader, s,
} from '../components/ui';
import { BULAN, KartuAnak, ringkasanStatus, tgl, tglIndo } from './anak';
import { buatIndeks, cari as cariFuzzy } from '../utils/fuzzySearch';

export const KATEGORI = { gizi: 'Gizi', tumbuh_kembang: 'Tumbuh Kembang', gigi: 'Gigi' };
const GAYA_KATEGORI = {
  gizi: { icon: 'apple', tone: 'green' },
  tumbuh_kembang: { icon: 'ruler', tone: 'blue' },
  gigi: { icon: 'tooth', tone: 'red' },
};
export const JENIS = {
  posyandu: 'Posyandu',
  puskesmas: 'Puskesmas',
  klinik_tumbuh_kembang: 'Klinik Tumbuh Kembang',
  dokter_gigi_anak: 'Dokter Gigi Anak',
  rumah_sakit: 'Rumah Sakit',
};
const GAYA_JENIS = {
  posyandu: { icon: 'baby', tone: 'green' },
  puskesmas: { icon: 'puskesmas', tone: 'primary' },
  klinik_tumbuh_kembang: { icon: 'ruler', tone: 'orange' },
  dokter_gigi_anak: { icon: 'tooth', tone: 'red' },
  rumah_sakit: { icon: 'rumah-sakit', tone: 'primary' },
};
const gayaKategori = (k) => GAYA_KATEGORI[k] || { icon: 'book', tone: 'primary' };
const gayaJenis = (k) => GAYA_JENIS[k] || { icon: 'map-pin', tone: 'primary' };

// Perkiraan lama baca: sekitar 200 kata per menit
const menitBaca = (a) => Math.max(1, Math.round(String(a.content || '').split(/\s+/).length / 200));

// Teks kecil di bawah kotak pencarian kalau hasil ditemukan lewat koreksi salah ketik
function InfoKoreksi({ koreksi }) {
  if (!koreksi) return null;
  return (
    <Text style={[s.muted, { marginTop: -8, marginBottom: 14, marginLeft: 4 }]}>
      Menampilkan hasil untuk <Text style={{ fontFamily: F.semibold, color: C.text }}>{koreksi}</Text>
    </Text>
  );
}

// Ambil data dengan status loading/error dan bisa ditarik untuk refresh
export function useLoad(fn, deps) {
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
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  return { data, error, refreshing, reload: () => load(true), muatDiam: () => load(false) };
}

function KartuArtikel({ item, onPress }) {
  const g = gayaKategori(item.category);
  return (
    <Card onPress={onPress} style={[s.row, { gap: 14, padding: 12 }]}>
      <IconBox name={g.icon} tone={g.tone} size={72} iconSize={32} radius={18} />
      <View style={{ flex: 1, gap: 4 }}>
        <Chip label={KATEGORI[item.category] || item.category} tone={g.tone} style={{ paddingHorizontal: 10, paddingVertical: 3 }} />
        <Text style={{ fontFamily: F.judulSemi, fontSize: 15, lineHeight: 19, color: C.text }} numberOfLines={2}>{item.title}</Text>
        <Text style={s.small}>{menitBaca(item)} menit baca</Text>
      </View>
    </Card>
  );
}

// Tanggal singkat untuk kartu anak, contoh "12 Nov"
function tglSingkat(str) {
  const [, m, d] = tgl(str).split('-');
  return d ? `${Number(d)} ${BULAN[Number(m) - 1]}` : '-';
}

// Tanggal ukur berikutnya yang disarankan: satu bulan setelah pengukuran terakhir
// (pengukuran rutin bulanan seperti di posyandu). Dihitung dari data, bukan jadwal posyandu.
function saranUkurBerikutnya(m) {
  const d = new Date(`${tgl(m.measured_at)}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  const selisih = Math.ceil((d.getTime() - Date.now()) / 86400000);
  const teks = tglIndo(d.toISOString());
  if (selisih > 0) return `Disarankan ${teks}, ${selisih} hari lagi`;
  if (selisih === 0) return 'Disarankan hari ini';
  return `Sudah lewat dari ${teks}, yuk ukur lagi`;
}

// ---------- Tab Beranda ----------
async function muatBeranda(token) {
  const [anak, artikel] = await Promise.all([Api.getChildren(token), Api.getArticles('')]);
  let terakhir = null;
  if (anak.length) {
    const ukur = await Api.getMeasurements(token, anak[0].id);
    terakhir = ukur[0] || null;
  }
  return { anak, artikel, terakhir };
}

export function BerandaScreen({ navigation }) {
  const { auth } = useAuth();
  const { data, error, refreshing, reload, muatDiam } = useLoad(() => muatBeranda(auth.token), [auth.token]);
  // Muat ulang diam-diam saat kembali ke Beranda, supaya pengukuran baru langsung terlihat
  useEffect(() => navigation.addListener('focus', () => { if (data) muatDiam(); }), [navigation, data]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error && !data) return <Screen><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><Loading /></Screen>;
  const nama = auth.user.name || auth.user.email;
  const anak = data.anak[0];
  const m = data.terakhir;
  const ring = ringkasanStatus(m);

  const menu = [
    { label: 'Ukur', icon: 'ruler', tone: 'blue',
      onPress: () => (anak ? navigation.navigate('TambahPengukuran', { child: anak }) : navigation.navigate('TambahAnak')) },
    { label: 'Gizi', icon: 'apple', tone: 'green', onPress: () => navigation.navigate('Artikel', { kategori: 'gizi' }) },
    { label: 'Gigi', icon: 'tooth', tone: 'red', onPress: () => navigation.navigate('Artikel', { kategori: 'gigi' }) },
    { label: 'Jajanan', icon: 'cookie', tone: 'orange', onPress: () => navigation.navigate('CekJajan') },
    { label: 'Kuis', icon: 'check', tone: 'yellow', onPress: () => navigation.navigate('KuisGizi', { child: anak }) },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.tabContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}>
        <View style={[s.row, { gap: 12, marginBottom: 18 }]}>
          <Avatar name={nama} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={[s.muted, { fontSize: 13 }]} numberOfLines={1}>Halo, {nama} 👋</Text>
            <Text style={{ fontFamily: F.judul, fontSize: 22, color: C.text }}>Apa kabar si kecil?</Text>
          </View>
        </View>

        {anak ? (
          <KartuAnak child={anak} m={m} ring={ring} statKetiga={[m ? tglSingkat(m.measured_at) : '-', 'Terakhir']}
            onPress={() => navigation.navigate('AnakDetail', { child: anak })} />
        ) : (
          <Pressable onPress={() => navigation.navigate('TambahAnak')}
            style={({ pressed }) => [{ backgroundColor: C.greenCard, borderRadius: 28, padding: 20, marginBottom: 20, overflow: 'hidden', minHeight: 140, justifyContent: 'center' }, pressed && { opacity: 0.92 }]}>
            <Bulatan size={180} style={{ right: -50, top: -40 }} />
            <Maskot pose="halo" size={92} style={{ position: 'absolute', right: 10, top: 24 }} />
            <Text style={{ fontFamily: F.judul, fontSize: 22, color: C.white, marginRight: 100 }}>Tambah profil anak</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.white, marginTop: 6, marginRight: 100 }}>
              Mulai catat pertumbuhan si kecil
            </Text>
          </Pressable>
        )}

        <SectionHeader title="Layanan" />
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 20 }]}>
          {menu.map((x) => (
            <Pressable key={x.label} onPress={x.onPress} accessibilityRole="button"
              style={({ pressed }) => [{ alignItems: 'center', gap: 8 }, pressed && { opacity: 0.8 }]}>
              <IconBox name={x.icon} tone={x.tone} size={62} iconSize={28} radius={20} />
              <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.text }}>{x.label}</Text>
            </Pressable>
          ))}
        </View>

        {anak && m ? (
          <Pressable onPress={() => navigation.navigate('TambahPengukuran', { child: anak })}
            style={({ pressed }) => [s.row, { gap: 12, backgroundColor: C.primaryLight, borderRadius: 24, padding: 16, marginBottom: 22 }, pressed && { opacity: 0.85 }]}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="calendar" size={24} color={C.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.judulSemi, fontSize: 16, color: C.text }}>Jadwal ukur berikutnya</Text>
              <Text style={[s.small, { marginTop: 2 }]}>{saranUkurBerikutnya(m)}</Text>
            </View>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="arrow-right" size={18} color={C.text} />
            </View>
          </Pressable>
        ) : null}

        <SectionHeader title="Artikel untukmu" action="Lihat semua" onAction={() => navigation.navigate('Artikel')} />
        {data.artikel.length ? data.artikel.slice(0, 3).map((a) => (
          <KartuArtikel key={a.id} item={a} onPress={() => navigation.navigate('ArtikelDetail', { id: a.id })} />
        )) : <Empty icon="book" text="Belum ada artikel." />}
      </ScrollView>
    </Screen>
  );
}

// ---------- Daftar artikel ----------
export function ArtikelScreen({ navigation, route }) {
  const [kategori, setKategori] = useState(route.params?.kategori || '');
  const [cari, setCari] = useState(route.params?.q || '');
  const { data, error, refreshing, reload } = useLoad(() => Api.getArticles(kategori), [kategori]);

  const kata = cari.trim();
  // Judul, kategori, dan ringkasan boleh salah ketik; isi artikel yang panjang hanya dicocokkan persis atau awalan
  const indeks = useMemo(() => buatIndeks(data,
    (a) => [a.title, KATEGORI[a.category] || a.category, a.summary, a.content], 3), [data]);
  const { hasil: daftar, koreksi } = useMemo(() => cariFuzzy(indeks, kata), [indeks, kata]);
  const [utama, ...lain] = daftar;

  const header = (
    <View>
      <AppBar title="Artikel Kesehatan" onBack={() => navigation.goBack()} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, marginHorizontal: -20 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        <Chip besar label="Semua" active={!kategori} onPress={() => setKategori('')} />
        {Object.entries(KATEGORI).map(([k, v]) => (
          <Chip besar key={k} label={v} active={kategori === k} onPress={() => setKategori(k)} />
        ))}
      </ScrollView>
      <SearchBar placeholder="Cari artikel" value={cari} onChangeText={setCari} style={{ marginBottom: 16 }} />
      <InfoKoreksi koreksi={koreksi} />
      {utama ? (
        <Pressable onPress={() => navigation.navigate('ArtikelDetail', { id: utama.id })}
          style={({ pressed }) => [{ backgroundColor: '#FF9D5C', borderRadius: 28, padding: 20, marginBottom: 22, overflow: 'hidden' }, pressed && { opacity: 0.92 }]}>
          <Bulatan size={120} opacity={0.12} style={{ left: -40, top: -40 }} />
          <Bulatan size={150} opacity={0.12} style={{ right: -30, bottom: -50 }} />
          <Maskot pose="membaca" size={80} style={{ position: 'absolute', right: 14, bottom: 14 }} />
          <View style={[s.chip, { backgroundColor: C.white }]}>
            <Text style={[s.chipText, { color: '#D2691E' }]}>{KATEGORI[utama.category] || utama.category}</Text>
          </View>
          <Text style={{ fontFamily: F.judul, fontSize: 22, lineHeight: 26, color: C.white, marginTop: 12, marginRight: 70 }}>{utama.title}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 18, color: C.white, marginTop: 8, marginRight: 90 }} numberOfLines={3}>{utama.summary}</Text>
          <View style={[s.row, { gap: 6, marginTop: 14, marginRight: 90 }]}>
            <Icon name="clock" size={16} color={C.white} />
            <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.white }}>{menitBaca(utama)} menit baca</Text>
          </View>
        </Pressable>
      ) : null}
      {lain.length ? <SectionHeader title={kata ? 'Hasil lainnya' : 'Terbaru'} /> : null}
    </View>
  );

  return (
    <Screen>
      {error && !data ? (
        <><View style={s.content}><AppBar title="Artikel Kesehatan" onBack={() => navigation.goBack()} /></View><ErrorBox message={error} onRetry={reload} /></>
      ) : (
        <FlatList
          contentContainerStyle={s.content}
          data={lain}
          keyExtractor={(a) => a.id}
          ListHeaderComponent={header}
          ListEmptyComponent={!data ? <Loading /> : !utama ? <Empty pose="membaca" text={kata ? `Tidak ada artikel yang cocok dengan "${kata}". Coba kata lain, misalnya "gizi" atau "gigi".` : 'Belum ada artikel di kategori ini.'} /> : null}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <KartuArtikel item={item} onPress={() => navigation.navigate('ArtikelDetail', { id: item.id })} />
          )}
        />
      )}
    </Screen>
  );
}

// Kolom source berisi beberapa sumber "Judul, https://link" yang dipisah titik koma
function pisahSumber(teks) {
  return String(teks || '').split(/;\s*/).filter(Boolean).map((x) => {
    const i = x.search(/,?\s*https?:\/\//);
    return i < 0 ? { judul: x.trim(), url: '' } : { judul: x.slice(0, i).trim(), url: x.slice(i).replace(/^,?\s*/, '') };
  });
}

export function ArtikelDetailScreen({ navigation, route }) {
  const { data, error, reload } = useLoad(() => Api.getArticle(route.params.id), [route.params.id]);
  const back = <AppBar title="Detail Artikel" onBack={() => navigation.goBack()} />;
  if (error) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const g = gayaKategori(data.category);
  const sumber = pisahSumber(data.source);
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        {back}
        <View style={{ height: 186, borderRadius: 28, backgroundColor: C.orangeLight, alignItems: 'center', justifyContent: 'center', marginBottom: 16, overflow: 'hidden' }}>
          <Bulatan size={150} opacity={0.5} style={{ right: -40, top: -50 }} />
          <Bulatan size={150} opacity={0.5} style={{ left: -40, bottom: -60 }} />
          <Dekor nama="bintang-oranye" width={20} height={20} style={{ left: 72, top: 40 }} />
          <Dekor nama="bintang-hijau" width={14} height={14} style={{ right: 84, top: 36 }} />
          <Dekor nama="bintang-pink" width={14} height={14} style={{ right: 66, top: 120 }} />
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={g.icon} size={46} color={C.orange} />
          </View>
        </View>
        <View style={[s.row, { gap: 12, marginBottom: 12 }]}>
          <Chip label={KATEGORI[data.category] || data.category} tone={g.tone} />
          <View style={[s.row, { gap: 4 }]}>
            <Icon name="clock" size={14} color={C.muted} />
            <Text style={[s.muted, { fontSize: 12 }]}>{menitBaca(data)} menit baca</Text>
          </View>
        </View>
        <Text style={{ fontFamily: F.judul, fontSize: 24, lineHeight: 30, color: C.text }}>{data.title}</Text>
        {String(data.content || '').split(/\n\s*\n/).map((p, i) => (
          <Text key={i} style={[s.body, { marginTop: 12, lineHeight: 23 }]}>{p.trim()}</Text>
        ))}
        {sumber.length ? (
          <Card style={[s.row, { gap: 12, alignItems: 'flex-start', marginTop: 20 }]}>
            <IconBox name="book" tone="blue" size={44} iconSize={22} radius={14} />
            <View style={{ flex: 1 }}>
              <Text style={s.small}>Sumber</Text>
              {sumber.map((x, i) => (
                <Pressable key={i} disabled={!x.url} onPress={() => Linking.openURL(x.url)} style={{ marginTop: 4 }}>
                  <Text style={{ fontFamily: F.semibold, fontSize: 13, lineHeight: 19, color: C.text }}>{x.judul}</Text>
                  {x.url ? <Text style={[s.link, { fontSize: 11, fontFamily: F.regular }]} numberOfLines={1}>{x.url}</Text> : null}
                </Pressable>
              ))}
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

// ---------- Tab Fasilitas ----------
export function LayananScreen({ navigation, route }) {
  const [jenis, setJenis] = useState(route.params?.jenis || '');
  const [cari, setCari] = useState('');
  useEffect(() => {
    if (route.params?.jenis !== undefined) setJenis(route.params.jenis);
  }, [route.params?.jenis]);
  const { data, error, refreshing, reload } = useLoad(() => Api.getFacilities(jenis), [jenis]);

  const kata = cari.trim();
  // Nama, jenis, dan alamat boleh salah ketik; daftar layanan hanya dicocokkan persis atau awalan
  const indeks = useMemo(() => buatIndeks(data,
    (f) => [f.name, JENIS[f.type] || f.type, f.address, f.services], 3), [data]);
  const { hasil: daftar, koreksi } = useMemo(() => cariFuzzy(indeks, kata), [indeks, kata]);
  const dalamJenis = jenis ? ' di jenis ' + (JENIS[jenis] || jenis) : '';
  const kota = [...new Set((data || []).map((f) => f.city).filter(Boolean))].join(', ');

  const header = (
    <View>
      <Text style={s.h1}>Fasilitas Kesehatan</Text>
      <View style={[s.row, { gap: 6, marginTop: 4, marginBottom: 16, minHeight: 20 }]}>
        {kota ? (<><Icon name="map-pin" size={16} color={C.orange} /><Text style={[s.muted, { fontSize: 13 }]}>Kota {kota}</Text></>) : null}
      </View>
      <SearchBar placeholder="Cari puskesmas, RS..." value={cari} onChangeText={setCari} style={{ marginBottom: 16 }} />
      <InfoKoreksi koreksi={koreksi} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18, marginHorizontal: -20 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        <Chip label="Semua" active={!jenis} onPress={() => setJenis('')} />
        {Object.entries(JENIS).map(([k, v]) => (
          <Chip key={k} label={v} active={jenis === k} onPress={() => setJenis(k)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <Screen>
      {error && !data ? (
        <><View style={s.content}>{header}</View><ErrorBox message={error} onRetry={reload} /></>
      ) : (
        <FlatList
          contentContainerStyle={s.tabContent}
          data={daftar}
          keyExtractor={(f) => f.id}
          ListHeaderComponent={header}
          ListEmptyComponent={!data ? <Loading /> : <Empty icon="map-pin" text={kata
            ? `Tidak ada fasilitas yang cocok dengan "${kata}"${dalamJenis}. Coba kata lain atau pilih "Semua".`
            : 'Belum ada fasilitas untuk jenis ini.'} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const g = gayaJenis(item.type);
            return (
              <Card onPress={() => navigation.navigate('FasilitasDetail', { item })} style={{ padding: 14 }}>
                <View style={[s.row, { gap: 14, alignItems: 'flex-start' }]}>
                  <IconBox name={g.icon} tone={g.tone} size={52} iconSize={24} radius={16} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.h3}>{item.name}</Text>
                    <Text style={[s.small, { marginTop: 4, lineHeight: 16 }]} numberOfLines={2}>{item.address}</Text>
                  </View>
                </View>
                <View style={[s.row, { justifyContent: 'space-between', marginTop: 14, gap: 8 }]}>
                  <Chip label={JENIS[item.type] || item.type} tone={g.tone} />
                  {item.phone ? (
                    <View style={[s.row, { gap: 4 }]}>
                      <Icon name="phone" size={14} color={NADA[g.tone].fg} />
                      <Text style={{ fontFamily: F.semibold, fontSize: 12, color: NADA[g.tone].fg }}>{item.phone}</Text>
                    </View>
                  ) : null}
                </View>
              </Card>
            );
          }}
        />
      )}
    </Screen>
  );
}

export function FasilitasDetailScreen({ navigation, route }) {
  const f = route.params.item;
  const g = gayaJenis(f.type);
  const baris = [
    ['map-pin', 'Alamat', [f.address, f.city].filter(Boolean).join(', ')],
    ['activity', 'Layanan', f.services],
    ['clock', 'Jadwal', f.schedule],
    ['phone', 'Telepon', f.phone],
    ['navigation', 'Koordinat', f.latitude ? `${f.latitude}, ${f.longitude}` : ''],
  ].filter(([, , v]) => v);
  const peta = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    f.latitude ? `${f.latitude},${f.longitude}` : `${f.name}, ${f.address}, ${f.city}`)}`;
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <AppBar title="Detail Fasilitas" onBack={() => navigation.goBack()} />
        <Card style={{ padding: 16 }}>
          <View style={[s.row, { gap: 12 }]}>
            <IconBox name={g.icon} tone={g.tone} size={56} iconSize={26} radius={18} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.h2}>{f.name}</Text>
              <Chip label={JENIS[f.type] || f.type} tone={g.tone} />
            </View>
          </View>
        </Card>
        <Card style={{ padding: 16 }}>
          {baris.map(([ic, k, v], i) => (
            <View key={k} style={[s.row, { gap: 12, alignItems: 'flex-start', marginTop: i ? 14 : 0 }]}>
              <IconBox name={ic} tone="yellow" size={38} iconSize={18} radius={12} />
              <View style={{ flex: 1 }}>
                <Text style={s.small}>{k}</Text>
                <Text style={[s.body, { fontSize: 13, lineHeight: 20 }]}>{v}</Text>
              </View>
            </View>
          ))}
        </Card>
        {f.phone ? (
          <Button title="Telepon" onPress={() => Linking.openURL(`tel:${f.phone.replace(/[^\d+]/g, '')}`)} style={{ marginBottom: 14 }} />
        ) : null}
        <Button title="Buka di Google Maps" variant="secondary" onPress={() => Linking.openURL(peta)} />
      </ScrollView>
    </Screen>
  );
}
