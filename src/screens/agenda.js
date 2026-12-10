// Tab Agenda (orang tua): jadwal pemeriksaan, home service, dan konsultasi.
// Layar detail jadwal juga dipakai petugas (konfirmasi, tolak dengan alasan, selesai).
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import {
  awalHari, dariServer, formatTanggalJam, gabungTanggalJam, teksWaktuServer,
} from '../utils/waktu';
import { teksBiaya } from '../utils/fasilitas';
import {
  aksiPetugasJadwal, bisaBatalJadwal, infoStatus, STATUS_JADWAL,
} from '../utils/status';
import { Icon } from '../components/icons';
import {
  AppBar, Button, C, Card, Chip, Empty, ErrorBox, Field, IconBox, InfoBox, Loading, Screen, TombolIkon, s,
} from '../components/ui';
import { KolomWaktu, RingkasanWaktu } from '../components/pemilihWaktu';
import { KolomFasilitas } from '../components/pilihFasilitas';
import {
  BarisInfo, FormShell, PesanForm, PilihAnak, PilihBagian, useMuatFokus,
} from '../components/formulir';
import { DaftarHomeService } from './homeService';
import { DaftarKonsultasi } from './konsultasi';

const BAGIAN = [['jadwal', 'Jadwal'], ['home', 'Home Service'], ['konsul', 'Konsultasi']];

// ---------- Tab Agenda ----------
export function AgendaScreen({ navigation, route }) {
  const [bagian, setBagian] = useState(route.params?.bagian || 'jadwal');
  useEffect(() => { if (route.params?.bagian) setBagian(route.params.bagian); }, [route.params?.bagian]);
  const tambah = {
    jadwal: () => navigation.navigate('BuatJadwal'),
    home: () => navigation.navigate('PesanHomeService'),
    konsul: () => navigation.navigate('BukaKonsultasi'),
  }[bagian];
  const header = (
    <View>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
        <Text style={s.h1}>Agenda</Text>
        <TombolIkon icon="plus" size={40} label="Tambah" onPress={tambah} />
      </View>
      <PilihBagian pilihan={BAGIAN} value={bagian} onChange={setBagian} />
    </View>
  );
  if (bagian === 'home') return <DaftarHomeService navigation={navigation} header={header} />;
  if (bagian === 'konsul') return <DaftarKonsultasi navigation={navigation} header={header} />;
  return <DaftarJadwal navigation={navigation} header={header} />;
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

function DaftarJadwal({ navigation, header }) {
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getAppointments(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  return (
    <Screen>
      <FlatList
        contentContainerStyle={s.tabContent}
        data={data || []}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty icon="calendar" text="Belum ada jadwal pemeriksaan. Buat jadwal ke puskesmas atau fasilitas lain."
              action="Buat Jadwal" onAction={() => navigation.navigate('BuatJadwal')} />}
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
  const [tanggal, setTanggal] = useState(null);
  const [jam, setJam] = useState(null);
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
    setErrors((e) => ({ ...e, fasilitas: undefined }));
  }

  const waktu = tanggal && jam ? gabungTanggalJam(tanggal, jam) : null;

  function validate() {
    const e = {};
    if (!childId) e.child = 'Pilih anak.';
    if (!fasilitas?.id) e.fasilitas = 'Pilih fasilitas.';
    if (!tanggal) e.tanggal = 'Pilih tanggal.';
    if (!jam) e.jam = 'Pilih jam.';
    else if (waktu && waktu <= new Date()) e.jam = 'Waktu sudah lewat. Pilih jam yang belum lewat.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const hasil = await Api.createAppointment(auth.token, {
        childId, facilityId: fasilitas.id, serviceId, waktu, notes: notes.trim(),
      });
      navigation.replace('JadwalDetail', { id: hasil.id, baru: true });
    } catch (e) {
      if (e.fields) setErrors({ child: e.fields.child, fasilitas: e.fields.facility_id, jam: e.fields.scheduled_at, notes: e.fields.notes });
      else setServerError(pesanUntukPengguna(e));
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
              <Text style={s.label}>Layanan (boleh tidak dipilih)</Text>
              {layanan.error ? (
                <InfoBox tone="orange" icon="alert" text={layanan.error}>
                  <Pressable onPress={muatLayanan} hitSlop={8}><Text style={[s.link, { color: C.orange, marginTop: 6 }]}>Coba lagi</Text></Pressable>
                </InfoBox>
              ) : !layanan.data ? <Text style={s.muted}>Memuat layanan...</Text> : (
                <View style={{ gap: 8 }}>
                  <Chip besar label="Pemeriksaan umum" active={!serviceId} onPress={() => setServiceId('')} />
                  {layanan.data.map((l) => (
                    <Chip besar key={l.id} label={`${l.name} · ${teksBiaya(l.fee)}`} active={serviceId === l.id} onPress={() => setServiceId(l.id)} />
                  ))}
                  {!layanan.data.length ? <Text style={s.small}>Fasilitas ini belum mencantumkan layanan.</Text> : null}
                </View>
              )}
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 12 }}>
            <KolomWaktu style={{ flex: 3 }} label="Tanggal" mode="date" value={tanggal} minimumDate={awalHari()} error={errors.tanggal}
              onChange={(d) => { setTanggal(d); setErrors((e) => ({ ...e, tanggal: undefined, jam: undefined })); }} />
            <KolomWaktu style={{ flex: 2 }} label="Jam" mode="time" value={jam} error={errors.jam}
              onChange={(d) => { setJam(d); setErrors((e) => ({ ...e, jam: undefined })); }} />
          </View>
          <RingkasanWaktu teks={waktu ? formatTanggalJam(waktu) : ''} />
          <Field label="Catatan (boleh kosong)" icon="edit" value={notes} onChangeText={setNotes} maxLength={500}
            placeholder="Misalnya: imunisasi campak" error={errors.notes} />
          <InfoBox text="Jadwal akan dikonfirmasi petugas fasilitas. Kamu bisa melihat statusnya di tab Agenda." />
          <PesanForm teks={serverError} />
          <Button title="Kirim Jadwal" onPress={simpan} loading={loading} />
        </>
      ) : null}
    </FormShell>
  );
}

// ---------- Detail jadwal (orang tua dan petugas) ----------
export function JadwalDetailScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  const { id, baru } = route.params;
  const fn = useCallback(() => Api.getAppointment(auth.token, id), [auth.token, id]);
  const { data, error, refreshing, reload, setData } = useMuatFokus(fn);
  const [catatan, setCatatan] = useState('');
  const [errCatatan, setErrCatatan] = useState('');
  const [proses, setProses] = useState('');
  const [aksiError, setAksiError] = useState('');

  async function ubahStatus(status, statusNote) {
    setAksiError('');
    setProses(status);
    try {
      setData(await Api.updateAppointmentStatus(auth.token, id, { status, statusNote }));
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
    if (status === 'ditolak' && !catatan.trim()) {
      setErrCatatan('Tulis alasan penolakan supaya orang tua tahu.');
      return;
    }
    const judul = { dikonfirmasi: 'Konfirmasi jadwal?', ditolak: 'Tolak jadwal?', selesai: 'Tandai selesai?' }[status];
    Alert.alert(judul, '', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Ya', onPress: () => ubahStatus(status, catatan.trim()) },
    ]);
  }

  const back = <AppBar title="Detail Jadwal" onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const st = infoStatus(STATUS_JADWAL, data.status);
  const aksi = role === 'petugas' ? aksiPetugasJadwal(data) : [];
  const waktu = dariServer(data.scheduled_at);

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
              <Text style={s.h2}>{data.service_name || 'Pemeriksaan'}</Text>
              <Chip label={st.label} tone={st.tone} style={{ marginTop: 8, marginBottom: 16 }} />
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
                <Field label={aksi.includes('ditolak') ? 'Catatan atau alasan (alasan wajib kalau menolak)' : 'Catatan (boleh kosong)'}
                  icon="edit" value={catatan} onChangeText={(t) => { setCatatan(t); setErrCatatan(''); }} error={errCatatan}
                  placeholder="Misalnya: datang 15 menit lebih awal" />
                {aksi.includes('dikonfirmasi') ? (
                  <Button title="Konfirmasi" onPress={() => aksiPetugas('dikonfirmasi')} loading={proses === 'dikonfirmasi'} style={{ marginBottom: 12 }} />
                ) : null}
                {aksi.includes('selesai') ? (
                  <Button title="Tandai Selesai" onPress={() => aksiPetugas('selesai')} loading={proses === 'selesai'} style={{ marginBottom: 12 }} />
                ) : null}
                {aksi.includes('ditolak') ? (
                  <Button title="Tolak" variant="danger" onPress={() => aksiPetugas('ditolak')} loading={proses === 'ditolak'} />
                ) : null}
              </View>
            ) : null}

            {role === 'orang_tua' && bisaBatalJadwal(data) ? (
              <Button title="Batalkan Jadwal" variant="danger" onPress={batalkan} loading={proses === 'dibatalkan'} style={{ marginTop: 4 }} />
            ) : null}
            <Text style={[s.small, { textAlign: 'center', marginTop: 16 }]}>Tarik ke bawah untuk memperbarui status.</Text>
          </View>
        )}
      />
    </Screen>
  );
}

