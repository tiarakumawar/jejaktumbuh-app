// Dashboard tab pertama untuk dokter, petugas faskes, dan admin (kontrak 1.5.0).
// Gaya sama dengan Beranda orang tua: sapaan sesuai jam, kartu pastel, maskot jerapah dengan properti peran,
// angka yang menghitung naik, dan menu cepat berilustrasi.
// Semua angka dari GET /ringkasan-saya (RingkasanContext): dimuat ulang saat layar dibuka, saat ditarik ke bawah,
// dan saat aplikasi kembali dari latar belakang. Daftar hari ini dimuat dengan aturan yang sama.
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { useRingkasan, useSaatAktif } from '../context/RingkasanContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { jadwalHariIni, kunjunganHariIni, statusKonsulDokter } from '../utils/dashboard';
import { grupAngkaAdmin } from '../utils/admin';
import { ringkasFaskes } from '../utils/pantau';
import { STATUS_HOME, STATUS_JADWAL, infoStatus } from '../utils/status';
import { Icon } from '../components/icons';
import { MaskotHidup, useAngkaNaik } from '../components/gerak';
import {
  Badge, Bulatan, Button, C, Chip, F, IconBox, InfoBox, MenuGrid, NADA, Screen, SectionHeader, s, useIsiTab, useJarakBawahTab,
} from '../components/ui';
import { Sapaan } from './info';

// Muat daftar hari ini setiap layar dibuka dan saat aplikasi kembali aktif; angka ringkasan ikut dimuat ulang.
// fn boleh null (admin tidak punya daftar). fokusKe memutar ulang angka yang menghitung naik.
function useDashboard(fn) {
  const { muat } = useRingkasan();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [segar, setSegar] = useState(false);
  const [fokusKe, setFokusKe] = useState(0);
  const muatDaftar = useCallback(async () => {
    if (!fn) return;
    try {
      setData(await fn());
      setError('');
    } catch (e) {
      setError(pesanUntukPengguna(e));
    }
  }, [fn]);
  useFocusEffect(useCallback(() => {
    setFokusKe((n) => n + 1);
    muat();
    muatDaftar();
  }, [muat, muatDaftar]));
  useSaatAktif(() => { muatDaftar(); setFokusKe((n) => n + 1); });
  async function segarkan() {
    setSegar(true);
    await Promise.all([muat(), muatDaftar()]);
    setSegar(false);
  }
  return { data, error, segar, segarkan, fokusKe, muatDaftar };
}

// Kartu sambutan pastel: maskot peran di kanan, isi di kiri
function KartuSambut({ warna, pose, fokusKe, children, onPress, label }) {
  const isi = (
    <>
      <Bulatan size={170} color={C.white} opacity={0.35} style={{ right: -40, top: -50 }} />
      <MaskotHidup pose={pose} size={104} aktif={fokusKe} style={{ position: 'absolute', right: 4, bottom: -6 }} />
      <View style={{ marginRight: 104 }}>{children}</View>
    </>
  );
  const gaya = { backgroundColor: warna, borderRadius: 28, padding: 18, minHeight: 128, overflow: 'hidden', marginBottom: 16, justifyContent: 'center' };
  if (!onPress) return <View style={gaya}>{isi}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [gaya, pressed && { opacity: 0.9 }]}>
      {isi}
    </Pressable>
  );
}

// Kotak angka ringkas (tinggi sekitar 80 px), isi rata tengah: ikon kecil di atas, angka tebal yang menghitung naik,
// label satu baris, keterangan kecil di bawahnya. angka null: masih memuat ('-').
const TINGGI_KOTAK = 80;
function KotakAngka({ icon, tone, angka, label, sub, onPress, fokusKe }) {
  const n = NADA[tone] || NADA.yellow;
  const tampil = useAngkaNaik(typeof angka === 'number' ? angka : '-', { ulang: fokusKe });
  const isi = (
    <>
      <Icon name={icon} size={14} color={n.fg} />
      <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 24, color: C.text, marginTop: 2 }}>{tampil}</Text>
      <Text style={{ fontFamily: F.semibold, fontSize: 11, lineHeight: 14, color: C.text, textAlign: 'center' }} numberOfLines={1}
        adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Text>
      {sub ? <Text style={{ fontFamily: F.regular, fontSize: 10, lineHeight: 12, color: '#4A4556', textAlign: 'center' }} numberOfLines={1}>{sub}</Text> : null}
    </>
  );
  const gaya = {
    flex: 1, minHeight: TINGGI_KOTAK, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 6, backgroundColor: n.bg,
    alignItems: 'center', justifyContent: 'center',
  };
  const teks = `${label}${sub ? ` ${sub}` : ''}: ${angka ?? 'memuat'}`;
  if (!onPress) return <View style={gaya} accessible accessibilityLabel={teks}>{isi}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${teks}, buka`}
      style={({ pressed }) => [gaya, pressed && { opacity: 0.85 }]}>
      {isi}
    </Pressable>
  );
}

// Kotak angka per baris (admin 3, dokter dan petugas 2)
function GridAngka({ item, fokusKe, kolom = 2, style }) {
  const baris = [];
  for (let i = 0; i < item.length; i += kolom) baris.push(item.slice(i, i + kolom));
  return (
    <View style={[{ gap: 10, marginBottom: 20 }, style]}>
      {baris.map((isi, b) => (
        <View key={b} style={{ flexDirection: 'row', gap: 10 }}>
          {isi.map((x) => <KotakAngka key={x.label} {...x} fokusKe={fokusKe} />)}
          {Array.from({ length: kolom - isi.length }).map((_, i) => <View key={`kosong${i}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

// Kartu angka admin: ikon 40 px dalam lingkaran putih, angka besar, label satu baris, panah kecil di pojok
// (setiap kartu membuka layar rincian). Tanpa keterangan tambahan di kartu.
function KotakAngkaAdmin({ icon, tone, angka, label, onPress, fokusKe }) {
  const n = NADA[tone] || NADA.yellow;
  const tampil = useAngkaNaik(typeof angka === 'number' ? angka : '-', { ulang: fokusKe });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${angka ?? 'memuat'}, buka rincian`}
      style={({ pressed }) => [{
        flex: 1, minHeight: 124, borderRadius: 20, paddingTop: 12, paddingBottom: 10, paddingHorizontal: 6,
        backgroundColor: n.bg, alignItems: 'center', justifyContent: 'center',
      }, pressed && { opacity: 0.85 }]}>
      <View style={{ position: 'absolute', top: 8, right: 8 }}><Icon name="chevron-right" size={14} color={n.teks} /></View>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={n.fg} />
      </View>
      <Text style={{ fontFamily: F.judul, fontSize: 26, lineHeight: 31, color: C.text, marginTop: 4 }}>{tampil}</Text>
      <Text style={{ fontFamily: F.semibold, fontSize: 12, lineHeight: 15, color: C.text, textAlign: 'center' }} numberOfLines={1}
        adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Text>
    </Pressable>
  );
}

// Kartu lebar Faskes: jumlah faskes dan layanan aktif, membuka daftar faskes di Pantau
function KartuFaskesAdmin({ data, error, onPress, fokusKe }) {
  const faskes = useAngkaNaik(data ? data.faskes : '-', { ulang: fokusKe });
  const layanan = useAngkaNaik(data ? data.layanan : '-', { ulang: fokusKe });
  const n = NADA.green;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      accessibilityLabel={data ? `Faskes: ${data.faskes} faskes, ${data.layanan} layanan aktif, buka daftar faskes` : 'Faskes, buka daftar faskes'}
      style={({ pressed }) => [s.row, { gap: 14, padding: 16, borderRadius: 20, backgroundColor: n.bg }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="puskesmas" size={20} color={n.fg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.text }}>Faskes</Text>
        {error && !data ? <Text style={[s.small, { color: '#4A4556' }]}>Angka faskes belum bisa dimuat. Ketuk untuk membuka daftar.</Text> : (
          <View style={[s.row, { gap: 14, alignItems: 'baseline', flexWrap: 'wrap' }]}>
            <Text style={{ fontFamily: F.judul, fontSize: 24, lineHeight: 30, color: C.text }}>
              {faskes}<Text style={{ fontFamily: F.regular, fontSize: 12, color: '#4A4556' }}> faskes</Text>
            </Text>
            <Text style={{ fontFamily: F.judul, fontSize: 24, lineHeight: 30, color: C.text }}>
              {layanan}<Text style={{ fontFamily: F.regular, fontSize: 12, color: '#4A4556' }}> layanan aktif</Text>
            </Text>
          </View>
        )}
      </View>
      <Icon name="chevron-right" size={18} color={n.teks} />
    </Pressable>
  );
}

// Angka dari ringkasan; null selama belum dimuat
const angkaDari = (ringkasan, kunci) => (ringkasan ? Number(ringkasan.angka?.[kunci]) || 0 : null);

// Satu baris daftar hari ini: jam di kiri, isi di tengah, aksi di kanan
function BarisHariIni({ jam, judul, sub, chip, onPress, aksi }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${jam}, ${judul}, ${sub}`}
      style={({ pressed }) => [{ gap: 10, padding: 12, borderRadius: 20, backgroundColor: C.bg }, pressed && { opacity: 0.85 }]}>
      <View style={[s.row, { gap: 12 }]}>
        <View style={{ width: 58, height: 48, borderRadius: 16, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.judul, fontSize: 17, color: C.text }}>{jam}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.text }} numberOfLines={1}>{judul}</Text>
          <Text style={[s.small, { color: '#5C5768' }]} numberOfLines={1}>{sub}</Text>
          {chip ? <Chip label={chip.label} tone={chip.tone} style={{ marginTop: 4 }} /> : null}
        </View>
        {!aksi ? <Icon name="chevron-right" size={20} color={C.muted} /> : null}
      </View>
      {aksi}
    </Pressable>
  );
}

function KartuDaftar({ judul, kosong, error, children, aksi, onAksi }) {
  const ada = React.Children.count(children) > 0;
  return (
    <View style={{ marginBottom: 20 }}>
      <SectionHeader title={judul} action={aksi} onAction={onAksi} />
      <View style={[s.shadowCard, { backgroundColor: C.white, borderRadius: 24, padding: 8, gap: 8 }]}>
        {error ? <InfoBox tone="orange" icon="alert" text={error} style={{ marginBottom: 0 }} />
          : ada ? children : (
            <View style={[s.row, { gap: 10, padding: 10 }]}>
              <IconBox name="check" tone="green" size={36} iconSize={18} radius={12} />
              <Text style={[s.muted, { flex: 1 }]}>{kosong}</Text>
            </View>
          )}
      </View>
    </View>
  );
}

// ---------- Dokter ----------
export function DashboardDokterScreen({ navigation }) {
  const isiTab = useIsiTab();
  const { auth } = useAuth();
  const { ringkasan } = useRingkasan();
  const saya = auth.user.id;
  const fn = useCallback(async () => {
    const [home, profil] = await Promise.all([
      Api.getHomeVisits(auth.token),
      Api.getDoctor(saya).catch(() => null), // gagal: kartu status memakai angka ringkasan saja
    ]);
    return { home, profil };
  }, [auth.token, saya]);
  const { data, error, segar, segarkan, fokusKe } = useDashboard(fn);
  const a = (k) => angkaDari(ringkasan, k);
  const status = !data && !ringkasan
    ? { nada: 'nanti', judul: 'Memuat jam konsultasi...', teks: '' }
    : statusKonsulDokter(data?.profil || { terima_konsultasi: auth.user.terima_konsultasi },
      { tersediaSekarang: ringkasan ? Boolean(ringkasan.angka?.tersedia_sekarang) : undefined });
  const warnaStatus = { aktif: C.greenLight, nanti: C.blueLight, mati: C.primaryLight }[status.nada];
  const kunjungan = kunjunganHariIni(data?.home, saya);

  const menu = [
    { label: 'Konsultasi', ilustrasi: 'konsultasi', tone: 'blue', rotasi: 5, varian: 1, baris: 2, badge: a('konsultasi_belum_dibaca'), onPress: () => navigation.navigate('KonsulDokter') },
    { label: 'Dokter ke rumah', ilustrasi: 'dokter', tone: 'green', rotasi: -3, varian: 2, baris: 2, badge: a('home_service_menunggu'), onPress: () => navigation.navigate('HomeDokter') },
    { label: 'Jam praktik', ilustrasi: 'jam', tone: 'orange', rotasi: -6, varian: 0, baris: 2, onPress: () => navigation.navigate('JamPraktik') },
    { label: 'Profil dokter', ilustrasi: 'profil', tone: 'yellow', rotasi: 7, varian: 3, baris: 2, onPress: () => navigation.navigate('ProfilDokter') },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={isiTab} refreshControl={<RefreshControl refreshing={segar} onRefresh={segarkan} />}>
        <Sapaan nama={auth.user.name} judul="Siap menyapa pasien?" />

        <KartuSambut warna={warnaStatus} pose="stetoskop" fokusKe={fokusKe} onPress={() => navigation.navigate('JamPraktik')}
          label={`${status.judul}. Buka jam praktik`}>
          <View style={[s.row, { gap: 6, marginBottom: 6 }]}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: status.nada === 'aktif' ? C.green : status.nada === 'nanti' ? C.blue : C.orange }} />
            <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.text }}>Jam konsultasi</Text>
          </View>
          <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 25, color: C.text }}>{status.judul}</Text>
          {status.teks ? <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 17, color: '#4A4556', marginTop: 4 }}>{status.teks}</Text> : null}
        </KartuSambut>

        <GridAngka fokusKe={fokusKe} item={[
          { icon: 'mail', tone: 'orange', angka: a('konsultasi_belum_dibalas'), label: 'Belum dibalas', sub: 'konsultasi', onPress: () => navigation.navigate('KonsulDokter') },
          { icon: 'bell', tone: 'yellow', angka: a('konsultasi_belum_dibaca'), label: 'Belum dibaca', sub: 'pesan konsultasi', onPress: () => navigation.navigate('KonsulDokter') },
          { icon: 'home', tone: 'green', angka: a('home_service_menunggu'), label: 'Pesanan menunggu', sub: 'dokter ke rumah', onPress: () => navigation.navigate('HomeDokter') },
          { icon: 'calendar', tone: 'blue', angka: a('kunjungan_hari_ini'), label: 'Kunjungan', sub: 'hari ini', onPress: () => navigation.navigate('HomeDokter') },
        ]} />

        <KartuDaftar judul="Kunjungan hari ini" kosong="Belum ada kunjungan ke rumah hari ini." error={error && !data ? error : ''}
          aksi="Lihat semua" onAksi={() => navigation.navigate('HomeDokter')}>
          {kunjungan.map((h) => (
            <BarisHariIni key={h.id} jam={h.jam} judul={h.child_name || 'Pasien'} sub={[h.area, h.complaint].filter(Boolean).join(' · ')}
              chip={infoStatus(STATUS_HOME, h.status)} onPress={() => navigation.navigate('HomeServiceDetail', { id: h.id })} />
          ))}
        </KartuDaftar>

        <SectionHeader title="Menu cepat" />
        <MenuGrid item={menu} />
      </ScrollView>
    </Screen>
  );
}

// ---------- Petugas faskes ----------
export function DashboardPetugasScreen({ navigation }) {
  const isiTab = useIsiTab();
  const { auth } = useAuth();
  const { ringkasan } = useRingkasan();
  const fasilitasId = auth.user.facility_id;
  const [membuka, setMembuka] = useState('');
  const [aksiError, setAksiError] = useState('');
  const fn = useCallback(async () => {
    const [jadwal, fasilitas] = await Promise.all([
      Api.getAppointments(auth.token),
      fasilitasId ? Api.getFacility(fasilitasId).catch(() => null) : null,
    ]);
    return { jadwal, fasilitas };
  }, [auth.token, fasilitasId]);
  const { data, error, segar, segarkan, fokusKe } = useDashboard(fn);
  const a = (k) => angkaDari(ringkasan, k);
  const hariIni = jadwalHariIni(data?.jadwal);

  // Sama dengan tombol Catat pengukuran di detail jadwal: ambil data dasar anak, lalu buka form dengan jadwalnya
  async function catat(j) {
    setAksiError('');
    setMembuka(j.id);
    try {
      const dasar = await Api.getChild(auth.token, j.child);
      navigation.navigate('TambahPengukuran', { child: { ...dasar, id: j.child, name: dasar?.name || j.child_name }, jadwal: j });
    } catch (e) {
      setAksiError(pesanUntukPengguna(e));
    } finally {
      setMembuka('');
    }
  }

  const menu = [
    { label: 'Pengajuan anak', ilustrasi: 'pengajuan', tone: 'orange', rotasi: -6, varian: 0, baris: 2, badge: a('pengajuan_menunggu'), onPress: () => navigation.navigate('AnakPetugas') },
    { label: 'Jadwal', ilustrasi: 'jadwal', tone: 'blue', rotasi: 5, varian: 1, baris: 2, onPress: () => navigation.navigate('JadwalPetugas') },
    { label: 'Jam layanan', ilustrasi: 'jam', tone: 'green', rotasi: -3, varian: 2, baris: 2, onPress: () => navigation.navigate('LayananPetugas') },
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={isiTab} refreshControl={<RefreshControl refreshing={segar} onRefresh={segarkan} />}>
        <Sapaan nama={auth.user.name} judul="Siap melayani hari ini?" />

        <KartuSambut warna={C.greenLight} pose="papan" fokusKe={fokusKe}>
          <Text style={{ fontFamily: F.semibold, fontSize: 12, color: '#1B6B45' }}>Faskes tempat bertugas</Text>
          <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 25, color: C.text, marginTop: 2 }} numberOfLines={3}>
            {data?.fasilitas?.name || (fasilitasId ? 'Memuat nama faskes...' : 'Belum terhubung ke faskes')}
          </Text>
          <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 17, color: '#4A4556', marginTop: 4 }}>
            {a('jadwal_hari_ini') === null ? 'Memuat jadwal hari ini...' : a('jadwal_hari_ini') ? `${a('jadwal_hari_ini')} jadwal pemeriksaan hari ini` : 'Tidak ada jadwal pemeriksaan hari ini'}
          </Text>
        </KartuSambut>

        <GridAngka fokusKe={fokusKe} item={[
          { icon: 'baby', tone: 'orange', angka: a('pengajuan_menunggu'), label: 'Pengajuan', sub: 'menunggu persetujuan', onPress: () => navigation.navigate('AnakPetugas') },
          { icon: 'calendar', tone: 'blue', angka: a('jadwal_hari_ini'), label: 'Jadwal', sub: 'hari ini', onPress: () => navigation.navigate('JadwalPetugas') },
          { icon: 'clock', tone: 'yellow', angka: a('jadwal_mendatang_belum_dikonfirmasi_orang_tua'), label: 'Belum dikonfirmasi', sub: 'oleh orang tua', onPress: () => navigation.navigate('JadwalPetugas') },
          { icon: 'ruler', tone: 'green', angka: a('jadwal_hari_ini_belum_diukur'), label: 'Belum dicatat', sub: 'jadwal hari ini', onPress: () => navigation.navigate('JadwalPetugas') },
        ]} />

        {aksiError ? <InfoBox tone="orange" icon="alert" text={aksiError} /> : null}
        <KartuDaftar judul="Jadwal hari ini" kosong="Tidak ada jadwal pemeriksaan hari ini." error={error && !data ? error : ''}
          aksi="Lihat semua" onAksi={() => navigation.navigate('JadwalPetugas')}>
          {hariIni.map((j) => (
            <BarisHariIni key={j.id} jam={j.jam} judul={j.child_name || 'Anak'} sub={`${j.service_name || 'Pemeriksaan'}${j.jenis === 'wajib' ? ' · wajib' : ''}`}
              chip={infoStatus(STATUS_JADWAL, j.status)} onPress={() => navigation.navigate('JadwalDetail', { id: j.id })}
              aksi={j.bisaUkur ? <Button title="Catat pengukuran" onPress={() => catat(j)} loading={membuka === j.id} style={{ height: 44 }} /> : null} />
          ))}
        </KartuDaftar>

        <SectionHeader title="Menu cepat" />
        <MenuGrid item={menu} />
      </ScrollView>
    </Screen>
  );
}

// ---------- Admin ----------
function AngkaBesar({ angka, fokusKe }) {
  const tampil = useAngkaNaik(typeof angka === 'number' ? angka : '-', { ulang: fokusKe });
  return <Text style={{ fontFamily: F.judul, fontSize: 44, lineHeight: 50, color: C.text }}>{tampil}</Text>;
}

export function DashboardAdminScreen({ navigation }) {
  const isiTab = useIsiTab();
  const { auth } = useAuth();
  const { ringkasan } = useRingkasan();
  // Kartu Faskes: jumlah faskes dan layanan aktif dari GET /admin/faskes (semua halaman, maks. 10 halaman x 100)
  const fn = useCallback(async () => {
    const halaman = [];
    let page = 1;
    do {
      halaman.push(await Api.getAdminFaskes(auth.token, page));
      page += 1;
    } while (page <= (Number(halaman[halaman.length - 1]?.totalPages) || 1) && page <= 10);
    return ringkasFaskes(halaman);
  }, [auth.token]);
  const { data: faskes, error: errorFaskes, segar, segarkan, fokusKe } = useDashboard(fn);
  const menunggu = angkaDari(ringkasan, 'akun_menunggu_verifikasi');
  const grup = grupAngkaAdmin(ringkasan?.angka).map((g) => ({ ...g, kartu: g.kartu.map((k) => ({ ...k, angka: ringkasan ? k.angka : null })) }));
  const jarakBawah = useJarakBawahTab();
  const rincian = (k) => navigation.navigate('RincianAdmin', { kunci: k.kunci, icon: k.icon, tone: k.tone });

  return (
    <Screen>
      {/* Jarak bawah setinggi tab bar + safe area, ditambah sedikit supaya teks terakhir tidak mepet tab bar */}
      <ScrollView contentContainerStyle={[isiTab, { paddingBottom: jarakBawah + 8 }]} refreshControl={<RefreshControl refreshing={segar} onRefresh={segarkan} />}>
        <Sapaan nama={auth.user.name} judul="Ada akun yang perlu diperiksa?" />

        <KartuSambut warna="#FFF3C4" pose="kaca" fokusKe={fokusKe}>
          <View style={[s.row, { gap: 8 }]}>
            <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.infoText }}>Akun menunggu verifikasi</Text>
            <Badge angka={menunggu} />
          </View>
          <AngkaBesar angka={menunggu} fokusKe={fokusKe} />
          <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 17, color: '#4A4556', marginBottom: 10 }}>
            {menunggu ? 'Dokter dan petugas faskes yang menunggu persetujuanmu.' : menunggu === 0 ? 'Semua akun sudah diperiksa.' : 'Memuat...'}
          </Text>
          <Button title="Periksa" onPress={() => navigation.navigate('Verifikasi')} style={{ height: 44, alignSelf: 'flex-start', paddingHorizontal: 28 }} />
        </KartuSambut>

        {grup.map((g) => (
          <View key={g.grup} style={{ marginTop: 8, marginBottom: 16 }}>
            <Text style={{ fontFamily: F.judulSemi, fontSize: 15, color: C.text, marginBottom: 10 }}>{g.judul}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {g.kartu.map((k) => <KotakAngkaAdmin key={k.kunci} {...k} fokusKe={fokusKe} onPress={() => rincian(k)} />)}
            </View>
          </View>
        ))}

        <View style={{ marginTop: 8, marginBottom: 24 }}>
          <KartuFaskesAdmin data={faskes} error={errorFaskes} fokusKe={fokusKe}
            onPress={() => navigation.navigate('Pantau', { jenis: 'faskes', ke: Date.now() })} />
        </View>

        <Text style={{ fontFamily: F.regular, fontSize: 11, lineHeight: 15, color: C.muted, textAlign: 'center' }}>
          Hanya angka. Admin tidak melihat data kesehatan anak atau isi konsultasi.
        </Text>
      </ScrollView>
    </Screen>
  );
}
