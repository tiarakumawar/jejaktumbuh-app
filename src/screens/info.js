// Layar Beranda, artikel, dan fasilitas kesehatan
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, FlatList, Linking, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { useRingkasan } from '../context/RingkasanContext';
import { KONSUL_ORANG_TUA } from '../utils/ringkasan';
import { Icon } from '../components/icons';
import {
  AppBar, Bulatan, Button, C, Card, Chip, Dekor, Empty, ErrorBox, F, IconBox, InfoBox, Loading, Maskot,
  MenuGrid, NADA, Screen, SearchBar, SectionHeader, inisial, s, useIsiTab,
} from '../components/ui';
import { KartuAnak, TINGGI_KARTU_ANAK, tglSingkat } from './anak';
import { buatIndeks, cari as cariFuzzy } from '../utils/fuzzySearch';
import { JENIS, gayaJenis, teksBiaya } from '../utils/fasilitas';
import { MENU_BERANDA, MENU_TAMU, tujuanMenu } from '../utils/menu';
import { KUNING_DEKAT, ORANYE_PENUH } from '../utils/jadwal';
import { susunJadwalTerdekat } from '../utils/jadwalTerdekat';
import { warnaInisial } from '../utils/profil';
import { sapaanWaktu, teksSapaan } from '../utils/sapaan';
import { tipsHariIni } from '../utils/tips';
import { Ilustrasi } from '../components/ilustrasi';
import { MaskotHidup, useKurangiGerak } from '../components/gerak';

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

// Kartu Pemeriksaan di bawah menu: SATU-SATUNYA tempat hitung mundur di Beranda.
// Ikon kalender untuk baris jadwal hari ini atau besok di kartu Jadwal terdekat.
// Ikon kalender yang bergoyang kecil sekali setiap Beranda dibuka (jadwal hari ini atau besok).
// Kurangi gerakan aktif: diam.
function KalenderGoyang({ warna, latar, goyang }) {
  const kurangi = useKurangiGerak();
  const putar = useRef(new Animated.Value(0)).current;
  useFocusEffect(useCallback(() => {
    if (!goyang || kurangi) return undefined;
    putar.setValue(0);
    const anim = Animated.sequence([1, -1, 0.6, -0.4, 0].map((toValue) => Animated.timing(putar, {
      toValue, duration: 120, easing: Easing.inOut(Easing.quad), useNativeDriver: true,
    })));
    const t = setTimeout(() => anim.start(), 400);
    return () => { clearTimeout(t); anim.stop(); };
  }, [goyang, kurangi, putar]));
  const rotate = putar.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  return (
    <Animated.View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: latar, alignItems: 'center', justifyContent: 'center', transform: [{ rotate }] }}>
      <Icon name="calendar" size={24} color={warna} />
    </Animated.View>
  );
}

// Kartu "Jadwal terdekat": satu baris per anak (warna tema anak, faskes, hari, jam), urut dari yang terdekat,
// maksimal 3 baris (utils/jadwalTerdekat.js). Jadwal hari ini atau besok: baris oranye penuh dengan kalender
// bergoyang; 2-7 hari: kuning. Anak tanpa jadwal: belum terhubung (tombol Hubungkan), menunggu persetujuan,
// atau belum ada jadwal.
function BarisJadwal({ b, tema, onPress }) {
  const nama = b.child.name.split(' ')[0];
  if (b.jenis === 'jadwal') {
    const mendesak = b.tingkat === 'mendesak';
    const dekat = b.tingkat === 'dekat';
    const teks = mendesak ? C.white : C.text;
    return (
      <Pressable onPress={onPress} accessibilityRole="button"
        accessibilityLabel={`Jadwal ${b.child.name}, ${b.judul}, ${b.tanggal} pukul ${b.jam}, ${b.faskes}`}
        style={({ pressed }) => [s.row, {
          gap: 12, padding: 12, borderRadius: 20,
          backgroundColor: mendesak ? ORANYE_PENUH : dekat ? KUNING_DEKAT : C.bg,
        }, pressed && { opacity: 0.85 }]}>
        {mendesak ? (
          <KalenderGoyang goyang warna={ORANYE_PENUH} latar={C.white} />
        ) : (
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: tema.cincin, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.judul, fontSize: 20, color: warnaInisial(tema.cincin) }}>{inisial(b.child.name)}</Text>
          </View>
        )}
        <View style={{ flex: 1 }}>
          <View style={[s.row, { gap: 6 }]}>
            {mendesak ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tema.cincin, borderWidth: 1.5, borderColor: C.white }} /> : null}
            <Text style={{ flexShrink: 1, fontFamily: F.semibold, fontSize: 12, color: teks }} numberOfLines={1}>
              {nama} · {b.wajib ? 'Pemeriksaan wajib' : 'Jadwal tambahan'}
            </Text>
          </View>
          <Text style={{ fontFamily: F.judul, fontSize: mendesak ? 20 : 17, lineHeight: mendesak ? 26 : 22, color: teks }} numberOfLines={1}>
            {b.judul}
          </Text>
          <Text style={{ fontFamily: F.medium, fontSize: 12, color: teks }} numberOfLines={1}>{b.faskes}</Text>
        </View>
        {!mendesak ? (
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.text }}>{b.tanggal}</Text>
            <Text style={{ fontFamily: F.judul, fontSize: 16, color: C.text }}>{b.jam}</Text>
          </View>
        ) : <Icon name="chevron-right" size={20} color={teks} />}
      </Pressable>
    );
  }
  const keterangan = {
    belum: b.ditolak ? `Pengajuan ke ${b.ditolak.name} ditolak` : 'Belum terhubung ke faskes',
    menunggu: `Menunggu persetujuan ${b.faskes}`,
    kosong: `${b.faskes} · Belum ada jadwal`,
  }[b.jenis];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${b.child.name}, ${keterangan}`}
      style={({ pressed }) => [s.row, { gap: 12, padding: 12, borderRadius: 20, backgroundColor: C.bg }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: tema.cincin, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.judul, fontSize: 20, color: warnaInisial(tema.cincin) }}>{inisial(b.child.name)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.text }} numberOfLines={1}>{nama}</Text>
        <Text style={[s.small, { color: '#5C5768' }]} numberOfLines={2}>{keterangan}</Text>
      </View>
      {b.jenis === 'belum' ? (
        <View style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: C.primary, justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.text }}>Hubungkan</Text>
        </View>
      ) : b.jenis === 'menunggu' ? <Icon name="clock" size={20} color={C.orange} /> : <Icon name="chevron-right" size={20} color={C.muted} />}
    </Pressable>
  );
}

// badge: jadwal wajib 7 hari ke depan yang belum dikonfirmasi hadir (kontrak 1.5.0)
function KartuJadwalTerdekat({ susunan, temaUntuk, navigation, badge }) {
  if (!susunan?.baris.length) return null;
  return (
    <View style={{ marginBottom: 20 }}>
      <SectionHeader title="Jadwal terdekat" action="Lihat semua" onAction={() => navigation.navigate('Agenda')} badge={badge} />
      <View style={[s.shadowCard, { backgroundColor: C.white, borderRadius: 24, padding: 8, gap: 8 }]}>
        {susunan.baris.map((b) => (
          <BarisJadwal key={b.child.id} b={b} tema={temaUntuk(b.child)}
            onPress={() => (b.jenis === 'jadwal'
              ? navigation.navigate('JadwalDetail', { id: b.jadwal.id })
              : navigation.navigate('AnakDetail', { child: b.child }))} />
        ))}
        {susunan.lebih ? (
          <Pressable onPress={() => navigation.navigate('Agenda')} accessibilityRole="link" style={{ paddingVertical: 8, alignItems: 'center' }}>
            <Text style={[s.link, { color: C.accent }]}>Lihat {susunan.total - susunan.baris.length} anak lainnya di Agenda</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

// Sapaan sesuai waktu lokal HP dengan ilustrasi matahari atau bulan (utils/sapaan.js).
// Dipakai juga dashboard dokter, petugas, dan admin.
export function Sapaan({ nama, judul }) {
  const sekarang = new Date();
  const { ilustrasi } = sapaanWaktu(sekarang);
  return (
    <View style={[s.row, { gap: 12, marginBottom: 18 }]}>
      <Ilustrasi nama={ilustrasi} size={52} />
      <View style={{ flex: 1 }}>
        <Text style={[s.muted, { fontSize: 13 }]} numberOfLines={1}>{teksSapaan(sekarang, nama)}</Text>
        <Text style={{ fontFamily: F.judul, fontSize: 22, color: C.text }}>{judul}</Text>
      </View>
    </View>
  );
}

// Banner Tips ringkas (sekitar 64-72 px): maskot kecil di kiri, satu kalimat di tengah (maks 2 baris),
// tautan "Baca" di kanan. Isi dan sumber dari artikel di aplikasi (utils/tips.js), sesuai umur anak yang tampil.
function BannerTips({ navigation, child }) {
  const tips = tipsHariIni(new Date(), child?.birth_date);
  const baca = () => navigation.navigate('ArtikelDetail', { id: tips.artikelId });
  // Ukuran sama untuk Beranda orang tua dan Beranda tamu: tips 12 px (ukuran sebelum diubah ke 15 px), label 10 px,
  // tanpa menyusut otomatis. "Baca" di baris label supaya tips mendapat lebar penuh dan muat 2 baris
  // (tips maksimal 72 karakter, dites). Batas 3 baris hanya pengaman supaya teks tidak terpotong.
  return (
    <View style={[s.row, {
      gap: 10, minHeight: 64, backgroundColor: C.greenLight, borderRadius: 20, paddingVertical: 10, paddingLeft: 10, paddingRight: 12,
      marginBottom: 20,
    }]}>
      <MaskotHidup pose="halo" size={40} />
      <View style={{ flex: 1 }}>
        <View style={[s.row, { gap: 8 }]}>
          <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 10, lineHeight: 13, color: '#1B6B45' }} numberOfLines={1}>
            Tips · {tips.sumberSingkat}
          </Text>
          <Pressable onPress={baca} hitSlop={10} accessibilityRole="link" accessibilityLabel={`Baca artikel ${tips.judulArtikel}`}
            style={({ pressed }) => [s.row, { gap: 1 }, pressed && { opacity: 0.6 }]}>
            <Text style={{ fontFamily: F.semibold, fontSize: 11, lineHeight: 13, color: '#1B6B45' }}>Baca</Text>
            <Icon name="chevron-right" size={12} color="#1B6B45" />
          </Pressable>
        </View>
        <Text style={{ fontFamily: F.medium, fontSize: 12, lineHeight: 16, color: C.text, marginTop: 2 }} numberOfLines={3}
          accessibilityLabel={`Tips: ${tips.teks} Sumber: ${tips.sumber}`}>
          {tips.teks}
        </Text>
      </View>
    </View>
  );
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
    // Jarak tetap: kartu (tinggi sama) -> 12 px -> titik indikator -> 20 px -> menu.
    // Satu anak (tanpa titik): kartu -> 20 px -> menu.
    <View onLayout={(e) => setLebar(Math.floor(e.nativeEvent.layout.width))} style={{ marginBottom: 20 }}>
      <View style={{ height: TINGGI_KARTU_ANAK }}>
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
          extraData={indeks}
          renderItem={({ item }) => {
            const m = ukur[item.id] || null;
            return (
              <View style={{ width: lebar }}>
                <KartuAnak child={item} m={m} aktif={item.id === anak[indeks]?.id}
                  statKetiga={[m ? tglSingkat(m.measured_at) : '-', 'Terakhir']} onPress={() => onBuka(item)}
                  style={{ marginBottom: 0 }} />
              </View>
            );
          }}
        />
      ) : null}
      </View>
      {anak.length > 1 ? (
        <View style={[s.row, { justifyContent: 'center', gap: 6, height: 8, marginTop: 12 }]}>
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
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const { anak, error: errorAnak, terpilih, pilih, muatUlang, temaUntuk } = useAnak();
  const { jumlah, muat: muatRingkasan } = useRingkasan();
  const artikel = useLoad(() => Api.getArticles(''), []);
  const [ukur, setUkur] = useState({}); // pengukuran terakhir per id anak
  const [berikut, setBerikut] = useState({}); // respons /next-checkup per id anak (jadwal wajib, faskes terhubung)
  const [semuaJadwal, setSemuaJadwal] = useState([]); // GET /appointments (jadwal tambahan ikut dihitung)
  const [links, setLinks] = useState([]); // GET /facility-links (pengajuan yang menunggu persetujuan)
  const [segar, setSegar] = useState(false);

  const idAnak = (anak || []).map((a) => a.id).join(',');
  const muatUkur = useCallback(async () => {
    const ids = idAnak ? idAnak.split(',') : [];
    if (!ids.length) return;
    const hasil = await Promise.all(ids.map((id) => Api.getLatestMeasurement(auth.token, id).catch(() => null)));
    setUkur(Object.fromEntries(ids.map((id, i) => [id, hasil[i]])));
  }, [idAnak, auth.token]);
  useEffect(() => { muatUkur(); }, [muatUkur]);
  // Jadwal wajib berikutnya per anak. Gagal memuat tidak mengganggu Beranda: hitung mundur disembunyikan.
  const muatJadwal = useCallback(async () => {
    const ids = idAnak ? idAnak.split(',') : [];
    if (!ids.length) return;
    const [hasil, daftarJadwal, daftarLink] = await Promise.all([
      Promise.all(ids.map((id) => Api.getNextCheckup(auth.token, id).catch(() => null))),
      Api.getAppointments(auth.token).catch(() => null),
      Api.getFacilityLinks(auth.token).catch(() => null),
    ]);
    setBerikut(Object.fromEntries(ids.map((id, i) => [id, hasil[i]])));
    if (daftarJadwal) setSemuaJadwal(daftarJadwal);
    if (daftarLink) setLinks(daftarLink);
  }, [idAnak, auth.token]);
  useEffect(() => { muatJadwal(); }, [muatJadwal]);

  // Muat ulang diam-diam saat kembali ke Beranda, supaya anak, pengukuran, dan jadwal baru langsung terlihat
  const muatUkurRef = useRef(muatUkur);
  muatUkurRef.current = muatUkur;
  const muatJadwalRef = useRef(muatJadwal);
  muatJadwalRef.current = muatJadwal;
  useEffect(() => navigation.addListener('focus', () => {
    muatUlang(); muatUkurRef.current(); muatJadwalRef.current();
  }), [navigation, muatUlang]);

  async function segarkan() {
    setSegar(true);
    await Promise.all([muatUlang(), muatUkur(), muatJadwal(), artikel.muatDiam(), muatRingkasan()]);
    setSegar(false);
  }

  if (errorAnak && !anak) return <Screen><ErrorBox message={errorAnak} onRetry={muatUlang} /></Screen>;
  if (!anak) return <Screen><Loading /></Screen>;
  const nama = auth.user.name || auth.user.email;
  const susunan = anak.length ? susunJadwalTerdekat({ anak, berikut, jadwal: semuaJadwal, links }) : null;
  const bukaAnak = (child) => navigation.navigate('AnakDetail', { child });

  // 4 menu utama (lihat utils/menu.js).
  // Urutan Beranda: sapaan, kartu anak, menu, kartu jadwal, Tips hari ini, Artikel terbaru.
  // Badge Konsultasi: balasan dokter yang belum dibaca
  const menu = MENU_BERANDA.map((x) => ({
    ...x,
    badge: x.label === 'Konsultasi' ? jumlah(KONSUL_ORANG_TUA) : 0, // balasan belum dibaca + menunggu bayar
    onPress: () => navigation.navigate(...tujuanMenu(x, terpilih)), // params baru setiap tekan
  }));

  return (
    <Screen>
      <ScrollView contentContainerStyle={isiTab}
        refreshControl={<RefreshControl refreshing={segar || artikel.refreshing} onRefresh={segarkan} />}>
        <Sapaan nama={nama} judul="Apa kabar si kecil?" />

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

        <MenuGrid item={menu} />

        <KartuJadwalTerdekat susunan={susunan} temaUntuk={temaUntuk} navigation={navigation}
          badge={jumlah('jadwal_wajib_belum_dikonfirmasi_7_hari')} />

        {/* Tips mengikuti umur anak yang sedang tampil di kartu (berganti saat kartu digeser) */}
        <BannerTips navigation={navigation} child={terpilih} />

        <SectionHeader title="Artikel terbaru" action="Lihat semua" onAction={() => navigation.navigate('Artikel')} />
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

// ---------- Beranda tamu (belum login) ----------
// Fitur yang bisa dipakai tanpa akun: artikel, fasilitas, Cek Jajanan, Kuis Gizi.
export function BerandaTamuScreen({ navigation }) {
  const { pesanKeluar } = useAuth();
  const artikel = useLoad(() => Api.getArticles(''), []);
  const menu = MENU_TAMU.map((x) => ({ ...x, onPress: () => navigation.navigate(...tujuanMenu(x)) }));
  return (
    <Screen>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]}
        refreshControl={<RefreshControl refreshing={artikel.refreshing} onRefresh={artikel.reload} />}>
        <Sapaan judul="Selamat datang di JejakTumbuh" />
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
          <Button title="Masuk" onPress={() => navigation.navigate('Login')} style={{ flex: 1, height: 48 }} />
          <Button title="Daftar" variant="secondary" onPress={() => navigation.navigate('Register')} style={{ flex: 1, height: 48 }} />
        </View>
        {pesanKeluar ? <InfoBox tone="orange" icon="alert" text={pesanKeluar} /> : null}

        <MenuGrid item={menu} />

        <BannerTips navigation={navigation} />

        <SectionHeader title="Artikel terbaru" action="Lihat semua" onAction={() => navigation.navigate('Artikel')} />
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
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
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

  // Tamu membuka Fasilitas dari beranda tamu (bukan tab), jadi perlu tombol kembali
  const kembali = route.params?.kembali;
  const header = (
    <View>
      {kembali ? <AppBar title="Fasilitas Kesehatan" onBack={() => navigation.goBack()} /> : <Text style={s.h1}>Fasilitas Kesehatan</Text>}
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
          contentContainerStyle={isiTab}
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
