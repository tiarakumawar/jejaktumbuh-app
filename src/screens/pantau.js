// Pemantauan admin (kontrak 1.6.0): hanya baca, tanpa data kesehatan (UU 27/2022).
// - Tab Pantau: chip Konsultasi, Kunjungan, Jadwal, Pengukuran, Faskes. Tiap chip memuat /admin/pantau/* atau
//   /admin/faskes berhalaman, dengan saringan status dan rentang tanggal, tarik untuk memuat ulang, dan
//   halaman berikutnya dimuat saat digulir ke bawah.
// - Rincian faskes: layanan aktif dan jam per hari, petugas, anak terhubung, jadwal bulan ini. Tanpa tombol ubah.
// - Rincian kartu angka dashboard admin.
// Kartu hanya menampilkan field yang dikirim server; nama anak sudah disamarkan server.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { useRingkasan } from '../context/RingkasanContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksTanggalServer, teksWaktuServer, ymdLokal } from '../utils/waktu';
import {
  adaHalamanLagi, CATATAN_PRIVASI, gabungHalaman, gridDua, JENIS_PANTAU, kartuFaskes, kartuPantau, kotakFaskes, labelJenisFaskes,
  pathPantau, saringanJenis, teksJamLayanan,
} from '../utils/pantau';
import { rincianAngkaAdmin } from '../utils/admin';
import { Icon } from '../components/icons';
import { KolomWaktu } from '../components/pemilihWaktu';
import { KartuRingkasan, useMuatFokus } from '../components/formulir';
import {
  AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, IconBox, InfoBox, Loading, NADA, Screen, s, useIsiTab,
} from '../components/ui';

// Catatan privasi kecil di atas tiap daftar
function CatatanPrivasi({ style }) {
  return (
    <View style={[s.row, { gap: 6, alignItems: 'flex-start', marginBottom: 12 }, style]}>
      <View style={{ marginTop: 1 }}><Icon name="lock" size={13} color={C.muted} /></View>
      <Text style={[s.small, { flex: 1, lineHeight: 16 }]}>{CATATAN_PRIVASI}</Text>
    </View>
  );
}

// Baris chip yang bisa digeser ke samping
function BarisChip({ pilihan, value, onChange, label }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }} accessibilityLabel={label}>
      {pilihan.map(([k, l]) => <Chip key={k || 'semua'} label={l} active={value === k} onPress={() => onChange(k)} />)}
    </ScrollView>
  );
}

// Strip pembayaran selebar isi kartu, dipisah garis tipis: ikon dompet, status di kiri, metode dan waktu di kanan
// (turun ke baris kedua kalau tidak muat). Warna latar mengikuti status.
const WARNA_STRIP = {
  lunas: { bg: C.greenLight, teks: '#1B6B45' }, // kontras di atas 4.5:1 untuk teks 12 px
  belum: { bg: C.primaryLight, teks: C.infoText },
  kosong: { bg: '#EFEDF2', teks: '#4A4556' },
};
function StripBayar({ strip }) {
  const w = WARNA_STRIP[strip.nada] || WARNA_STRIP.kosong;
  const kanan = [strip.metode, strip.waktu ? teksWaktuServer(strip.waktu) : ''].filter(Boolean).join(' · ');
  return (
    <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: C.border }}>
      <View accessible accessibilityLabel={`Pembayaran: ${strip.teks}${kanan ? `, ${kanan}` : ''}`}
        style={[s.row, { flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 12, rowGap: 2, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: w.bg }]}>
        <View style={[s.row, { gap: 6 }]}>
          <Icon name="wallet" size={14} color={w.teks} />
          <Text style={{ fontFamily: F.semibold, fontSize: 12, color: w.teks }}>{strip.teks}</Text>
        </View>
        {kanan ? <Text style={{ fontFamily: F.regular, fontSize: 12, color: w.teks }}>{kanan}</Text> : null}
      </View>
    </View>
  );
}

// Kartu satu data pantau: judul, lalu waktu dan badge status di atas, rincian, strip pembayaran di paling bawah
function KartuPantau({ jenis, item }) {
  const k = kartuPantau(jenis, item);
  if (!k) return null;
  const waktu = k.waktuJenis === 'tanggal' ? teksTanggalServer(k.waktu) : teksWaktuServer(k.waktu);
  return (
    <Card style={{ padding: 14 }}>
      <Text style={s.h3} numberOfLines={2}>{k.judul}</Text>
      <View style={[s.row, { gap: 8, marginTop: 6, justifyContent: 'space-between', flexWrap: 'wrap' }]}>
        <View style={[s.row, { gap: 6, flexShrink: 1 }]}>
          <Icon name={k.waktuJenis === 'tanggal' ? 'calendar' : 'clock'} size={14} color={C.text} />
          <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.text, flexShrink: 1 }}>{`${k.labelWaktu}: ${waktu}`}</Text>
        </View>
        <Chip label={k.status.label} tone={k.status.tone} />
      </View>
      <View style={{ gap: 4, marginTop: 8 }}>
        {k.baris.map((b) => (
          <View key={b.teks} style={[s.row, { gap: 6 }]}>
            <Icon name={b.icon} size={14} color={C.muted} />
            <Text style={[s.muted, { flex: 1 }]} numberOfLines={1}>{b.teks}</Text>
          </View>
        ))}
      </View>
      {k.strip ? <StripBayar strip={k.strip} /> : null}
    </Card>
  );
}

function KotakKecil({ label, angka, tone = 'blue' }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center', backgroundColor: (NADA[tone] || NADA.blue).bg }}>
      <Text style={{ fontFamily: F.judul, fontSize: 17, color: C.text }}>{angka}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 10, lineHeight: 13, color: '#4A4556', textAlign: 'center' }} numberOfLines={2}>{label}</Text>
    </View>
  );
}

// Kotak informasi faskes: semua seukuran (lebar sama dalam grid dua kolom, tinggi tetap, sudut dan padding sama),
// isi rata tengah: ikon, nilai tebal, label.
const TINGGI_KOTAK_FASKES = 88;
const WARNA_KOTAK = ['blue', 'green', 'yellow', 'orange'];
function KotakFaskes({ icon, nilai, label, tone }) {
  const n = NADA[tone] || NADA.blue;
  return (
    <View accessible accessibilityLabel={`${label}: ${nilai}`}
      style={{ flex: 1, height: TINGGI_KOTAK_FASKES, borderRadius: 16, padding: 8, backgroundColor: n.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={18} color={n.fg} />
      <Text style={{ fontFamily: F.judul, fontSize: 18, lineHeight: 23, color: C.text, marginTop: 2 }} numberOfLines={1}>{nilai}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 11, lineHeight: 14, color: '#4A4556', textAlign: 'center' }} numberOfLines={1}
        adjustsFontSizeToFit minimumFontScale={0.85}>{label}</Text>
    </View>
  );
}
function GridKotakFaskes({ kotak, style }) {
  return (
    <View style={[{ gap: 8 }, style]}>
      {gridDua(kotak).map((baris, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          {baris.map((x, j) => (x
            ? <KotakFaskes key={x.kunci} {...x} tone={WARNA_KOTAK[(i * 2 + j) % WARNA_KOTAK.length]} />
            : <View key="kosong" style={{ flex: 1 }} />))}
        </View>
      ))}
    </View>
  );
}

// Kartu daftar faskes: judul selalu dua baris dan jenis/kota satu baris, supaya semua kartu sama tinggi
function KartuFaskesPantau({ item, onPress }) {
  const k = kartuFaskes(item);
  return (
    <Card onPress={onPress} style={{ padding: 14 }}>
      <View style={[s.row, { gap: 12 }]}>
        <IconBox name="puskesmas" tone="green" size={44} iconSize={22} radius={14} />
        <View style={{ flex: 1 }}>
          <Text style={[s.h3, { height: 42, lineHeight: 21 }]} numberOfLines={2}>{k.judul}</Text>
          <Text style={[s.small, { height: 16 }]} numberOfLines={1}>{k.sub || ' '}</Text>
        </View>
        <Icon name="chevron-right" size={20} color={C.muted} />
      </View>
      <GridKotakFaskes kotak={k.kotak} style={{ marginTop: 12 }} />
    </Card>
  );
}

const TEKS_KOSONG = {
  konsultasi: 'Belum ada konsultasi yang cocok dengan saringan ini.',
  kunjungan: 'Belum ada pesanan dokter ke rumah yang cocok dengan saringan ini.',
  jadwal: 'Belum ada jadwal yang cocok dengan saringan ini.',
  pengukuran: 'Belum ada pengukuran yang cocok dengan saringan ini.',
  faskes: 'Belum ada faskes terdaftar.',
};

// ---------- Tab Pantau ----------
export function PantauScreen({ navigation, route }) {
  const isiTab = useIsiTab();
  const { auth } = useAuth();
  const { ringkasan } = useRingkasan();
  const [jenis, setJenis] = useState(route.params?.jenis || 'konsultasi');
  const [status, setStatus] = useState('');
  const [dari, setDari] = useState(null); // Date lokal
  const [sampai, setSampai] = useState(null);
  const [items, setItems] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState('');
  const [segar, setSegar] = useState(false);
  const [memuatLagi, setMemuatLagi] = useState(false);
  const urutan = useRef(0);

  // Dibuka dari rincian dashboard: pilih chip yang sesuai
  const jenisParam = route.params?.jenis;
  const keParam = route.params?.ke;
  useEffect(() => {
    if (jenisParam) { setJenis(jenisParam); setStatus(''); }
  }, [jenisParam, keParam]);

  const ymdDari = dari ? ymdLokal(dari) : '';
  const ymdSampai = sampai ? ymdLokal(sampai) : '';
  const { galat } = pathPantau(jenis, { status, dari: ymdDari, sampai: ymdSampai });

  const muat = useCallback(async (page = 1) => {
    const { path, galat: g } = pathPantau(jenis, { status, dari: ymdDari, sampai: ymdSampai }, page);
    const ke = ++urutan.current;
    if (g) { setItems([]); setMeta(null); return; }
    try {
      const r = await Api.getPantau(auth.token, path);
      if (ke !== urutan.current) return; // saringan sudah berubah
      setItems((lama) => gabungHalaman(lama, r?.items, page));
      setMeta(r);
      setError('');
    } catch (e) {
      if (ke === urutan.current) setError(pesanUntukPengguna(e));
    }
  }, [auth.token, jenis, status, ymdDari, ymdSampai]);

  // Ganti chip atau saringan: mulai lagi dari halaman 1
  useEffect(() => {
    setItems(null);
    setMeta(null);
    setError('');
    muat(1);
  }, [muat]);

  async function segarkan() {
    setSegar(true);
    await muat(1);
    setSegar(false);
  }
  async function muatBerikutnya() {
    if (memuatLagi || !adaHalamanLagi(meta)) return;
    setMemuatLagi(true);
    await muat(Number(meta.page) + 1);
    setMemuatLagi(false);
  }
  function gantiJenis(k) {
    if (k === jenis) return;
    setJenis(k);
    setStatus('');
  }

  const aturan = saringanJenis(jenis);
  const angka = ringkasan?.angka || {};
  const header = (
    <View>
      <Text style={[s.h1, { marginBottom: 2 }]}>Pantau</Text>
      <Text style={[s.muted, { marginBottom: 12 }]}>Aktivitas di JejakTumbuh, hanya untuk dilihat.</Text>
      {/* Lima chip jenis selalu terlihat (membungkus ke baris kedua di layar sempit) */}
      <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]} accessibilityLabel="Jenis data">
        {JENIS_PANTAU.map(([k, l]) => <Chip key={k} label={l} active={jenis === k} onPress={() => gantiJenis(k)} />)}
      </View>
      <CatatanPrivasi style={{ marginTop: 12 }} />

      {jenis === 'pengukuran' && ringkasan ? (
        <View style={[s.row, { gap: 8, marginBottom: 12 }]}>
          <KotakKecil label="Anak terdaftar" angka={Number(angka.anak) || 0} tone="yellow" />
          <KotakKecil label="Pengukuran tercatat" angka={Number(angka.pengukuran) || 0} tone="orange" />
        </View>
      ) : null}

      {aturan ? (
        <View style={{ marginBottom: 4 }}>
          <Text style={[s.label, { marginBottom: 6 }]}>{aturan.judul}</Text>
          <BarisChip pilihan={aturan.pilihan} value={status} onChange={setStatus} label={`Saring ${aturan.judul.toLowerCase()}`} />
          <View style={[s.row, { gap: 10, marginTop: 12 }]}>
            <KolomWaktu label="Dari tanggal" value={dari} onChange={setDari} maximumDate={sampai || new Date()}
              placeholder="Semua" style={{ flex: 1, marginBottom: 0 }} />
            <KolomWaktu label="Sampai tanggal" value={sampai} onChange={setSampai} minimumDate={dari || undefined}
              placeholder="Semua" style={{ flex: 1, marginBottom: 0 }} />
          </View>
          {galat ? <Text style={s.error}>{galat}</Text> : null}
          {dari || sampai ? (
            <Pressable onPress={() => { setDari(null); setSampai(null); }} accessibilityRole="button" hitSlop={8}
              style={{ alignSelf: 'flex-start', marginTop: 8 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.primaryDark }}>Hapus saringan tanggal</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {meta ? (
        <Text style={[s.small, { marginTop: 12, marginBottom: 8 }]}>
          {`${Number(meta.totalItems) || 0} data${jenis === 'faskes' && meta.bulan ? ` · jadwal dihitung untuk bulan ${meta.bulan}` : ''}`}
        </Text>
      ) : <View style={{ height: 12 }} />}
    </View>
  );

  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={items || []}
        keyExtractor={(x) => x.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={segar} onRefresh={segarkan} />}
        onEndReachedThreshold={0.4}
        onEndReached={muatBerikutnya}
        ListEmptyComponent={error && !items?.length ? <ErrorBox message={error} onRetry={() => muat(1)} />
          : !items ? <Loading />
            : <Empty pose="kaca" text={galat ? 'Perbaiki saringan tanggal dulu.' : TEKS_KOSONG[jenis]} />}
        ListFooterComponent={items?.length ? (
          <View style={{ paddingVertical: 12, alignItems: 'center' }}>
            {memuatLagi ? <ActivityIndicator color={C.primaryDark} />
              : error ? <InfoBox tone="orange" icon="alert" text={error} />
                : !adaHalamanLagi(meta) ? <Text style={s.small}>Semua data sudah ditampilkan.</Text> : null}
          </View>
        ) : null}
        renderItem={({ item }) => (jenis === 'faskes'
          ? <KartuFaskesPantau item={item} onPress={() => navigation.navigate('PantauFaskes', { id: item.id, nama: item.nama })} />
          : <KartuPantau jenis={jenis} item={item} />)}
      />
    </Screen>
  );
}

// ---------- Rincian faskes (hanya lihat) ----------
const STATUS_AKUN = {
  aktif: { label: 'Aktif', tone: 'green' },
  menunggu_verifikasi: { label: 'Menunggu verifikasi', tone: 'yellow' },
  ditolak: { label: 'Ditolak', tone: 'red' },
};

export function PantauFaskesScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { id, nama } = route.params;
  const fn = useCallback(() => Api.getAdminFaskesDetail(auth.token, id), [auth.token, id]);
  const { data: f, error, refreshing, reload } = useMuatFokus(fn);
  const back = <AppBar title="Rincian Faskes" onBack={() => navigation.goBack()} />;
  if (error && !f) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!f) return <Screen><View style={s.content}>{back}<Text style={s.h2}>{nama}</Text></View><Loading /></Screen>;
  const layanan = Array.isArray(f.layanan_aktif) ? f.layanan_aktif : [];
  const petugas = Array.isArray(f.petugas) ? f.petugas : [];

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}>
        {back}
        <CatatanPrivasi />
        <Text style={s.h2}>{f.nama}</Text>
        <Text style={[s.muted, { marginTop: 2, marginBottom: 14 }]}>{[labelJenisFaskes(f.jenis), f.kota].filter(Boolean).join(' · ')}</Text>
        <GridKotakFaskes kotak={kotakFaskes(f, { rinci: true })} />
        {f.jadwal_bulan_ini?.bulan ? <Text style={[s.small, { marginTop: 6 }]}>{`Jadwal dihitung untuk bulan ${f.jadwal_bulan_ini.bulan}.`}</Text> : null}

        {/* Rincian panjang di bawah grid sebagai daftar biasa, supaya kotak tetap seragam */}
        <Text style={[s.label, { marginTop: 20, marginBottom: 8 }]}>Layanan dan jam per hari</Text>
        {layanan.length ? (
          <View style={{ backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14 }}>
            {layanan.map((l, i) => (
              <View key={l.id || l.nama} style={[{ paddingVertical: 12 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.border }]}>
                <View style={[s.row, { gap: 8, alignItems: 'flex-start' }]}>
                  <Text style={[s.body, { flex: 1, fontFamily: F.semibold }]}>{l.nama}</Text>
                  {l.layanan_rutin ? <Chip label="Layanan rutin" tone="green" /> : null}
                </View>
                {(l.jam_per_hari || []).map((j) => (
                  <Text key={`${j.hari}-${j.jam_mulai}`} style={[s.muted, { marginTop: 4 }]}>{teksJamLayanan(j)}</Text>
                ))}
              </View>
            ))}
          </View>
        ) : <Text style={s.muted}>Belum ada layanan dengan jam layanan di faskes ini.</Text>}
        {Number(f.jumlah_layanan_tanpa_jam) > 0 ? (
          <Text style={[s.small, { marginTop: 6 }]}>
            {`${f.jumlah_layanan_tanpa_jam} layanan lain belum punya jam layanan, jadi belum bisa dipesan.`}
          </Text>
        ) : null}

        <Text style={[s.label, { marginTop: 20, marginBottom: 8 }]}>Petugas</Text>
        {petugas.length ? (
          <View style={{ backgroundColor: C.white, borderRadius: 16, paddingHorizontal: 14 }}>
            {petugas.map((p, i) => {
              const st = STATUS_AKUN[p.status_akun] || { label: p.status_akun || '-', tone: 'primary' };
              return (
                <View key={p.id} style={[s.row, { gap: 10, paddingVertical: 10 }, i > 0 && { borderTopWidth: 1, borderTopColor: C.border }]}>
                  <Icon name="user" size={16} color={C.muted} />
                  <Text style={[s.body, { flex: 1 }]} numberOfLines={1}>{p.nama}</Text>
                  <Chip label={st.label} tone={st.tone} />
                </View>
              );
            })}
          </View>
        ) : <Text style={s.muted}>Belum ada petugas yang terdaftar di faskes ini.</Text>}

        <Text style={[s.small, { textAlign: 'center', marginTop: 8 }]}>
          Hanya lihat. Layanan dan jam layanan diatur oleh petugas faskes.
        </Text>
      </ScrollView>
    </Screen>
  );
}

// ---------- Rincian kartu angka dashboard admin ----------
export function RincianAdminScreen({ navigation, route }) {
  const { kunci, icon = 'chart', tone = 'blue' } = route.params;
  const { ringkasan, muat } = useRingkasan();
  const [segar, setSegar] = useState(false);
  useFocusEffect(useCallback(() => { muat(); }, [muat]));
  const r = rincianAngkaAdmin(kunci, ringkasan?.angka);
  const back = <AppBar title={r?.judul || 'Rincian'} onBack={() => navigation.goBack()} />;
  if (!r) return <Screen><View style={s.content}>{back}<Empty pose="kaca" text="Rincian tidak tersedia." /></View></Screen>;
  if (!ringkasan) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const n = NADA[tone] || NADA.blue;

  function buka() {
    if (r.tujuan.layar === 'Verifikasi') navigation.navigate('Tabs', { screen: 'Verifikasi' });
    else navigation.navigate('Tabs', { screen: 'Pantau', params: { jenis: r.tujuan.jenis, ke: Date.now() } });
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={segar} onRefresh={async () => { setSegar(true); await muat(); setSegar(false); }} />}>
        {back}
        <View style={[s.row, { gap: 14, padding: 18, borderRadius: 24, backgroundColor: n.bg, marginBottom: 16 }]}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={26} color={n.fg} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.judul, fontSize: 34, lineHeight: 40, color: C.text }}>{r.angka}</Text>
            <Text style={[s.muted, { color: '#4A4556' }]}>{r.label}</Text>
          </View>
        </View>
        <KartuRingkasan judul="Rincian" baris={r.baris.map(([l, v]) => [l, String(v)])} />
        {r.tujuan ? <Button title={r.tujuan.teks} onPress={buka} />
          : <Text style={[s.small, { textAlign: 'center' }]}>Daftar akun orang tua tidak ditampilkan untuk admin.</Text>}
        <Text style={[s.small, { textAlign: 'center', marginTop: 12 }]}>Hanya angka. {CATATAN_PRIVASI}</Text>
      </ScrollView>
    </Screen>
  );
}
