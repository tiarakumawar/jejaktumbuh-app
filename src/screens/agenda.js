// Tab Agenda (orang tua): jadwal pemeriksaan, home service, dan konsultasi.
// Layar detail jadwal juga dipakai petugas (konfirmasi, tolak atau batalkan dengan alasan, pindah, catat pengukuran, selesai).
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, RefreshControl, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { PESAN, pesanUntukPengguna } from '../utils/pesanError';
import { dariServer, formatTanggal, formatTanggalJam, teksWaktuServer } from '../utils/waktu';
import { teksBiaya } from '../utils/fasilitas';
import {
  aksiPetugasJadwal, bisaBatalJadwal, infoStatus, STATUS_JADWAL,
} from '../utils/status';
import { Icon } from '../components/icons';
import {
  AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, Field, IconBox, InfoBox, Loading, Screen, TombolIkon, TombolLabel, s,
  useIsiTab,
} from '../components/ui';
import {
  aksiOrangTuaJadwal, BAGIAN_AGENDA, catatanJadwalWajib, panduanTersedia, pindahCatatan, slotTidakTersedia, statusUkurSendiri, usiaUntukPanduan, validasiJadwal,
} from '../utils/jadwal';
import { LembarPindah } from '../components/pindahJadwal';
import { PilihSlot } from '../components/pilihDokter';
import { bulanSejak } from './anak';
import { RingkasanWaktu } from '../components/pemilihWaktu';
import { KolomFasilitas } from '../components/pilihFasilitas';
import {
  BarisInfo, FormShell, KartuCatatLuarJadwal, PesanForm, PilihAnak, PilihBagian, useMuatFokus,
} from '../components/formulir';
import { Perayaan } from '../components/gerak';
import { DaftarHomeService } from './homeService';
import { DaftarKonsultasi } from './konsultasi';

const BAGIAN = Object.entries(BAGIAN_AGENDA).map(([k, v]) => [k, v.judul]);

// ---------- Tab Agenda ----------
// Tiap bagian punya tombol berlabel sesuai isinya dan keterangan singkat apa yang bisa dilakukan.
// Bagian yang tampil HANYA dibaca dari params (bukan state lokal). Dulu bagian disimpan di state dan
// hanya disalin dari params saat nilainya berubah, sehingga menekan menu Beranda yang sama untuk kedua
// kalinya (setelah berpindah bagian secara manual) tidak sampai ke bagian tujuan.
export function AgendaScreen({ navigation, route }) {
  const bagian = BAGIAN_AGENDA[route.params?.bagian] ? route.params.bagian : 'jadwal';
  const dariBeranda = route.params?.dari === 'Beranda';
  // Tanda "dibuka dari Beranda" dihapus saat meninggalkan tab, supaya tombol kembali tidak muncul lagi
  // ketika Agenda dibuka dari tab bar.
  useEffect(() => navigation.addListener('blur', () => navigation.setParams({ dari: undefined })), [navigation]);
  const info = BAGIAN_AGENDA[bagian];
  const header = (
    <View>
      <View style={[s.row, { gap: 12, marginBottom: 16 }]}>
        {dariBeranda ? (
          <TombolIkon icon="chevron-left" label="Kembali ke Beranda" onPress={() => navigation.navigate('Beranda')} />
        ) : null}
        <Text style={s.h1}>Agenda</Text>
      </View>
      <PilihBagian pilihan={BAGIAN} value={bagian} onChange={(k) => navigation.setParams({ bagian: k })} />
      <Text style={[s.muted, { fontSize: 13, lineHeight: 19, marginBottom: 12 }]}>{info.keterangan}</Text>
      <TombolLabel title={info.tombol} onPress={() => navigation.navigate(info.layar)} style={{ alignSelf: 'flex-start', marginBottom: 16 }} />
    </View>
  );
  if (bagian === 'home') return <DaftarHomeService navigation={navigation} header={header} kosong={info.kosong} pose={info.pose} />;
  if (bagian === 'konsul') return <DaftarKonsultasi navigation={navigation} header={header} kosong={info.kosong} pose={info.pose} />;
  return <DaftarJadwal navigation={navigation} header={header} kosong={info.kosong} pose={info.pose} />;
}

// Kartu satu jadwal (dipakai orang tua dan petugas)
export function KartuJadwal({ item, onPress, tampilkanFasilitas = true }) {
  const st = infoStatus(STATUS_JADWAL, item.status);
  return (
    <Card onPress={onPress} style={{ padding: 14 }}>
      <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
        <IconBox name="calendar" tone="blue" size={46} iconSize={22} radius={14} />
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{item.service_name || 'Pemeriksaan'}</Text>
          <Text style={[s.small, { marginTop: 2 }]}>
            {item.child_name}{tampilkanFasilitas && item.facility_name ? ` · ${item.facility_name}` : ''}
          </Text>
          <Text style={[s.muted, { marginTop: 4 }]}>{teksWaktuServer(item.scheduled_at)}</Text>
        </View>
      </View>
      <Chip label={st.label} tone={st.tone} style={{ marginTop: 10 }} />
      {item.status === 'ditolak' && item.status_note ? (
        <Text style={[s.small, { marginTop: 6 }]}>Alasan: {item.status_note}</Text>
      ) : null}
    </Card>
  );
}

function DaftarJadwal({ navigation, header, kosong, pose }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getAppointments(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data || []}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty pose={pose || 'ukur'} text={kosong} />}
        renderItem={({ item }) => <KartuJadwal item={item} onPress={() => navigation.navigate('JadwalDetail', { id: item.id })} />}
      />
    </Screen>
  );
}

// ---------- Buat jadwal pemeriksaan ----------
// params (semua opsional): facility { id, name }, serviceId, child
export function BuatJadwalScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { anak, terpilih } = useAnak();
  const p = route.params || {};
  const anakAwal = p.child || terpilih;
  const [childId, setChildId] = useState(anakAwal?.id || null);
  const anakDipilih = (anak || []).find((a) => a.id === childId) || null;
  const [fasilitas, setFasilitas] = useState(p.facility
    || (anakAwal?.facility_id ? { id: anakAwal.facility_id, name: anakAwal.facility_name } : null));
  const [serviceId, setServiceId] = useState(p.serviceId || '');
  const [layanan, setLayanan] = useState({ data: null, error: '' });
  const [slot, setSlot] = useState(null); // `mulai` slot terpilih (UTC)
  const [muatSlotKe, setMuatSlotKe] = useState(0);
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  // Belum ada anak terpilih saat layar dibuka: pakai anak terpilih begitu daftarnya siap
  useEffect(() => { if (!childId && terpilih) setChildId(terpilih.id); }, [childId, terpilih]);

  const muatLayanan = useCallback(async () => {
    if (!fasilitas?.id) { setLayanan({ data: null, error: '' }); return; }
    setLayanan({ data: null, error: '' });
    try {
      setLayanan({ data: await Api.getFacilityServices(fasilitas.id), error: '' });
    } catch (e) {
      setLayanan({ data: null, error: pesanUntukPengguna(e) });
    }
  }, [fasilitas?.id]);
  useEffect(() => { muatLayanan(); }, [muatLayanan]);

  function gantiFasilitas(f) {
    setFasilitas(f);
    setServiceId('');
    setSlot(null);
    setErrors((e) => ({ ...e, fasilitas: undefined, layanan: undefined, slot: undefined }));
  }
  const pilihSlot = useCallback((x) => { setSlot(x); if (x) setErrors((e) => ({ ...e, slot: undefined })); }, []);
  const layananDipilih = (layanan.data || []).find((l) => l.id === serviceId);

  function validate() {
    const e = validasiJadwal({
      childId, fasilitasId: fasilitas?.id, serviceId, layanan: layanan.data, slot,
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const hasil = await Api.createAppointment(auth.token, {
        childId, facilityId: fasilitas.id, serviceId, scheduledAt: slot, notes: notes.trim(),
      });
      navigation.replace('JadwalDetail', { id: hasil.id, baru: true });
    } catch (e) {
      if (slotTidakTersedia(e)) {
        // Slot penuh, lewat, atau direbut pemesanan lain: muat ulang slot dan minta pilih jam lain
        setErrors((x) => ({ ...x, slot: PESAN.slotPenuh }));
        setSlot(null);
        setMuatSlotKe((n) => n + 1);
      } else if (e.fields) {
        setErrors({
          child: e.fields.child, fasilitas: e.fields.facility_id, layanan: e.fields.service, slot: e.fields.scheduled_at, notes: e.fields.notes,
        });
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const back = () => navigation.goBack();
  if (!anak) return <Screen><View style={s.content}><AppBar title="Buat Jadwal" onBack={back} /></View><Loading /></Screen>;

  return (
    <FormShell title="Buat Jadwal" onBack={back}>
      <PilihAnak anak={anak} value={childId} onChange={(id) => { setChildId(id); setErrors((e) => ({ ...e, child: undefined })); }}
        error={errors.child} onTambah={() => navigation.navigate('TambahAnak')} />
      {anak.length ? (
        <>
          <KolomFasilitas label="Fasilitas" value={fasilitas} onChange={gantiFasilitas} bolehKosong={false} error={errors.fasilitas}
            hint={anakDipilih?.facility_name && fasilitas?.id === anakDipilih.facility_id ? `Tempat ${anakDipilih.name} terdaftar` : undefined} />

          {fasilitas?.id ? (
            <View style={{ marginBottom: 16 }}>
              <Text style={s.label}>Layanan</Text>
              {layanan.error ? (
                <InfoBox tone="orange" icon="alert" text={layanan.error}>
                  <Pressable onPress={muatLayanan} hitSlop={8}><Text style={[s.link, { color: C.orange, marginTop: 6 }]}>Coba lagi</Text></Pressable>
                </InfoBox>
              ) : !layanan.data ? <Text style={s.muted}>Memuat layanan...</Text> : !layanan.data.length ? (
                <InfoBox tone="orange" icon="alert" style={{ marginBottom: 0 }}
                  text="Fasilitas ini belum punya layanan di JejakTumbuh, jadi jadwal belum bisa dibuat di sini. Pilih fasilitas lain atau hubungi fasilitasnya langsung." />
              ) : (
                <View style={{ gap: 8 }}>
                  {layanan.data.map((l) => (
                    <Chip besar key={l.id} label={`${l.name} · ${teksBiaya(l.fee)}`} active={serviceId === l.id} style={{ alignSelf: 'stretch' }}
                      onPress={() => { if (l.id !== serviceId) setSlot(null); setServiceId(l.id); setErrors((e) => ({ ...e, layanan: undefined })); }} />
                  ))}
                </View>
              )}
              {errors.layanan && !(layanan.data && !layanan.data.length) ? <Text style={s.error}>{errors.layanan}</Text> : null}
            </View>
          ) : null}

          {/* Tanggal dan jam dari slot tersedia layanan terpilih (WIB); dikirim sebagai UTC apa adanya */}
          {serviceId && layananDipilih ? (
            <PilihSlot muatSlot={() => Api.getServiceSlots(serviceId)} kunci={serviceId} value={slot} onChange={pilihSlot}
              error={errors.slot} muatKe={muatSlotKe}
              teksPenuh={`Slot ${layananDipilih.name} sedang penuh untuk dua minggu ke depan, atau jam layanannya belum diatur petugas. Pilih layanan atau fasilitas lain.`} />
          ) : errors.slot ? <Text style={[s.error, { marginBottom: 12 }]}>{errors.slot}</Text> : null}
          {slot ? <RingkasanWaktu teks={teksWaktuServer(slot)} /> : null}
          <Field label="Catatan (boleh kosong)" icon="edit" value={notes} onChangeText={setNotes} maxLength={500} multiline
            placeholder="Misalnya: imunisasi campak" error={errors.notes} />
          <InfoBox text="Jadwal akan dikonfirmasi petugas fasilitas. Kamu bisa melihat statusnya di tab Agenda." />
          <PesanForm teks={serverError} />
          <Button title="Kirim Jadwal" onPress={simpan} loading={loading}
            disabled={Boolean(fasilitas?.id && layanan.data && !layanan.data.length)} />
        </>
      ) : null}
    </FormShell>
  );
}

// ---------- Detail jadwal (orang tua dan petugas) ----------
// ---------- Cara pemeriksaan (jadwal wajib, orang tua) ----------
// Dua pilihan: di fasilitas (bawaan) atau ukur sendiri. Ukur sendiri hanya bisa dipilih pada hari pemeriksaan
// (tanggal WIB sama dengan tanggal jadwal), tampil nonaktif sebelumnya, dan disembunyikan setelah lewat.
function PilihanCara({ judul, keterangan, aktif, nonaktif, onPress }) {
  return (
    <Pressable onPress={onPress} disabled={nonaktif} accessibilityRole="radio"
      accessibilityState={{ checked: aktif, disabled: nonaktif }}
      style={({ pressed }) => [s.row, {
        gap: 12, padding: 14, borderRadius: 18, borderWidth: 2, marginBottom: 10,
        borderColor: aktif ? C.primary : C.border, backgroundColor: aktif ? C.primaryLight : C.white,
        opacity: nonaktif ? 0.55 : 1,
      }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: aktif ? C.text : C.muted, alignItems: 'center', justifyContent: 'center' }}>
        {aktif ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.text }} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.h3}>{judul}</Text>
        <Text style={[s.small, { marginTop: 2 }]}>{keterangan}</Text>
      </View>
    </Pressable>
  );
}

// Panduan langkah demi langkah dari GET /panduan-ukur?usia_bulan= beserta sumbernya
function PanduanUkur({ child }) {
  const usia = usiaUntukPanduan(bulanSejak(child.birth_date));
  const fn = useCallback(() => Api.getPanduanUkur(usia), [usia]);
  const { data, error, reload } = useMuatFokus(fn);
  if (error && !data) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  const Sumber = ({ daftar }) => (daftar || []).map((x) => (
    <Pressable key={`${x.nama}-${x.bagian}`} onPress={() => x.url && Linking.openURL(x.url)} disabled={!x.url}
      accessibilityRole={x.url ? 'link' : undefined}>
      <Text style={[s.small, { marginTop: 6, lineHeight: 17, color: x.url ? '#2563B8' : C.muted }]}>
        Sumber: {x.nama}{x.bagian ? `, ${x.bagian}` : ''}
      </Text>
    </Pressable>
  ));
  return (
    <View>
      {!panduanTersedia(data) ? (
        <InfoBox tone="orange" icon="info" text="Panduan resmi untuk usia ini belum tersedia, disarankan mengukur di puskesmas." />
      ) : null}
      {(data.bagian || []).map((b) => (
        <Card key={b.id || b.judul} style={{ padding: 16 }}>
          <Text style={s.h3}>{b.judul}</Text>
          {(b.langkah || []).map((l, i) => (
            <View key={l} style={[s.row, { alignItems: 'flex-start', gap: 10, marginTop: 10 }]}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.bold, fontSize: 11, color: C.text }}>{i + 1}</Text>
              </View>
              <Text style={[s.muted, { flex: 1, fontSize: 13, lineHeight: 19 }]}>{l}</Text>
            </View>
          ))}
          <Sumber daftar={b.sumber} />
        </Card>
      ))}
      {(data.catatan_umum || []).map((c) => (
        <View key={c.isi} style={{ marginBottom: 12, paddingHorizontal: 4 }}>
          <Text style={[s.small, { lineHeight: 17 }]}>{c.isi}</Text>
          <Sumber daftar={c.sumber} />
        </View>
      ))}
    </View>
  );
}

function CaraPemeriksaan({ jadwal, child, navigation }) {
  const [cara, setCara] = useState('faskes');
  const ukur = statusUkurSendiri(jadwal);
  if (!ukur) return null;
  const tanggal = formatTanggal(dariServer(jadwal.scheduled_at));
  const sendiri = cara === 'sendiri' && ukur === 'aktif';
  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={[s.h2, { marginBottom: 12, marginTop: 4 }]}>Cara pemeriksaan</Text>
      <PilihanCara judul={`Di ${jadwal.facility_name || 'fasilitas kesehatan'}`} aktif={!sendiri} onPress={() => setCara('faskes')}
        keterangan="Datang sesuai jadwal. Petugas yang menimbang dan mengukur." />
      {ukur !== 'lewat' ? (
        <PilihanCara judul="Ukur sendiri" aktif={sendiri} nonaktif={ukur === 'nanti'} onPress={() => setCara('sendiri')}
          keterangan={ukur === 'nanti' ? `Bisa dipilih pada hari pemeriksaan, ${tanggal}` : 'Timbang dan ukur di rumah hari ini, lalu catat hasilnya.'} />
      ) : null}
      {sendiri ? (
        <View style={{ marginTop: 6 }}>
          <PanduanUkur child={child} />
          <Button title="Lanjut catat hasil" style={{ marginBottom: 12 }}
            onPress={() => navigation.navigate('TambahPengukuran', { child, jadwal })} />
        </View>
      ) : null}
    </View>
  );
}

export function JadwalDetailScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  const { anak } = useAnak();
  const { id, baru } = route.params;
  const fn = useCallback(() => Api.getAppointment(auth.token, id), [auth.token, id]);
  const { data, error, refreshing, reload, setData } = useMuatFokus(fn);
  const [catatan, setCatatan] = useState('');
  const [errCatatan, setErrCatatan] = useState('');
  const [proses, setProses] = useState('');
  const [aksiError, setAksiError] = useState('');
  const [rayakan, setRayakan] = useState(false);
  const [pindah, setPindah] = useState(false);
  const [next, setNext] = useState(null); // GET /next-checkup anak ini (aksi jadwal wajib dari server)

  // Orang tua: rayakan sekali saat pertama kali membuka jadwal yang sudah selesai (dicatat di HP)
  useEffect(() => {
    if (role !== 'orang_tua' || !['selesai', 'selesai_mandiri'].includes(data?.status)) return;
    const kunci = `jejaktumbuh_rayakan_jadwal_${auth.user.id}`;
    AsyncStorage.getItem(kunci).then((isi) => {
      const sudah = isi ? JSON.parse(isi) : [];
      if (sudah.includes(id)) return;
      setRayakan(true);
      AsyncStorage.setItem(kunci, JSON.stringify([...sudah, id].slice(-200))).catch(() => {});
    }).catch(() => {});
  }, [role, data?.status, id, auth.user.id]);

  async function ubahStatus(status, statusNote) {
    setAksiError('');
    setProses(status);
    try {
      setData(await Api.updateAppointmentStatus(auth.token, id, { status, statusNote }));
      if (status === 'selesai') setRayakan(true); // petugas menandai pemeriksaan selesai
      setCatatan('');
    } catch (e) {
      setAksiError(pesanUntukPengguna(e));
    } finally {
      setProses('');
    }
  }

  function batalkan() {
    Alert.alert('Batalkan jadwal?', 'Jadwal yang dibatalkan tidak bisa diaktifkan lagi.', [
      { text: 'Tidak', style: 'cancel' },
      { text: 'Batalkan', style: 'destructive', onPress: () => ubahStatus('dibatalkan') },
    ]);
  }

  function aksiPetugas(status) {
    setErrCatatan('');
    if ((status === 'ditolak' || status === 'dibatalkan') && !catatan.trim()) {
      setErrCatatan(status === 'ditolak' ? 'Tulis alasan penolakan supaya orang tua tahu.' : 'Tulis alasan pembatalan supaya orang tua tahu.');
      return;
    }
    const judul = {
      dikonfirmasi: 'Konfirmasi jadwal?', ditolak: 'Tolak jadwal?', selesai: 'Tandai selesai?', dibatalkan: 'Batalkan jadwal wajib?',
    }[status];
    const pesan = {
      selesai: 'Tandai selesai tanpa mencatat pengukuran? Untuk mencatat hasil timbang dan ukur, pilih Catat pengukuran.',
      dibatalkan: 'Jadwal wajib yang dibatalkan petugas tidak dibuat ulang otomatis untuk bulan ini.',
    }[status] || '';
    Alert.alert(judul, pesan, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Ya', onPress: () => ubahStatus(status, catatan.trim()) },
    ]);
  }

  // Orang tua, jadwal wajib: ambil aksi yang tersedia dari server (konfirmasi hadir, pindah, ukur mandiri)
  const anakJadwalId = data?.child;
  const wajibOrtu = role === 'orang_tua' && data?.jenis === 'wajib';
  useEffect(() => {
    if (!wajibOrtu || !anakJadwalId) return undefined;
    let aktif = true;
    Api.getNextCheckup(auth.token, anakJadwalId).then((n) => aktif && setNext(n)).catch(() => {});
    return () => { aktif = false; };
  }, [wajibOrtu, anakJadwalId, auth.token, data?.status, data?.scheduled_at, data?.konfirmasi_orang_tua]);

  async function hadir() {
    setAksiError('');
    setProses('hadir');
    try {
      setData(await Api.konfirmasiHadir(auth.token, id));
    } catch (e) {
      setAksiError(pesanUntukPengguna(e));
    } finally {
      setProses('');
    }
  }

  // Petugas: catat pengukuran lewat jadwal (sumber faskes, jadwal otomatis selesai). Data dasar anak dimuat dulu.
  async function catatPengukuran() {
    setAksiError('');
    setProses('ukur');
    try {
      const dasar = await Api.getChild(auth.token, data.child);
      navigation.navigate('TambahPengukuran', { child: { ...dasar, id: data.child, name: dasar?.name || data.child_name }, jadwal: data });
    } catch (e) {
      setAksiError(pesanUntukPengguna(e));
    } finally {
      setProses('');
    }
  }

  const back = <AppBar title={data?.child_name ? `Pemeriksaan ${data.child_name}` : 'Pemeriksaan'} onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const st = infoStatus(STATUS_JADWAL, data.status);
  const aksi = role === 'petugas' ? aksiPetugasJadwal(data) : [];
  const aksiOrtu = role === 'orang_tua' ? aksiOrangTuaJadwal(data, next) : [];
  const waktu = dariServer(data.scheduled_at);
  const wajib = data.jenis === 'wajib';
  // Anak di jadwal ini (dari daftar anak orang tua) untuk ukur sendiri dan catat di luar jadwal
  const anakJadwal = role === 'orang_tua' ? (anak || []).find((a) => a.id === data.child) : null;

  return (
    <Screen>
      <FlatList
        data={[]}
        renderItem={null}
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={(
          <View>
            {back}
            {baru ? <InfoBox tone="green" icon="check" text="Jadwal terkirim. Tunggu konfirmasi dari petugas fasilitas." /> : null}
            <Card style={{ padding: 18 }}>
              <Text style={[s.muted, { fontSize: 13 }]}>{data.service_name || 'Pemeriksaan'}</Text>
              <View style={[s.row, { gap: 8, marginTop: 8, marginBottom: 16, flexWrap: 'wrap' }]}>
                <Chip label={st.label} tone={st.tone} />
                {data.jenis ? <Chip label={wajib ? 'Jadwal wajib' : 'Jadwal tambahan'} tone={wajib ? 'blue' : 'primary'} /> : null}
              </View>
              <BarisInfo icon="baby" label="Anak">{data.child_name || '-'}</BarisInfo>
              <BarisInfo icon="puskesmas" label="Fasilitas">{data.facility_name || '-'}</BarisInfo>
              <BarisInfo icon="clock" label="Waktu">{formatTanggalJam(waktu)}</BarisInfo>
              {data.notes ? <BarisInfo icon="edit" label="Catatan orang tua">{data.notes}</BarisInfo> : null}
              {data.status_note ? (
                <BarisInfo icon={data.status === 'ditolak' ? 'alert' : 'info'} tone={data.status === 'ditolak' ? 'red' : 'yellow'}
                  label={data.status === 'ditolak' ? 'Alasan ditolak' : 'Catatan petugas'}>{data.status_note}</BarisInfo>
              ) : null}
            </Card>

            {role === 'petugas' ? (
              <Card onPress={() => navigation.navigate('AnakDasar', { id: data.child, nama: data.child_name })} style={[s.row, { gap: 12 }]}>
                <IconBox name="baby" tone="green" size={44} iconSize={22} radius={14} />
                <Text style={[s.h3, { flex: 1 }]}>Lihat data dasar anak</Text>
                <Icon name="chevron-right" size={20} color={C.muted} />
              </Card>
            ) : null}

            {aksiError ? <InfoBox tone="red" icon="alert" text={aksiError} /> : null}

            {aksi.length ? (
              <View>
                {aksi.includes('ukur') ? (
                  <Button title="Catat pengukuran" onPress={catatPengukuran} loading={proses === 'ukur'} style={{ marginBottom: 12 }} />
                ) : null}
                {aksi.includes('dikonfirmasi') ? (
                  <Button title="Konfirmasi" onPress={() => aksiPetugas('dikonfirmasi')} loading={proses === 'dikonfirmasi'} style={{ marginBottom: 12 }} />
                ) : null}
                {aksi.includes('pindah') ? (
                  <Button title="Pindah jadwal" variant="secondary" onPress={() => setPindah(true)} style={{ marginBottom: 12 }} />
                ) : null}
                <Field label={aksi.includes('ditolak') || aksi.includes('dibatalkan')
                  ? `Catatan untuk orang tua (wajib kalau ${aksi.includes('ditolak') ? 'menolak' : 'membatalkan'})` : 'Catatan untuk orang tua (boleh kosong)'}
                  icon="edit" value={catatan} onChangeText={(t) => { setCatatan(t); setErrCatatan(''); }} error={errCatatan} multiline maxLength={500}
                  placeholder="Misalnya: datang 15 menit lebih awal" />
                {aksi.includes('selesai') ? (
                  <Button title="Tandai selesai" variant="secondary" onPress={() => aksiPetugas('selesai')} loading={proses === 'selesai'} style={{ marginBottom: 12 }} />
                ) : null}
                {aksi.includes('ditolak') ? (
                  <Button title="Tolak" variant="danger" onPress={() => aksiPetugas('ditolak')} loading={proses === 'ditolak'} />
                ) : null}
                {aksi.includes('dibatalkan') ? (
                  <Button title="Batalkan jadwal" variant="danger" onPress={() => aksiPetugas('dibatalkan')} loading={proses === 'dibatalkan'} />
                ) : null}
              </View>
            ) : null}

            {/* Jadwal wajib: pilih cara pemeriksaan (di fasilitas atau ukur sendiri pada hari H) */}
            {anakJadwal && wajib ? <CaraPemeriksaan jadwal={data} child={anakJadwal} navigation={navigation} /> : null}

            {aksiOrtu.includes('konfirmasi_hadir') ? (
              <Button title="Konfirmasi hadir" onPress={() => Alert.alert('Konfirmasi hadir?', 'Petugas akan tahu kamu akan datang. Konfirmasi ini tidak bisa ditarik.', [
                { text: 'Batal', style: 'cancel' }, { text: 'Ya, hadir', onPress: hadir },
              ])} loading={proses === 'hadir'} style={{ marginBottom: 12 }} />
            ) : null}
            {role === 'orang_tua' && data.konfirmasi_orang_tua === 'hadir' && ['menunggu', 'dikonfirmasi'].includes(data.status) ? (
              <InfoBox tone="green" icon="check" text="Kamu sudah mengonfirmasi akan hadir." />
            ) : null}
            {aksiOrtu.includes('pindah') ? (
              <Button title="Pindah jadwal" variant="secondary" onPress={() => setPindah(true)} style={{ marginBottom: 12 }} />
            ) : null}

            {role === 'orang_tua' && bisaBatalJadwal(data) ? (
              <Button title="Batalkan Jadwal" variant="danger" onPress={batalkan} loading={proses === 'dibatalkan'} style={{ marginTop: 4, marginBottom: 16 }} />
            ) : null}

            {/* Terpisah dari jadwal: pencatatan bebas tanpa appointment, sama dengan di Profil Anak */}
            {anakJadwal ? (
              <KartuCatatLuarJadwal onPress={() => navigation.navigate('TambahPengukuran', { child: anakJadwal })} />
            ) : null}
            {role === 'orang_tua' && wajib && ['menunggu', 'dikonfirmasi'].includes(data.status) ? (
              <Text style={[s.small, { textAlign: 'center', marginTop: 4 }]}>{catatanJadwalWajib(aksiOrtu, next)}</Text>
            ) : null}
            <Text style={[s.small, { textAlign: 'center', marginTop: 16 }]}>Tarik ke bawah untuk memperbarui status.</Text>
          </View>
        )}
      />
      <Perayaan tampil={rayakan} onSelesai={() => setRayakan(false)} />
      {pindah ? (
        <LembarPindah token={auth.token} jadwal={data} onTutup={() => setPindah(false)}
          catatan={pindahCatatan(data, role)}
          onSelesai={(baru) => { setData(baru); setPindah(false); Alert.alert('Jadwal dipindah', `Jadwal baru: ${teksWaktuServer(baru.scheduled_at)}.`); }} />
      ) : null}
    </Screen>
  );
}

