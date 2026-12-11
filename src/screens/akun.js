// Tab Akun: data akun, ubah profil, ganti password, layanan yang terhubung, dan keluar.
// Isi menyesuaikan peran: orang tua, petugas fasilitas, dokter, atau admin.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { MaskotHidup, useAngkaNaik } from '../components/gerak';
import { warnaInisial } from '../utils/profil';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { Icon } from '../components/icons';
import { PERILAKU_KEYBOARD } from '../components/lembarAksi';
import {
  AppBar, Avatar, Bulatan, Button, C, Card, F, Field, IconBox, InfoBox, Screen, TombolIkon, inisial, s, useIsiTab,
} from '../components/ui';
import { PasswordField } from './auth';
import appConfig from '../../app.json';

// Versi aplikasi diambil dari app.json, sama dengan versi APK
export const VERSI_APP = appConfig.expo.version;

export const NAMA_PERAN = { orang_tua: 'Orang tua', petugas: 'Petugas fasilitas', dokter: 'Dokter', admin: 'Admin' };
// Warna badge peran di kartu profil (latar, teks); kontras teks di atas 4,5
const WARNA_PERAN = {
  orang_tua: [C.greenLight, '#1B6B45'], petugas: [C.blueLight, '#1F4F8F'], dokter: [C.blueLight, '#1F4F8F'], admin: [C.orangeLight, '#9A4A0C'],
};
const TELEPON_RE = /^[0-9 +()-]*$/;

function Menu({ icon, label, onPress, buka, tone = 'primary', warna = C.text, panah = true }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, { gap: 16, padding: 8, borderRadius: 16 }, pressed && { backgroundColor: C.bg }]}>
      <IconBox name={icon} tone={tone} size={44} iconSize={22} radius={14} />
      <Text style={{ flex: 1, fontFamily: F.medium, fontSize: 14, color: warna }}>{label}</Text>
      {panah ? (
        <View style={{ transform: [{ rotate: buka ? '90deg' : '0deg' }] }}>
          <Icon name="chevron-right" size={20} color={C.muted} />
        </View>
      ) : null}
    </Pressable>
  );
}

// Nama fasilitas petugas (hanya ditampilkan, tidak bisa diubah dari aplikasi)
function useNamaFasilitas(facilityId) {
  const [nama, setNama] = useState('');
  useEffect(() => {
    if (!facilityId) return undefined;
    let aktif = true;
    Api.getFacility(facilityId).then((f) => aktif && setNama(f?.name || '')).catch(() => {});
    return () => { aktif = false; };
  }, [facilityId]);
  return nama;
}

// ---------- Kartu profil (gaya sama dengan kartu anak di Beranda) ----------
const KUNING_LEMBUT = '#FFF3C4';
const TEKS_KEDUA = '#4A4556'; // kontras 8,9 di atas kuning lembut
const MASKOT_AKUN = 110;
const MENGINTIP = 72; // bagian jerapah yang terlihat di atas kartu: kepala, senyum, dan tangan yang melambai

// Kotak statistik putih di bawah kartu, rata tengah: ikon di atas, angka besar (menghitung naik), label di bawah
function KotakStat({ icon, tone, angka, label, onPress, ulang }) {
  const tampil = useAngkaNaik(angka, { ulang });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${angka} ${label}, buka`}
      style={({ pressed }) => [s.shadowCard, {
        flex: 1, minHeight: 96, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 22, backgroundColor: C.white,
      }, pressed && { opacity: 0.8 }]}>
      <IconBox name={icon} tone={tone} size={32} iconSize={18} radius={11} />
      <Text style={{ fontFamily: F.judul, fontSize: 24, lineHeight: 30, color: C.text, marginTop: 4 }}>{tampil}</Text>
      <Text style={{ fontFamily: F.medium, fontSize: 13, color: TEKS_KEDUA }} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// Email dan telepon selalu di baris terpisah, masing-masing dengan ikon, rata tengah
function Kontak({ email, telepon, tambahan }) {
  const Item = ({ icon, teks }) => (
    <View style={[s.row, { gap: 6, maxWidth: '100%' }]}>
      <Icon name={icon} size={16} color={TEKS_KEDUA} />
      <Text style={{ flexShrink: 1, fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: TEKS_KEDUA }} numberOfLines={1}
        ellipsizeMode="middle">{teks}</Text>
    </View>
  );
  return (
    <View style={{ alignSelf: 'stretch', alignItems: 'center', marginTop: 8, gap: 4 }}>
      <Item icon="mail" teks={email} />
      {telepon ? <Item icon="phone" teks={telepon} /> : null}
      {tambahan ? <Item icon="puskesmas" teks={tambahan} /> : null}
    </View>
  );
}

// Baris "Anak-anakku" rata tengah: lingkaran berwarna penuh tema tiap anak, bisa digeser kalau banyak,
// diakhiri tombol tambah
function BarisAnak({ anak, temaUntuk, onBuka, onTambah }) {
  const Item = ({ bg, isi, nama, onPress, label, garis }) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [{ width: 64, alignItems: 'center' }, pressed && { opacity: 0.7 }]}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: bg, borderWidth: 2, borderColor: garis || C.white, alignItems: 'center', justifyContent: 'center' }}>
        {isi}
      </View>
      <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.text, marginTop: 4 }} numberOfLines={1}>{nama}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginTop: 18, alignSelf: 'stretch', alignItems: 'center' }}>
      <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.text, marginBottom: 8 }}>Anak-anakku</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ alignSelf: 'stretch' }}
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: 4 }}>
        {(anak || []).map((a) => {
          const warna = temaUntuk(a).cincin;
          return (
            <Item key={a.id} bg={warna} nama={a.name.split(' ')[0]} label={`Buka profil ${a.name}`} onPress={() => onBuka(a)}
              isi={<Text style={{ fontFamily: F.judul, fontSize: 20, color: warnaInisial(warna) }}>{inisial(a.name)}</Text>} />
          );
        })}
        <Item bg={C.white} garis={C.border} nama="Tambah" label="Tambah anak" onPress={onTambah} isi={<Icon name="plus" size={20} color={C.text} />} />
      </ScrollView>
    </View>
  );
}

export function AkunScreen({ navigation }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth, logout, role, statusAkun } = useAuth();
  const { anak, terpilih, temaUntuk } = useAnak();
  const u = auth.user;
  const orangTua = role === 'orang_tua';
  const [jumlah, setJumlah] = useState({ anak: '-', ukur: '-' });
  const [fokusKe, setFokusKe] = useState(0); // memutar ulang hitungan naik setiap layar dibuka
  const [tentang, setTentang] = useState(false);
  const namaFasilitas = useNamaFasilitas(role === 'petugas' ? u.facility_id : '');

  useFocusEffect(useCallback(() => {
    setFokusKe((n) => n + 1);
    if (!orangTua) return undefined;
    let aktif = true;
    Promise.all([Api.getChildren(auth.token), Api.countMeasurements(auth.token)])
      .then(([anak, ukur]) => aktif && setJumlah({ anak: anak.length, ukur }))
      .catch(() => {});
    return () => { aktif = false; };
  }, [auth.token, orangTua]));

  // Riwayat pengukuran ada per anak (detail anak); tanpa anak terpilih, buka daftar anak
  const bukaPengukuran = () => (terpilih ? navigation.navigate('AnakDetail', { child: terpilih }) : navigation.navigate('Anakku'));

  return (
    <Screen>
      <ScrollView contentContainerStyle={isiTab}>
        <Text style={[s.h1, { marginBottom: 16 }]}>Akun</Text>
        {/* Kartu profil: latar kuning lembut, jerapah mengintip dari tepi kanan atas (di belakang kartu) */}
        <View style={{ paddingTop: MENGINTIP, marginBottom: 12 }}>
          <MaskotHidup pose="halo" size={MASKOT_AKUN} miring={-4} aktif={fokusKe}
            style={{ position: 'absolute', top: 0, right: 22 }} />
          <View style={{ backgroundColor: KUNING_LEMBUT, borderRadius: 28, padding: 18, paddingTop: 22, overflow: 'hidden', alignItems: 'center' }}>
            <Bulatan size={150} color={C.primary} opacity={0.18} style={{ right: -50, top: -60 }} />
            <View style={{ borderWidth: 3, borderColor: C.white, borderRadius: 35 }}>
              <Avatar name={u.name || u.email} size={64} />
            </View>
            {/* Nama di tengah, pensil kecil di sampingnya (menggantikan tombol Ubah profil) */}
            <View style={[s.row, { justifyContent: 'center', gap: 6, marginTop: 10, maxWidth: '100%' }]}>
              <Text style={{ flexShrink: 1, fontFamily: F.judul, fontSize: 24, lineHeight: 30, color: C.text, textAlign: 'center' }} numberOfLines={2}>
                {u.name || '-'}
              </Text>
              <TombolIkon icon="edit" size={30} warna={C.white} label="Ubah profil" onPress={() => navigation.navigate('EditProfil')} />
            </View>
            <View style={{ marginTop: 6, backgroundColor: (WARNA_PERAN[role] || WARNA_PERAN.dokter)[0], borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 12, color: (WARNA_PERAN[role] || WARNA_PERAN.dokter)[1] }}>
                {NAMA_PERAN[role] || role}{statusAkun === 'menunggu' ? ' · menunggu verifikasi' : statusAkun === 'ditolak' ? ' · ditolak' : ''}
              </Text>
            </View>
            <Kontak email={u.email} telepon={u.phone}
              tambahan={role === 'petugas' ? (namaFasilitas || 'Memuat nama fasilitas...') : ''} />
            {orangTua ? (
              <BarisAnak anak={anak} temaUntuk={temaUntuk} onTambah={() => navigation.navigate('TambahAnak')}
                onBuka={(a) => navigation.navigate('AnakDetail', { child: a })} />
            ) : null}
          </View>
        </View>

        {orangTua ? (
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
            <KotakStat icon="baby" tone="blue" angka={jumlah.anak} label="Anak" ulang={fokusKe} onPress={() => navigation.navigate('Anakku')} />
            <KotakStat icon="ruler" tone="green" angka={jumlah.ukur} label="Pengukuran" ulang={fokusKe} onPress={bukaPengukuran} />
          </View>
        ) : null}

        <Card style={{ padding: 10, borderRadius: 28 }}>
          <Menu icon="edit" tone="blue" label="Ubah profil" onPress={() => navigation.navigate('EditProfil')} />
          <Menu icon="lock" tone="orange" label="Ganti password" onPress={() => navigation.navigate('GantiPassword')} />
          {orangTua ? <Menu icon="baby" tone="green" label="Data anak" onPress={() => navigation.navigate('Anakku')} /> : null}
          {/* Profil dokter dan jam praktik terbuka setelah akun dokter diverifikasi admin */}
          {role === 'dokter' && statusAkun === 'aktif' ? (
            <>
              <Menu icon="heart" tone="green" label="Profil dokter" onPress={() => navigation.navigate('ProfilDokter')} />
              <Menu icon="clock" tone="blue" label="Jam praktik" onPress={() => navigation.navigate('JamPraktik')} />
            </>
          ) : null}
          <Menu icon="info" tone="yellow" label="Tentang JejakTumbuh" buka={tentang} onPress={() => setTentang((v) => !v)} />
          {tentang ? (
            <View style={{ paddingHorizontal: 8, paddingBottom: 8, paddingTop: 4 }}>
              <Text style={[s.muted, { lineHeight: 18 }]}>
                Pemantauan tumbuh kembang anak usia 0 sampai 18 tahun. Status gizi dihitung dengan standar WHO
                dan Permenkes No. 2 Tahun 2020.
              </Text>
              <Text style={[s.small, { marginTop: 10 }]}>Versi aplikasi</Text>
              <Text style={[s.body, { fontSize: 12, lineHeight: 18 }]}>{VERSI_APP}</Text>
              <Text style={[s.small, { marginTop: 6 }]}>JejakTumbuh API</Text>
              <Text style={[s.body, { fontSize: 12, lineHeight: 18 }]}>{Api.API_URL}</Text>
              {Api.MITRA.filter((m) => m.baseUrl).map((m) => (
                <View key={m.key} style={{ marginTop: 6 }}>
                  <Text style={s.small}>{m.nama}</Text>
                  <Text style={[s.body, { fontSize: 12, lineHeight: 18 }]}>{m.baseUrl + m.path}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <Menu icon="logout" tone="red" label="Keluar" warna={C.danger} panah={false} onPress={logout} />
        </Card>

        <Text style={[s.small, { textAlign: 'center', marginTop: 4 }]}>JejakTumbuh versi {VERSI_APP}</Text>
      </ScrollView>
    </Screen>
  );
}

function FormShell({ title, navigation, children }) {
  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={PERILAKU_KEYBOARD}>
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
          <AppBar title={title} onBack={() => navigation.goBack()} />
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// ---------- Ubah profil: nama, telepon, alamat ----------
export function EditProfilScreen({ navigation }) {
  const { auth, perbaruiUser, role } = useAuth();
  const u = auth.user;
  const [form, setForm] = useState({ name: u.name || '', phone: u.phone || '', address: u.address || '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Nama minimal 2 huruf.';
    if (!TELEPON_RE.test(form.phone.trim())) e.phone = 'Nomor telepon hanya boleh berisi angka, spasi, +, -, dan tanda kurung.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await Api.updateProfile(auth.token, u.id, {
        name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(),
      });
      await perbaruiUser(res || form);
      Alert.alert('Tersimpan', 'Profil kamu sudah diperbarui.');
      navigation.goBack();
    } catch (e) {
      if (e.fields) setErrors(e.fields);
      else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <FormShell title="Ubah Profil" navigation={navigation}>
      <Field label="Nama" icon="user" value={form.name} onChangeText={set('name')} error={errors.name} placeholder="Nama lengkap" />
      <Field label="Email" icon="mail" value={u.email} editable={false} hint="Email tidak bisa diganti dari aplikasi." />
      <Field label="Nomor telepon (boleh kosong)" icon="phone" value={form.phone} onChangeText={set('phone')} error={errors.phone}
        placeholder="0812-3456-789" keyboardType="phone-pad" />
      <Field label="Alamat (boleh kosong)" icon="map-pin" value={form.address} onChangeText={set('address')} error={errors.address}
        placeholder="Jl. Contoh No. 1, Bandung" multiline maxLength={500}
        hint={role === 'orang_tua' ? 'Dipakai sebagai alamat bawaan saat memesan home service.' : undefined} />
      {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{serverError}</Text> : null}
      <Button title="Simpan" onPress={simpan} loading={loading} />
    </FormShell>
  );
}

// ---------- Ganti password ----------
export function GantiPasswordScreen({ navigation }) {
  const { gantiPassword } = useAuth();
  const [form, setForm] = useState({ lama: '', baru: '', ulang: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  function validate() {
    const e = {};
    if (!form.lama) e.lama = 'Isi password lama.';
    if (form.baru.length < 8) e.baru = 'Password baru minimal 8 karakter.';
    else if (form.baru === form.lama) e.baru = 'Password baru harus berbeda dari password lama.';
    if (form.ulang !== form.baru) e.ulang = 'Konfirmasi password tidak sama.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      // Setelah berhasil, AuthContext langsung masuk lagi dengan password baru
      await gantiPassword({ oldPassword: form.lama, password: form.baru });
      Alert.alert('Berhasil', 'Password kamu sudah diganti.');
      navigation.goBack();
    } catch (e) {
      if (e.fields) setErrors({ lama: e.fields.oldPassword, baru: e.fields.password, ulang: e.fields.passwordConfirm });
      else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <FormShell title="Ganti Password" navigation={navigation}>
      <PasswordField label="Password lama" value={form.lama} onChangeText={set('lama')} error={errors.lama} placeholder="Password saat ini" />
      <PasswordField label="Password baru" value={form.baru} onChangeText={set('baru')} error={errors.baru} placeholder="Minimal 8 karakter" />
      <PasswordField label="Ulangi password baru" value={form.ulang} onChangeText={set('ulang')} error={errors.ulang} placeholder="Ketik ulang password baru" />
      <InfoBox text="Setelah password diganti, kamu tetap masuk dengan password baru." />
      {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{serverError}</Text> : null}
      <Button title="Ganti Password" onPress={simpan} loading={loading} />
    </FormShell>
  );
}
