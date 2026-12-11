// Jam layanan (kontrak 1.4.2 /service-hours) dan profil dokter.
// - JamPraktikScreen: dokter mengatur jam konsultasi dan jam dokter ke rumah.
// - JamLayananScreen: petugas mengatur jam satu layanan faskes.
// - FormJamScreen: tambah atau ubah satu baris jam (dipakai keduanya).
// - ProfilDokterScreen: tempat praktik, biaya, area, dan layanan yang dibuka.
// Jam dipilih lewat pemilih jam (WIB), tidak diketik.
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { angkaRupiah, hitungHuruf } from '../utils/akunPeran';
import { teksBiayaDokter } from '../utils/dokter';
import {
  HARI, HARI_PENDEK, PILIHAN_DURASI, bodyJam, dateDariJam, jamDariDate, teksJam, urutJam, validasiJam,
} from '../utils/jamLayanan';
import { Icon } from '../components/icons';
import { KolomWaktu } from '../components/pemilihWaktu';
import { FormShell, useMuatFokus } from '../components/formulir';
import {
  AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, Field, IconBox, InfoBox, Loading, Screen, TombolLabel, s,
} from '../components/ui';

// Daftar jam satu keperluan, dikelompokkan per hari
function DaftarJam({ items, onUbah, kosong }) {
  if (!items.length) return <Text style={[s.muted, { marginBottom: 8 }]}>{kosong}</Text>;
  return (
    <View style={{ gap: 8 }}>
      {urutJam(items).map((x) => (
        <Pressable key={x.id} onPress={() => onUbah(x)} accessibilityRole="button"
          accessibilityLabel={`${HARI[x.hari]}, ${teksJam(x)}. Ubah`}
          style={({ pressed }) => [s.row, { gap: 12, padding: 12, borderRadius: 18, backgroundColor: C.bg }, pressed && { opacity: 0.8 }]}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: C.primaryLight, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.judul, fontSize: 15, color: C.text }}>{HARI_PENDEK[x.hari]}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{HARI[x.hari]}</Text>
            <Text style={s.small}>{teksJam(x)}</Text>
          </View>
          <Icon name="edit" size={18} color={C.muted} />
        </Pressable>
      ))}
    </View>
  );
}

function BagianJam({ judul, keterangan, icon, tone, items, kosong, onTambah, onUbah, catatan }) {
  return (
    <Card style={{ padding: 16 }}>
      <View style={[s.row, { gap: 12, marginBottom: 12 }]}>
        <IconBox name={icon} tone={tone} size={42} iconSize={20} radius={14} />
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{judul}</Text>
          <Text style={s.small}>{keterangan}</Text>
        </View>
      </View>
      {catatan ? <InfoBox tone="orange" icon="info" text={catatan} /> : null}
      <DaftarJam items={items} onUbah={onUbah} kosong={kosong} />
      <TombolLabel title="Tambah jam" onPress={onTambah} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
    </Card>
  );
}

// ---------- Dokter: jam konsultasi dan jam dokter ke rumah ----------
export function JamPraktikScreen({ navigation }) {
  const { auth } = useAuth();
  const u = auth.user;
  const fn = useCallback(() => Api.getServiceHours({ doctorId: u.id }), [u.id]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const back = <AppBar title="Jam Praktik" onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const konsul = data.filter((x) => x.keperluan === 'konsultasi');
  const rumah = data.filter((x) => x.keperluan !== 'konsultasi');
  const buka = (keperluan, jam) => navigation.navigate('FormJam', {
    keperluan, jam, lain: (keperluan === 'konsultasi' ? konsul : rumah),
    judul: keperluan === 'konsultasi' ? 'Jam Konsultasi' : 'Jam Dokter ke Rumah',
  });
  return (
    <Screen>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}>
        {back}
        <Text style={[s.muted, { marginBottom: 16 }]}>Semua jam dalam WIB. Jadwal yang sudah dipesan tidak ikut berubah.</Text>
        <BagianJam judul="Jam konsultasi" icon="mail" tone="orange" items={konsul} onUbah={(x) => buka('konsultasi', x)}
          onTambah={() => buka('konsultasi')}
          keterangan="Jam kamu biasanya membalas. Orang tua melihatnya sebagai Tersedia sekarang atau jam balasan berikutnya."
          catatan={u.terima_konsultasi === false ? 'Konsultasi sedang tidak kamu buka. Aktifkan di Profil dokter.' : ''}
          kosong="Belum ada jam konsultasi. Orang tua akan melihat Jadwal belum dicantumkan." />
        <BagianJam judul="Jam dokter ke rumah" icon="home" tone="green" items={rumah} onUbah={(x) => buka('home_service', x)}
          onTambah={() => buka('home_service')}
          keterangan="Dibagi menjadi slot. Orang tua memilih slot ini saat memesan dokter ke rumah."
          catatan={u.terima_home_service === false ? 'Dokter ke rumah sedang tidak kamu buka. Aktifkan di Profil dokter.' : ''}
          kosong="Belum ada jam dokter ke rumah, jadi orang tua belum bisa memilih slot." />
      </ScrollView>
    </Screen>
  );
}

// ---------- Petugas: jam satu layanan faskes ----------
export function JamLayananScreen({ navigation, route }) {
  const { layanan } = route.params;
  const fn = useCallback(() => Api.getServiceHours({ serviceId: layanan.id }), [layanan.id]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const back = <AppBar title="Jam Layanan" onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const buka = (jam) => navigation.navigate('FormJam', { serviceId: layanan.id, jam, lain: data, judul: 'Jam Layanan' });
  return (
    <Screen>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}>
        {back}
        <Text style={[s.muted, { marginBottom: 16 }]}>Semua jam dalam WIB. Jadwal yang sudah dibuat tidak ikut berubah.</Text>
        <BagianJam judul={layanan.name} icon="puskesmas" tone="blue" items={data} onUbah={buka} onTambah={() => buka()}
          keterangan={layanan.layanan_rutin ? 'Layanan rutin: dipakai untuk jadwal pemeriksaan wajib bulanan.' : 'Orang tua memilih slot ini saat membuat jadwal tambahan.'}
          kosong="Belum ada jam layanan, jadi belum ada slot yang bisa dipilih." />
      </ScrollView>
    </Screen>
  );
}

// ---------- Tambah atau ubah satu baris jam ----------
// params: { keperluan ('konsultasi' | 'home_service', khusus dokter), serviceId (petugas), jam (data lama), lain, judul }
export function FormJamScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { keperluan, serviceId, jam, lain = [], judul } = route.params || {};
  const konsultasi = keperluan === 'konsultasi';
  const [hari, setHari] = useState(jam?.hari || 0);
  const [mulai, setMulai] = useState(jam ? dateDariJam(jam.jam_mulai) : null);
  const [selesai, setSelesai] = useState(jam ? dateDariJam(jam.jam_selesai) : null);
  const [durasi, setDurasi] = useState(jam?.durasi_slot_menit || (serviceId ? 30 : 60));
  const [kuota, setKuota] = useState(String(jam?.kuota || (serviceId ? 5 : 1)));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [proses, setProses] = useState('');

  const isi = { hari, jamMulai: jamDariDate(mulai), jamSelesai: jamDariDate(selesai), durasi, kuota: angkaRupiah(kuota), konsultasi };

  async function simpan() {
    setServerError('');
    const e = validasiJam(isi, lain, jam?.id);
    setErrors(e);
    if (Object.keys(e).length) return;
    setProses('simpan');
    try {
      const body = bodyJam(isi, { serviceId, keperluan, baru: !jam });
      if (jam) await Api.updateServiceHour(auth.token, jam.id, body);
      else await Api.createServiceHour(auth.token, body);
      navigation.goBack();
    } catch (err) {
      setServerError(pesanUntukPengguna(err));
    } finally {
      setProses('');
    }
  }

  function hapus() {
    Alert.alert('Hapus jam ini?', `${HARI[jam.hari]}, ${teksJam(jam)}. Jadwal yang sudah dipesan tidak ikut terhapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          setProses('hapus');
          try {
            await Api.deleteServiceHour(auth.token, jam.id);
            navigation.goBack();
          } catch (err) {
            setServerError(pesanUntukPengguna(err));
          } finally {
            setProses('');
          }
        },
      },
    ]);
  }

  return (
    <FormShell title={jam ? `Ubah ${judul || 'Jam'}` : `Tambah ${judul || 'Jam'}`} onBack={() => navigation.goBack()}>
      <Text style={s.label}>Hari</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: errors.hari ? 4 : 16 }}>
        {HARI.slice(1).map((h, i) => <Chip key={h} besar label={HARI_PENDEK[i + 1]} active={hari === i + 1} onPress={() => setHari(i + 1)} />)}
      </View>
      {errors.hari ? <Text style={[s.error, { marginBottom: 12 }]}>{errors.hari}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <KolomWaktu label="Jam mulai (WIB)" mode="time" value={mulai} onChange={setMulai} error={errors.jamMulai}
          placeholder="Pilih jam" style={{ flex: 1 }} />
        <KolomWaktu label="Jam selesai (WIB)" mode="time" value={selesai} onChange={setSelesai} error={errors.jamSelesai}
          placeholder="Pilih jam" style={{ flex: 1 }} />
      </View>
      {!konsultasi ? (
        <>
          <Text style={s.label}>Lama satu slot</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: errors.durasi ? 4 : 16 }}>
            {PILIHAN_DURASI.map((d) => <Chip key={d} besar label={`${d} menit`} active={Number(durasi) === d} onPress={() => setDurasi(d)} />)}
          </View>
          {errors.durasi ? <Text style={[s.error, { marginBottom: 12 }]}>{errors.durasi}</Text> : null}
          <Field label="Kuota per slot (orang)" icon="user" value={kuota} onChangeText={setKuota} keyboardType="number-pad"
            error={errors.kuota} placeholder="Contoh: 5" />
        </>
      ) : (
        <InfoBox icon="info" text="Jam konsultasi tidak dibagi slot. Orang tua tetap bisa bertanya di luar jam ini, dan kamu membalas saat jam ini." />
      )}
      {serverError ? <InfoBox tone="red" icon="alert" text={serverError} /> : null}
      <Button title="Simpan" onPress={simpan} loading={proses === 'simpan'} style={{ marginTop: 4 }} />
      {jam ? <Button title="Hapus jam ini" variant="danger" onPress={hapus} loading={proses === 'hapus'} style={{ marginTop: 12 }} /> : null}
    </FormShell>
  );
}

// ---------- Dokter: profil dokter ----------
function Sakelar({ aktif, onPress, teks }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: aktif }} accessibilityLabel={teks}
      style={[s.row, { gap: 12, paddingVertical: 10, marginBottom: 6 }]}>
      <Text style={[s.h3, { flex: 1 }]}>{teks}</Text>
      <View style={{ width: 48, height: 28, borderRadius: 14, padding: 3, backgroundColor: aktif ? C.green : C.border, alignItems: aktif ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.white }} />
      </View>
    </Pressable>
  );
}

export function ProfilDokterScreen({ navigation }) {
  const { auth, perbaruiUser } = useAuth();
  const u = auth.user;
  const [isi, setIsi] = useState({
    spesialisasi: u.spesialisasi || '',
    tempatPraktik: u.tempat_praktik || '',
    terimaKonsultasi: u.terima_konsultasi !== false,
    biayaKonsultasi: u.biaya_konsultasi ? String(u.biaya_konsultasi) : '',
    terimaHomeService: Boolean(u.terima_home_service),
    areaLayanan: u.area_layanan || '',
    biayaHomeService: u.biaya_home_service ? String(u.biaya_home_service) : '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setIsi((f) => ({ ...f, [k]: v }));

  async function simpan() {
    setServerError('');
    const e = {};
    // Kontrak 1.5.0: minimal 3 huruf (angka dan tanda baca tidak dihitung)
    if (hitungHuruf(isi.spesialisasi) < 3) e.spesialisasi = 'Isi spesialisasi minimal 3 huruf, misalnya Dokter umum.';
    if (isi.terimaHomeService) {
      if (isi.areaLayanan.trim().length < 3) e.areaLayanan = 'Isi kecamatan atau kota tempat kamu bisa berkunjung.';
      if (angkaRupiah(isi.biayaHomeService) <= 0) e.biayaHomeService = 'Isi biaya kunjungan rumah.';
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    setLoading(true);
    try {
      const hasil = await Api.updateDoctorProfile(auth.token, u.id, {
        spesialisasi: isi.spesialisasi.trim(),
        tempatPraktik: isi.tempatPraktik.trim(),
        biayaKonsultasi: angkaRupiah(isi.biayaKonsultasi),
        biayaHomeService: angkaRupiah(isi.biayaHomeService),
        areaLayanan: isi.areaLayanan.trim(),
        terimaKonsultasi: isi.terimaKonsultasi,
        terimaHomeService: isi.terimaHomeService,
      });
      await perbaruiUser(hasil);
      navigation.goBack();
    } catch (err) {
      if (err.fields) setErrors({ spesialisasi: err.fields.spesialisasi, areaLayanan: err.fields.area_layanan, biayaHomeService: err.fields.biaya_home_service });
      else setServerError(pesanUntukPengguna(err));
    } finally {
      setLoading(false);
    }
  }

  const contoh = {
    biaya_konsultasi: angkaRupiah(isi.biayaKonsultasi),
    biaya_home_service: angkaRupiah(isi.biayaHomeService),
  };
  return (
    <FormShell title="Profil Dokter" onBack={() => navigation.goBack()}>
      <Field label="Spesialisasi" icon="heart" value={isi.spesialisasi} onChangeText={set('spesialisasi')} error={errors.spesialisasi}
        placeholder="Contoh: Dokter umum" />
      <Field label="Tempat praktik" icon="puskesmas" value={isi.tempatPraktik} onChangeText={set('tempatPraktik')}
        placeholder="Nama klinik, faskes, atau praktik mandiri" />

      <Sakelar teks="Buka konsultasi" aktif={isi.terimaKonsultasi} onPress={() => set('terimaKonsultasi')(!isi.terimaKonsultasi)} />
      {isi.terimaKonsultasi ? (
        <Field label="Biaya konsultasi dalam rupiah" icon="file" value={isi.biayaKonsultasi} onChangeText={set('biayaKonsultasi')}
          keyboardType="number-pad" placeholder="Contoh: 50000"
          hint={`Tampil ke orang tua: ${teksBiayaDokter(contoh, 'konsultasi')}`} />
      ) : null}

      <Sakelar teks="Buka dokter ke rumah" aktif={isi.terimaHomeService} onPress={() => set('terimaHomeService')(!isi.terimaHomeService)} />
      {isi.terimaHomeService ? (
        <>
          <Field label="Area kunjungan" icon="map-pin" value={isi.areaLayanan} onChangeText={set('areaLayanan')} error={errors.areaLayanan}
            placeholder="Contoh: Coblong, Kota Bandung" />
          <Field label="Biaya kunjungan dalam rupiah" icon="file" value={isi.biayaHomeService} onChangeText={set('biayaHomeService')}
            error={errors.biayaHomeService} keyboardType="number-pad" placeholder="Contoh: 150000"
            hint="Biaya ini dipakai untuk pesanan baru. Pesanan lama tetap memakai biaya saat dipesan." />
        </>
      ) : null}
      <InfoBox icon="clock" text="Jam konsultasi dan jam dokter ke rumah diatur di menu Jam praktik." />
      {serverError ? <InfoBox tone="red" icon="alert" text={serverError} /> : null}
      <Button title="Simpan" onPress={simpan} loading={loading} />
      {!isi.terimaKonsultasi && !isi.terimaHomeService ? (
        <Empty icon="info" text="Kedua layanan ditutup. Orang tua tidak akan menemukanmu di daftar dokter." />
      ) : null}
    </FormShell>
  );
}
