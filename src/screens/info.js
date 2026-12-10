// Layar Beranda, artikel, dan fasilitas kesehatan
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Bulatan, Button, C, Card, Chip, Dekor, Empty, ErrorBox, F, IconBox, InfoBox, Loading, Maskot, NADA, Screen,
  SearchBar, SectionHeader, s,
} from '../components/ui';
import { BULAN, KartuAnak, ringkasanStatus, tgl, tglIndo } from './anak';
import { buatIndeks, cari as cariFuzzy } from '../utils/fuzzySearch';
import { JENIS, gayaJenis, teksBiaya } from '../utils/fasilitas';

export { JENIS };

export const KATEGORI = { gizi: 'Gizi', tumbuh_kembang: 'Tumbuh Kembang', gigi: 'Gigi' };
const GAYA_KATEGORI = {
  gizi: { icon: 'apple', tone: 'green' },
  tumbuh_kembang: { icon: 'ruler', tone: 'blue' },
  gigi: { icon: 'tooth', tone: 'red' },
};
const gayaKategori = (k) => GAYA_KATEGORI[k] || { icon: 'book', tone: 'primary' };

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
      setError(pesanUntukPengguna(e));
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

// ---------- Tab Beranda (orang tua) ----------
// Kartu anak bisa digeser kiri-kanan, satu kartu per anak. Anak yang tampil menjadi anak terpilih.
function KarouselAnak({ anak, terpilih, ukur, onPilih, onBuka }) {
  const [lebar, setLebar] = useState(0);
  const ref = useRef(null);
  const indeks = Math.max(0, anak.findIndex((a) => a.id === terpilih?.id));

  // Ikuti anak terpilih (misalnya setelah aplikasi dibuka ulang atau titik ditekan)
  useEffect(() => {
    if (lebar && ref.current) ref.current.scrollToOffset({ offset: indeks * lebar, animated: false });
  }, [lebar, indeks]);

  const selesaiGeser = (e) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / (lebar || 1));
    const a = anak[Math.min(Math.max(i, 0), anak.length - 1)];
    if (a && a.id !== terpilih?.id) onPilih(a.id);
  };

  return (
    <View onLayout={(e) => setLebar(Math.floor(e.nativeEvent.layout.width))}>
      {lebar ? (
        <FlatList
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          data={anak}
          keyExtractor={(a) => a.id}
          getItemLayout={(_, i) => ({ length: lebar, offset: lebar * i, index: i })}
          initialScrollIndex={indeks}
          onMomentumScrollEnd={selesaiGeser}
          renderItem={({ item }) => {
            const m = ukur[item.id] || null;
            return (
              <View style={{ width: lebar }}>
                <KartuAnak child={item} m={m} ring={ringkasanStatus(m)}
                  statKetiga={[m ? tglSingkat(m.measured_at) : '-', 'Terakhir']} onPress={() => onBuka(item)} />
              </View>
            );
          }}
        />
      ) : null}
      {anak.length > 1 ? (
        <View style={[s.row, { justifyContent: 'center', gap: 6, marginTop: -8, marginBottom: 18 }]}>
          {anak.map((a, i) => (
            <Pressable key={a.id} onPress={() => onPilih(a.id)} hitSlop={6} accessibilityRole="button"
              accessibilityLabel={`Pilih ${a.name}`} accessibilityState={{ selected: i === indeks }}
              style={{ width: i === indeks ? 20 : 8, height: 8, borderRadius: 4, backgroundColor: i === indeks ? C.primary : C.border }} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function BerandaScreen({ navigation }) {
  const { auth } = useAuth();
  const { anak, error: errorAnak, terpilih, pilih, muatUlang } = useAnak();
  const artikel = useLoad(() => Api.getArticles(''), []);
  const [ukur, setUkur] = useState({}); // pengukuran terakhir per id anak
  const [segar, setSegar] = useState(false);

  const idAnak = (anak || []).map((a) => a.id).join(',');
  const muatUkur = useCallback(async () => {
    const ids = idAnak ? idAnak.split(',') : [];
    if (!ids.length) return;
    const hasil = await Promise.all(ids.map((id) => Api.getLatestMeasurement(auth.token, id).catch(() => null)));
    setUkur(Object.fromEntries(ids.map((id, i) => [id, hasil[i]])));
  }, [idAnak, auth.token]);
  useEffect(() => { muatUkur(); }, [muatUkur]);

  // Muat ulang diam-diam saat kembali ke Beranda, supaya anak dan pengukuran baru langsung terlihat
  const muatUkurRef = useRef(muatUkur);
  muatUkurRef.current = muatUkur;
  useEffect(() => navigation.addListener('focus', () => { muatUlang(); muatUkurRef.current(); }), [navigation, muatUlang]);

  async function segarkan() {
    setSegar(true);
    await Promise.all([muatUlang(), muatUkur(), artikel.muatDiam()]);
    setSegar(false);
  }

  if (errorAnak && !anak) return <Screen><ErrorBox message={errorAnak} onRetry={muatUlang} /></Screen>;
  if (!anak) return <Screen><Loading /></Screen>;
  const nama = auth.user.name || auth.user.email;
  const m = terpilih ? ukur[terpilih.id] || null : null;
  const bukaAnak = (child) => navigation.navigate('AnakDetail', { child });

  const menu = [
    { label: 'Ukur', icon: 'ruler', tone: 'blue',
      onPress: () => (terpilih ? navigation.navigate('TambahPengukuran', { child: terpilih }) : navigation.navigate('TambahAnak')) },
    { label: 'Gizi', icon: 'apple', tone: 'green', onPress: () => navigation.navigate('Artikel', { kategori: 'gizi' }) },
    { label: 'Gigi', icon: 'tooth', tone: 'red', onPress: () => navigation.navigate('Artikel', { kategori: 'gigi' }) },
    { label: 'Jajanan', icon: 'cookie', tone: 'orange', onPress: () => navigation.navigate('CekJajan') },
    { label: 'Kuis', icon: 'check', tone: 'yellow', onPress: () => navigation.navigate('KuisGizi', { child: terpilih }) },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.tabContent}
        refreshControl={<RefreshControl refreshing={segar || artikel.refreshing} onRefresh={segarkan} />}>
        <View style={[s.row, { gap: 12, marginBottom: 18 }]}>
          <Avatar name={nama} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={[s.muted, { fontSize: 13 }]} numberOfLines={1}>Halo, {nama} 👋</Text>
            <Text style={{ fontFamily: F.judul, fontSize: 22, color: C.text }}>Apa kabar si kecil?</Text>
          </View>
        </View>

        {errorAnak ? <InfoBox tone="orange" icon="alert" text={errorAnak} /> : null}
        {anak.length ? (
          <KarouselAnak anak={anak} terpilih={terpilih} ukur={ukur} onPilih={pilih} onBuka={bukaAnak} />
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

        <SectionHeader title="Menu" />
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 20 }]}>
          {menu.map((x) => (
            <Pressable key={x.label} onPress={x.onPress} accessibilityRole="button"
              style={({ pressed }) => [{ alignItems: 'center', gap: 8 }, pressed && { opacity: 0.8 }]}>
              <IconBox name={x.icon} tone={x.tone} size={62} iconSize={28} radius={20} />
              <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.text }}>{x.label}</Text>
            </Pressable>
          ))}
        </View>

        {terpilih && m ? (
          <Pressable onPress={() => navigation.navigate('TambahPengukuran', { child: terpilih })}
            style={({ pressed }) => [s.row, { gap: 12, backgroundColor: C.primaryLight, borderRadius: 24, padding: 16, marginBottom: 22 }, pressed && { opacity: 0.85 }]}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="calendar" size={24} color={C.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.judulSemi, fontSize: 16, color: C.text }}>Jadwal ukur {terpilih.name}</Text>
              <Text style={[s.small, { marginTop: 2 }]}>{saranUkurBerikutnya(m)}</Text>
            </View>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="arrow-right" size={18} color={C.text} />
            </View>
          </Pressable>
        ) : null}

        <SectionHeader title="Artikel untukmu" action="Lihat semua" onAction={() => navigation.navigate('Artikel')} />
        {artikel.error && !artikel.data ? (
          <InfoBox tone="orange" icon="alert" text={artikel.error}>
            <Pressable onPress={artikel.reload} hitSlop={8}><Text style={[s.link, { color: C.orange, marginTop: 6 }]}>Coba lagi</Text></Pressable>
          </InfoBox>
        ) : !artikel.data ? <Loading /> : artikel.data.length ? artikel.data.slice(0, 3).map((a) => (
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

// ---------- Tab Fasilitas (daftar fasilitas kesehatan) ----------
export function FasilitasScreen({ navigation, route }) {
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

// Daftar layanan fasilitas dari backend (ditambah petugas fasilitas itu)
function DaftarLayanan({ facilityId, onPilih }) {
  const { data, error, reload } = useLoad(() => Api.getFacilityServices(facilityId), [facilityId]);
  if (error && !data) {
    return (
      <InfoBox tone="orange" icon="alert" text={error}>
        <Pressable onPress={reload} hitSlop={8}><Text style={[s.link, { color: C.orange, marginTop: 6 }]}>Coba lagi</Text></Pressable>
      </InfoBox>
    );
  }
  if (!data) return <View style={{ height: 80 }}><Loading /></View>;
  if (!data.length) return <Empty icon="activity" text="Fasilitas ini belum mencantumkan layanan di JejakTumbuh." />;
  return data.map((l) => (
    <Card key={l.id} onPress={onPilih ? () => onPilih(l) : undefined} style={[s.row, { gap: 12, padding: 14 }]}>
      <IconBox name="activity" tone="green" size={44} iconSize={20} radius={14} />
      <View style={{ flex: 1 }}>
        <Text style={s.h3}>{l.name}</Text>
        {l.schedule ? <Text style={[s.small, { marginTop: 2 }]}>Jadwal: {l.schedule}</Text> : null}
        <Text style={[s.small, { marginTop: 2 }]}>Biaya: {teksBiaya(l.fee)}</Text>
      </View>
      {onPilih ? <Icon name="chevron-right" size={20} color={C.muted} /> : null}
    </Card>
  ));
}

export function FasilitasDetailScreen({ navigation, route }) {
  const { role } = useAuth();
  const orangTua = role === 'orang_tua';
  const f = route.params.item;
  const g = gayaJenis(f.type);
  const baris = [
    ['map-pin', 'Alamat', [f.address, f.city].filter(Boolean).join(', ')],
    ['activity', 'Layanan umum', f.services],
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
        <SectionHeader title="Layanan di fasilitas ini" style={{ marginTop: 6 }} />
        <DaftarLayanan facilityId={f.id} onPilih={orangTua
          ? (l) => navigation.navigate('BuatJadwal', { facility: { id: f.id, name: f.name }, serviceId: l.id })
          : undefined} />
        {orangTua ? (
          <Button title="Buat Jadwal Pemeriksaan" style={{ marginBottom: 14, marginTop: 4 }}
            onPress={() => navigation.navigate('BuatJadwal', { facility: { id: f.id, name: f.name } })} />
        ) : null}
        {f.phone ? (
          <Button title="Telepon" variant={orangTua ? 'secondary' : 'primary'} onPress={() => Linking.openURL(`tel:${f.phone.replace(/[^\d+]/g, '')}`)} style={{ marginBottom: 14 }} />
        ) : null}
        <Button title="Buka di Google Maps" variant="secondary" onPress={() => Linking.openURL(peta)} />
      </ScrollView>
    </Screen>
  );
}
