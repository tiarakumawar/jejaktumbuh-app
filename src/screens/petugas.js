// Layar untuk akun petugas fasilitas: jadwal di fasilitasnya, layanan dan jam layanan fasilitasnya, pengajuan
// penghubungan anak (terima / tolak), dan data dasar anak yang terhubung atau punya jadwal di fasilitasnya. Petugas tidak melihat menu anak orang tua, riwayat jajan,
// home service, atau konsultasi.
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, RefreshControl, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksBiaya } from '../utils/fasilitas';
import { STATUS_JADWAL } from '../utils/status';
import { teksTanggalServer } from '../utils/waktu';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Button, C, Card, Empty, ErrorBox, Field, IconBox, InfoBox, Loading, Screen, TombolIkon, TombolLabel, s,
  useIsiTab,
} from '../components/ui';
import { BarisInfo, FormShell, PesanForm, PilihBagian, useMuatFokus } from '../components/formulir';
import { KartuJadwal } from './agenda';

const jenisKelamin = (sex) => (sex === 'L' ? 'Laki-laki' : 'Perempuan');
export function usiaDariBulan(bulan) {
  if (bulan === null || bulan === undefined) return '-';
  if (bulan < 24) return `${bulan} bulan`;
  return `${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan`;
}
const koma = (x) => String(x ?? '-').replace('.', ',');

// ---------- Tab Jadwal ----------
const FILTER_JADWAL = [['semua', 'Semua'], ...Object.entries(STATUS_JADWAL).map(([k, v]) => [k, v.label])];

export function JadwalPetugasScreen({ navigation }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const [filter, setFilter] = useState('menunggu');
  const fn = useCallback(() => Api.getAppointments(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const daftar = (data || []).filter((a) => filter === 'semua' || a.status === filter);
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={daftar}
        keyExtractor={(a) => a.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            <Text style={[s.h1, { marginBottom: 4 }]}>Jadwal</Text>
            <Text style={[s.muted, { marginBottom: 16 }]}>Jadwal pemeriksaan di fasilitasmu</Text>
            <PilihBagian pilihan={FILTER_JADWAL} value={filter} onChange={setFilter} />
          </View>
        )}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty icon="calendar" text={filter === 'semua' ? 'Belum ada jadwal di fasilitasmu.' : 'Tidak ada jadwal dengan status ini.'} />}
        renderItem={({ item }) => (
          <KartuJadwal item={item} tampilkanFasilitas={false} onPress={() => navigation.navigate('JadwalDetail', { id: item.id })} />
        )}
      />
    </Screen>
  );
}

// ---------- Tab Layanan ----------
export function LayananPetugasScreen({ navigation }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const fasilitasId = auth.user.facility_id;
  const fn = useCallback(async () => {
    const [layanan, fasilitas] = await Promise.all([
      Api.getFacilityServices(fasilitasId),
      Api.getFacility(fasilitasId).catch(() => null),
    ]);
    return { layanan, fasilitas };
  }, [fasilitasId]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);

  if (!fasilitasId) {
    return <Screen><View style={s.content}><Text style={s.h1}>Layanan</Text></View>
      <Empty icon="alert" text="Akunmu belum terhubung ke fasilitas. Hubungi admin JejakTumbuh." /></Screen>;
  }
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data?.layanan || []}
        keyExtractor={(l) => l.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            <View style={[s.row, { justifyContent: 'space-between', marginBottom: 4 }]}>
              <Text style={s.h1}>Layanan</Text>
              <TombolLabel title="Tambah layanan" onPress={() => navigation.navigate('FormLayanan')} />
            </View>
            <Text style={[s.muted, { marginBottom: 16 }]}>{data?.fasilitas?.name || 'Fasilitasmu'}</Text>
            <InfoBox text="Layanan ini tampil di detail fasilitas. Orang tua wajib memilih salah satu layanan saat membuat jadwal, jadi pastikan ada minimal satu layanan." />
          </View>
        )}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty icon="activity" text="Belum ada layanan. Tambahkan layanan yang tersedia di fasilitasmu."
              action="Tambah Layanan" onAction={() => navigation.navigate('FormLayanan')} />}
        renderItem={({ item }) => (
          // Ketuk kartu: atur jam layanan (sumber slot). Ikon pensil: ubah nama dan biaya layanan.
          <Card onPress={() => navigation.navigate('JamLayanan', { layanan: item })} style={[s.row, { gap: 12, padding: 14 }]}>
            <IconBox name="activity" tone="green" size={44} iconSize={20} radius={14} />
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{item.name}</Text>
              {item.layanan_rutin ? <Text style={[s.small, { marginTop: 2, color: '#1B6B45' }]}>Layanan rutin pemeriksaan wajib</Text> : null}
              <Text style={[s.small, { marginTop: 2 }]}>Biaya: {teksBiaya(item.fee)}</Text>
              <Text style={[s.link, { marginTop: 4, fontSize: 13 }]}>Atur jam layanan</Text>
            </View>
            <TombolIkon icon="edit" size={34} warna={C.bg} label={`Ubah layanan ${item.name}`}
              onPress={() => navigation.navigate('FormLayanan', { layanan: item })} />
          </Card>
        )}
      />
    </Screen>
  );
}

// Tambah atau ubah layanan (route.params.layanan untuk ubah)
export function FormLayananScreen({ navigation, route }) {
  const { auth } = useAuth();
  const lama = route.params?.layanan;
  const [name, setName] = useState(lama?.name || '');
  const [schedule, setSchedule] = useState(lama?.schedule || '');
  const [fee, setFee] = useState(lama?.fee ? String(lama.fee) : '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState('');

  function validate() {
    const e = {};
    if (name.trim().length < 2) e.name = 'Nama layanan minimal 2 huruf.';
    if (fee.trim() && !/^\d+$/.test(fee.trim())) e.fee = 'Biaya hanya angka rupiah tanpa titik, misalnya 15000.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading('simpan');
    try {
      const isi = { name: name.trim(), schedule: schedule.trim(), fee: Number(fee.trim() || 0) };
      if (lama) await Api.updateFacilityService(auth.token, lama.id, isi);
      else await Api.createFacilityService(auth.token, isi);
      navigation.goBack();
    } catch (e) {
      if (e.fields) setErrors({ name: e.fields.name, schedule: e.fields.schedule, fee: e.fields.fee });
      else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading('');
    }
  }

  function hapus() {
    Alert.alert('Hapus layanan?', `${lama.name} akan dihapus. Jadwal yang sudah memakai layanan ini tetap ada.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          setLoading('hapus');
          try {
            await Api.deleteFacilityService(auth.token, lama.id);
            navigation.goBack();
          } catch (e) {
            setServerError(pesanUntukPengguna(e));
          } finally {
            setLoading('');
          }
        },
      },
    ]);
  }

  return (
    <FormShell title={lama ? 'Ubah Layanan' : 'Tambah Layanan'} onBack={() => navigation.goBack()}>
      <Field label="Nama layanan" icon="activity" value={name} onChangeText={setName} maxLength={100} error={errors.name}
        placeholder="Contoh: Imunisasi dasar" />
      <Field label="Jadwal (boleh kosong)" icon="clock" value={schedule} onChangeText={setSchedule} maxLength={200} error={errors.schedule}
        placeholder="Contoh: Selasa 08.00-11.00" />
      <Field label="Biaya dalam rupiah (boleh kosong)" icon="file" value={fee} onChangeText={setFee} keyboardType="number-pad"
        error={errors.fee} placeholder="0" hint="Kosongkan atau isi 0 kalau gratis atau belum dicantumkan." />
      <PesanForm teks={serverError} />
      <Button title="Simpan" onPress={simpan} loading={loading === 'simpan'} disabled={Boolean(loading)} />
      {lama ? (
        <Button title="Atur jam layanan" variant="secondary" onPress={() => navigation.navigate('JamLayanan', { layanan: lama })} style={{ marginTop: 12 }} />
      ) : null}
      {lama ? <Button title="Hapus Layanan" variant="danger" onPress={hapus} loading={loading === 'hapus'} style={{ marginTop: 12 }} /> : null}
    </FormShell>
  );
}

// ---------- Tab Anak: pengajuan penghubungan (terima / tolak) dan anak terhubung ----------
// Pengajuan dari GET /facility-links?filter=status='menunggu' (petugas melihat nama, jenis kelamin, usia).
// Anak terhubung dan anak yang punya jadwal di fasilitas ini dari GET /children (data dasar, hanya-baca).
function LembarTolak({ link, onTutup, onKirim }) {
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState(false);
  async function kirim() {
    if (alasan.trim().length < 3) { setGalat('Tulis alasan supaya orang tua tahu, misalnya alamat di luar wilayah kerja.'); return; }
    setProses(true);
    setGalat('');
    try {
      await onKirim(alasan.trim());
    } catch (e) {
      setGalat(pesanUntukPengguna(e));
      setProses(false);
    }
  }
  return (
    <Modal animationType="slide" transparent visible onRequestClose={onTutup}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(43,42,53,0.35)' }}>
        <View style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 28 }}>
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
            <Text style={s.h2}>Tolak pengajuan {link.child_name}</Text>
            <Pressable onPress={onTutup} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tutup">
              <Icon name="x" size={24} color={C.text} />
            </Pressable>
          </View>
          <Field label="Alasan penolakan" icon="edit" value={alasan} onChangeText={(x) => { setAlasan(x); setGalat(''); }} multiline maxLength={500}
            error={galat} placeholder="Contoh: alamat anak di luar wilayah kerja puskesmas" />
          <Button title="Tolak pengajuan" variant="danger" onPress={kirim} loading={proses} />
        </View>
      </View>
    </Modal>
  );
}

const BAGIAN_ANAK = [['pengajuan', 'Pengajuan'], ['terhubung', 'Anak']];

export function AnakPetugasScreen({ navigation }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const [bagian, setBagian] = useState('pengajuan');
  const [tolak, setTolak] = useState(null);
  const [proses, setProses] = useState('');
  const fn = useCallback(async () => {
    const [links, anak] = await Promise.all([
      Api.getFacilityLinks(auth.token, { status: 'menunggu' }),
      Api.getChildren(auth.token),
    ]);
    return { links, anak };
  }, [auth.token]);
  const { data, error, refreshing, reload, muatDiam } = useMuatFokus(fn);
  const jumlah = data?.links.length || 0;
  const pilihan = BAGIAN_ANAK.map(([k, l]) => [k, k === 'pengajuan' && jumlah ? `${l} (${jumlah})` : l]);

  function terima(link) {
    Alert.alert(`Terima ${link.child_name}?`,
      'Anak ini akan terhubung ke fasilitasmu. Jadwal pemeriksaan wajib bulanan dibuat otomatis oleh sistem.', [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Terima',
          onPress: async () => {
            setProses(link.id);
            try {
              await Api.ubahHubungFaskes(auth.token, link.id, { status: 'diterima' });
              await muatDiam();
            } catch (e) {
              Alert.alert('Gagal menerima', pesanUntukPengguna(e));
            } finally {
              setProses('');
            }
          },
        },
      ]);
  }

  const daftar = bagian === 'pengajuan' ? (data?.links || []) : (data?.anak || []);
  const kosong = bagian === 'pengajuan'
    ? 'Belum ada pengajuan yang menunggu. Pengajuan baru dari orang tua muncul di sini.'
    : 'Belum ada anak yang terhubung atau punya jadwal di fasilitasmu.';
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data ? daftar : []}
        keyExtractor={(c) => c.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            <Text style={[s.h1, { marginBottom: 4 }]}>Anak</Text>
            <Text style={[s.muted, { marginBottom: 16 }]}>
              {bagian === 'pengajuan' ? 'Orang tua yang ingin menghubungkan anaknya ke fasilitasmu' : 'Anak yang terhubung atau punya jadwal di fasilitasmu (hanya-baca)'}
            </Text>
            <PilihBagian pilihan={pilihan} value={bagian} onChange={setBagian} />
          </View>
        )}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading /> : <Empty icon="baby" text={kosong} />}
        renderItem={({ item }) => (bagian === 'pengajuan' ? (
          <Card style={{ gap: 12 }}>
            <View style={[s.row, { gap: 12 }]}>
              <Avatar name={item.child_name} size={48} tone={item.child_sex === 'L' ? 'blue' : 'red'} />
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{item.child_name}</Text>
                <Text style={s.muted}>{item.child_sex ? `${jenisKelamin(item.child_sex)} · ` : ''}{usiaDariBulan(item.usia_bulan)}</Text>
                <Text style={s.small}>Diajukan {teksTanggalServer(item.created)}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button title="Tolak" variant="danger" onPress={() => setTolak(item)} disabled={Boolean(proses)} style={{ flex: 1 }} />
              <Button title="Terima" onPress={() => terima(item)} loading={proses === item.id} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <Card onPress={() => navigation.navigate('AnakDasar', { id: item.id, nama: item.name })} style={[s.row, { gap: 12 }]}>
            <Avatar name={item.name} size={48} tone={item.sex === 'L' ? 'blue' : 'red'} />
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{item.name}</Text>
              <Text style={s.muted}>{jenisKelamin(item.sex)} · {usiaDariBulan(item.usia_bulan)}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={C.muted} />
          </Card>
        ))}
      />
      {tolak ? (
        <LembarTolak link={tolak} onTutup={() => setTolak(null)}
          onKirim={async (alasan) => {
            await Api.ubahHubungFaskes(auth.token, tolak.id, { status: 'ditolak', alasan });
            setTolak(null);
            await muatDiam();
          }} />
      ) : null}
    </Screen>
  );
}

export function AnakDasarScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { id, nama } = route.params;
  const fn = useCallback(() => Api.getChild(auth.token, id), [auth.token, id]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const back = <AppBar title={nama || 'Data Anak'} onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const m = data.pengukuran_terakhir;
  return (
    <Screen>
      <FlatList data={[]} renderItem={null} contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            {back}
            <InfoBox tone="blue" text="Data dasar anak, hanya-baca. Data lengkap hanya bisa dilihat orang tuanya." />
            <Card style={{ padding: 18 }}>
              <View style={[s.row, { gap: 12, marginBottom: 16 }]}>
                <Avatar name={data.name} size={56} tone={data.sex === 'L' ? 'blue' : 'red'} />
                <Text style={[s.h2, { flex: 1 }]}>{data.name}</Text>
              </View>
              <BarisInfo icon="user" label="Jenis kelamin">{jenisKelamin(data.sex)}</BarisInfo>
              <BarisInfo icon="calendar" label="Usia">{usiaDariBulan(data.usia_bulan)}</BarisInfo>
              <BarisInfo icon="ruler" label="Pengukuran terakhir">
                {m ? `${teksTanggalServer(m.measured_at)}: ${koma(m.weight_kg)} kg, ${koma(m.height_cm)} cm` : 'Belum ada pengukuran'}
              </BarisInfo>
            </Card>
          </View>
        )}
      />
    </Screen>
  );
}
