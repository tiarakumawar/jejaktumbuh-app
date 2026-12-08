// Layar Beranda, artikel, fasilitas kesehatan, dan data kelompok mitra
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Button, C, Card, Chip, Empty, ErrorBox, F, IconBox, Loading, NADA, Screen, SearchBar,
  SectionHeader, s,
} from '../components/ui';
import { jenisKelamin, koma, ringkasanStatus, tglIndo, usiaTeks } from './anak';

export const KATEGORI = { gizi: 'Gizi', tumbuh_kembang: 'Tumbuh Kembang', gigi: 'Gigi' };
const GAYA_KATEGORI = {
  gizi: { icon: 'apple', tone: 'green' },
  tumbuh_kembang: { icon: 'ruler', tone: 'primary' },
  gigi: { icon: 'smile', tone: 'orange' },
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
  klinik_tumbuh_kembang: { icon: 'sprout', tone: 'green' },
  dokter_gigi_anak: { icon: 'smile', tone: 'orange' },
  rumah_sakit: { icon: 'rumah-sakit', tone: 'primary' },
};
const gayaKategori = (k) => GAYA_KATEGORI[k] || { icon: 'book', tone: 'primary' };
const gayaJenis = (k) => GAYA_JENIS[k] || { icon: 'map-pin', tone: 'primary' };

// Perkiraan lama baca: sekitar 200 kata per menit
const menitBaca = (a) => Math.max(1, Math.round(String(a.content || '').split(/\s+/).length / 200));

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
    <Card onPress={onPress} style={[s.row, { gap: 14 }]}>
      <IconBox name={g.icon} tone={g.tone} size={64} iconSize={28} radius={16} />
      <View style={{ flex: 1, gap: 6 }}>
        <Chip label={KATEGORI[item.category] || item.category} tone={g.tone} />
        <Text style={[s.h3, { fontSize: 14 }]} numberOfLines={2}>{item.title}</Text>
        <Text style={s.small}>{menitBaca(item)} menit baca</Text>
      </View>
    </Card>
  );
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
  const [cari, setCari] = useState('');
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
    { label: 'Ukur', icon: 'ruler', bg: C.primaryLight, fg: C.primary,
      onPress: () => (anak ? navigation.navigate('TambahPengukuran', { child: anak }) : navigation.navigate('TambahAnak')) },
    { label: 'Gizi', icon: 'apple', bg: NADA.green.bg, fg: C.green,
      onPress: () => navigation.navigate('Artikel', { kategori: 'gizi' }) },
    { label: 'Gigi', icon: 'smile', bg: C.primary100, fg: C.primary,
      onPress: () => navigation.navigate('Artikel', { kategori: 'gigi' }) },
    { label: 'Jajanan', icon: 'scan', bg: NADA.orange.bg, fg: C.orange,
      onPress: () => navigation.navigate('CekJajan') },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.tabContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />} keyboardShouldPersistTaps="handled">
        <View style={[s.row, { gap: 12, marginBottom: 18 }]}>
          <Avatar name={nama} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={[s.muted, { fontSize: 13 }]} numberOfLines={1}>Halo, {nama}</Text>
            <Text style={s.h2}>Apa kabar si kecil?</Text>
          </View>
        </View>

        <SearchBar placeholder="Cari artikel" value={cari} onChangeText={setCari}
          onSubmitEditing={() => cari.trim() && navigation.navigate('Artikel', { q: cari.trim() })} />

        {anak ? (
          <Pressable onPress={() => navigation.navigate('AnakDetail', { child: anak })}
            style={({ pressed }) => [{ backgroundColor: C.primary, borderRadius: 24, padding: 18, marginBottom: 18 }, s.shadowFloating, pressed && { opacity: 0.9 }]}>
            <View style={[s.row, { gap: 12 }]}>
              <Avatar name={anak.name} size={48} inverse />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 17, color: C.white }} numberOfLines={1}>{anak.name}</Text>
                <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.white }}>{jenisKelamin(anak.sex)} · {usiaTeks(anak.birth_date)}</Text>
              </View>
              {ring ? <Chip label={ring.label} tone={ring.tone} style={{ alignSelf: 'center' }} /> : null}
            </View>
            <View style={{
              flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14,
              backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12,
            }}>
              {m ? (
                [['calendar', tglIndo(m.measured_at)], ['activity', `${koma(m.weight_kg)} kg`], ['ruler', `${koma(m.height_cm)} cm`]].map(([ic, t]) => (
                  <View key={ic} style={[s.row, { gap: 6 }]}>
                    <Icon name={ic} size={16} color={C.white} />
                    <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.white }}>{t}</Text>
                  </View>
                ))
              ) : (
                <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.white }}>Belum ada pengukuran. Ketuk untuk mencatat.</Text>
              )}
            </View>
          </Pressable>
        ) : (
          <Pressable onPress={() => navigation.navigate('TambahAnak')}
            style={[{ backgroundColor: C.primary, borderRadius: 24, padding: 18, marginBottom: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }, s.shadowFloating]}>
            <IconBox name="baby" size={48} iconSize={24} radius={24} solid />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 16, color: C.white }}>Tambah profil anak</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 12, color: C.white }}>Mulai catat pertumbuhan si kecil</Text>
            </View>
            <Icon name="chevron-right" size={20} color={C.white} />
          </Pressable>
        )}

        <SectionHeader title="Layanan" />
        <View style={[s.row, { justifyContent: 'space-between', marginBottom: 18 }]}>
          {menu.map((x) => (
            <Pressable key={x.label} onPress={x.onPress} style={({ pressed }) => [{ alignItems: 'center', gap: 8 }, pressed && { opacity: 0.8 }]}>
              <View style={{ width: 62, height: 62, borderRadius: 20, backgroundColor: x.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={x.icon} size={26} color={x.fg} />
              </View>
              <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.text }}>{x.label}</Text>
            </Pressable>
          ))}
        </View>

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

  const kata = cari.trim().toLowerCase();
  const daftar = (data || []).filter((a) => !kata
    || `${a.title} ${a.summary} ${a.content}`.toLowerCase().includes(kata));
  const [utama, ...lain] = daftar;

  const header = (
    <View>
      <AppBar title="Artikel Kesehatan" onBack={() => navigation.goBack()} />
      <SearchBar placeholder="Cari artikel" value={cari} onChangeText={setCari} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, marginHorizontal: -24 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 24 }}>
        <Chip label="Semua" active={!kategori} onPress={() => setKategori('')} />
        {Object.entries(KATEGORI).map(([k, v]) => (
          <Chip key={k} label={v} active={kategori === k} onPress={() => setKategori(k)} />
        ))}
      </ScrollView>
      {utama ? (
        <Pressable onPress={() => navigation.navigate('ArtikelDetail', { id: utama.id })}
          style={({ pressed }) => [{ backgroundColor: C.primary, borderRadius: 24, padding: 20, marginBottom: 16 }, s.shadowFloating, pressed && { opacity: 0.9 }]}>
          <Chip label={KATEGORI[utama.category] || utama.category} style={{ backgroundColor: C.white }} />
          <Text style={{ fontFamily: F.semibold, fontSize: 20, lineHeight: 26, color: C.white, marginTop: 10 }}>{utama.title}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 18, color: C.white, marginTop: 10 }} numberOfLines={3}>{utama.summary}</Text>
          <View style={[s.row, { gap: 6, marginTop: 10 }]}>
            <Icon name="clock" size={14} color={C.white} />
            <Text style={{ fontFamily: F.medium, fontSize: 11, color: C.white }}>{menitBaca(utama)} menit baca</Text>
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
          ListEmptyComponent={!data ? <Loading /> : !utama ? <Empty icon="book" text={kata ? `Tidak ada artikel yang cocok dengan "${cari.trim()}".` : 'Belum ada artikel di kategori ini.'} /> : null}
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
  const n = NADA[g.tone];
  const sumber = pisahSumber(data.source);
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        {back}
        <View style={{ height: 170, borderRadius: 24, backgroundColor: n.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
          <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={g.icon} size={52} color={n.fg} />
          </View>
        </View>
        <View style={[s.row, { gap: 10, marginBottom: 16 }]}>
          <Chip label={KATEGORI[data.category] || data.category} tone={g.tone} />
          <View style={[s.row, { gap: 4 }]}>
            <Icon name="clock" size={14} color={C.muted} />
            <Text style={[s.muted, { fontSize: 12 }]}>{menitBaca(data)} menit baca</Text>
          </View>
        </View>
        <Text style={{ fontFamily: F.bold, fontSize: 22, lineHeight: 29, color: C.text }}>{data.title}</Text>
        {String(data.content || '').split(/\n\s*\n/).map((p, i) => (
          <Text key={i} style={[s.body, { marginTop: 16 }]}>{p.trim()}</Text>
        ))}
        {sumber.length ? (
          <Card style={[s.row, { gap: 12, alignItems: 'flex-start', marginTop: 20 }]}>
            <IconBox name="book" size={40} iconSize={20} />
            <View style={{ flex: 1 }}>
              <Text style={s.small}>Sumber</Text>
              {sumber.map((x, i) => (
                <Pressable key={i} disabled={!x.url} onPress={() => Linking.openURL(x.url)} style={{ marginTop: 4 }}>
                  <Text style={{ fontFamily: F.semibold, fontSize: 13, lineHeight: 19, color: C.text }}>{x.judul}</Text>
                  {x.url ? <Text style={[s.link, { fontSize: 11 }]} numberOfLines={1}>{x.url}</Text> : null}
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

  const kata = cari.trim().toLowerCase();
  const daftar = (data || []).filter((f) => !kata
    || `${f.name} ${f.address} ${f.services}`.toLowerCase().includes(kata));
  const kota = [...new Set((data || []).map((f) => f.city).filter(Boolean))].join(', ');

  const header = (
    <View>
      <Text style={s.h1}>Fasilitas Kesehatan</Text>
      <View style={[s.row, { gap: 6, marginTop: 2, marginBottom: 16, minHeight: 20 }]}>
        {kota ? (<><Icon name="map-pin" size={16} color={C.primary} /><Text style={[s.muted, { fontSize: 13 }]}>Kota {kota}</Text></>) : null}
      </View>
      <SearchBar placeholder="Cari puskesmas atau rumah sakit" value={cari} onChangeText={setCari} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, marginHorizontal: -24 }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 24 }}>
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
          ListEmptyComponent={!data ? <Loading /> : <Empty icon="map-pin" text={kata ? 'Tidak ada fasilitas yang cocok.' : 'Belum ada fasilitas untuk jenis ini.'} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const g = gayaJenis(item.type);
            return (
              <Card onPress={() => navigation.navigate('FasilitasDetail', { item })} style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
                <IconBox name={g.icon} tone={g.tone} size={46} iconSize={22} radius={14} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.h3, { fontSize: 14 }]}>{item.name}</Text>
                  <View style={[s.row, { gap: 4, marginTop: 4, alignItems: 'flex-start' }]}>
                    <View style={{ marginTop: 2 }}><Icon name="map-pin" size={14} color={C.muted} /></View>
                    <Text style={[s.muted, { flex: 1 }]} numberOfLines={2}>{item.address}</Text>
                  </View>
                  <View style={[s.row, { justifyContent: 'space-between', marginTop: 8, gap: 8 }]}>
                    <Chip label={JENIS[item.type] || item.type} tone={g.tone} />
                    {item.phone ? (
                      <View style={[s.row, { gap: 4 }]}>
                        <Icon name="phone" size={14} color={C.primary} />
                        <Text style={[s.link, { fontSize: 12 }]}>{item.phone}</Text>
                      </View>
                    ) : null}
                  </View>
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
  ].filter(([, , v]) => v);
  const peta = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    f.latitude ? `${f.latitude},${f.longitude}` : `${f.name}, ${f.address}, ${f.city}`)}`;
  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <AppBar title="Detail Fasilitas" onBack={() => navigation.goBack()} />
        <Card style={{ padding: 16 }}>
          <View style={[s.row, { gap: 12 }]}>
            <IconBox name={g.icon} tone={g.tone} size={56} iconSize={26} radius={16} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.h2}>{f.name}</Text>
              <Chip label={JENIS[f.type] || f.type} tone={g.tone} />
            </View>
          </View>
        </Card>
        <Card style={{ padding: 16 }}>
          {baris.map(([ic, k, v], i) => (
            <View key={k} style={[s.row, { gap: 12, alignItems: 'flex-start', marginTop: i ? 14 : 0 }]}>
              <IconBox name={ic} size={36} iconSize={18} radius={10} />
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

// ---------- Data dari API kelompok lain ----------
// Kalau URL belum diisi atau /health gagal, tampilkan pesan "belum tersedia" tanpa crash.
async function muatMitra(key) {
  if (!(await Api.cekMitraHidup(key))) return { tersedia: false, items: [] };
  return { tersedia: true, items: await Api.getMitraData(key) };
}

export function MitraScreen({ navigation, route }) {
  const key = route.params && route.params.key;
  const m = Api.MITRA.find((x) => x.key === key) || { nama: 'Layanan', deskripsi: '' };
  const { data, error, refreshing, reload } = useLoad(() => muatMitra(key), [key]);
  const tidakTersedia = data && !data.tersedia;
  return (
    <Screen>
      <FlatList
        contentContainerStyle={s.content}
        data={data ? data.items : []}
        keyExtractor={(x) => x.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View style={{ marginBottom: 4 }}>
            <AppBar title={m.nama} onBack={() => navigation.goBack()} />
            {error ? <ErrorBox message={error} onRetry={reload} /> : null}
            {!data && !error ? <Loading /> : null}
          </View>
        )}
        ListEmptyComponent={tidakTersedia ? (
          <Empty icon="info" text={`Layanan ${m.nama} belum tersedia, coba lagi nanti.`} action="Coba lagi" onAction={reload} />
        ) : data ? <Empty text="Belum ada data dari layanan ini." /> : null}
        renderItem={({ item }) => (
          <Card>
            <Text style={[s.h3, { fontSize: 14 }]}>{item.judul}</Text>
            {item.keterangan ? <Text style={[s.muted, { marginTop: 2 }]}>{item.keterangan}</Text> : null}
          </Card>
        )}
      />
    </Screen>
  );
}
