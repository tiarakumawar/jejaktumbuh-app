// Tab Akun: data akun, ubah profil, ganti password, layanan yang terhubung, dan keluar.
// Isi menyesuaikan peran: orang tua, petugas fasilitas, atau dokter.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import { useAngkaNaik } from '../components/gerak';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Button, C, Card, F, Field, IconBox, InfoBox, Screen, TombolIkon, s, useIsiTab,
} from '../components/ui';
import { PasswordField } from './auth';
import appConfig from '../../app.json';

// Versi aplikasi diambil dari app.json, sama dengan versi APK
export const VERSI_APP = appConfig.expo.version;

export const NAMA_PERAN = { orang_tua: 'Orang tua', petugas: 'Petugas fasilitas', dokter: 'Dokter' };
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

// Statistik di bawah kartu profil: angka tebal (menghitung naik) dan label, bisa diketuk. Tanpa kotak berwarna.
function Statistik({ angka, label, onPress, ulang }) {
  const tampil = useAngkaNaik(angka, { ulang });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${angka} ${label}, buka`}
      style={({ pressed }) => [s.row, { flex: 1, justifyContent: 'center', gap: 6, paddingVertical: 12 }, pressed && { opacity: 0.6 }]}>
      <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 26, color: C.text }}>{tampil}</Text>
      <Text style={{ fontFamily: F.medium, fontSize: 13, color: C.muted }} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// Email atau telepon: satu baris kecil dengan ikon, rata kiri
function BarisKecil({ icon, children }) {
  return (
    <View style={[s.row, { gap: 6, marginTop: 4 }]}>
      <Icon name={icon} size={14} color={C.muted} />
      <Text style={[s.muted, { fontSize: 12, flexShrink: 1 }]} numberOfLines={1} ellipsizeMode="middle">{children}</Text>
    </View>
  );
}

export function AkunScreen({ navigation }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth, logout, role } = useAuth();
  const { terpilih } = useAnak();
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
        {/* Kartu profil mendatar: inisial di kiri; nama, peran, email, dan telepon di kanan (rata kiri) */}
        <View style={[{ backgroundColor: C.white, borderRadius: 28, marginBottom: 16 }, s.shadowCard]}>
          <View style={[s.row, { alignItems: 'flex-start', gap: 14, padding: 16, paddingRight: 52 }]}>
            <Avatar name={u.name || u.email} size={64} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontFamily: F.judul, fontSize: 19, lineHeight: 25, color: C.text }} numberOfLines={2}>{u.name || '-'}</Text>
              <View style={{ alignSelf: 'flex-start', marginTop: 4, backgroundColor: orangTua ? C.greenLight : C.blueLight, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 11, color: orangTua ? C.greenText : '#2563B8' }}>{NAMA_PERAN[role] || role}</Text>
              </View>
              <BarisKecil icon="mail">{u.email}</BarisKecil>
              {u.phone ? <BarisKecil icon="phone">{u.phone}</BarisKecil> : null}
              {role === 'petugas' ? <BarisKecil icon="puskesmas">{namaFasilitas || 'Memuat nama fasilitas...'}</BarisKecil> : null}
            </View>
          </View>
          <TombolIkon icon="edit" size={30} label="Ubah profil" warna={C.primaryLight} onPress={() => navigation.navigate('EditProfil')}
            style={{ position: 'absolute', right: 12, top: 12 }} />

          {orangTua ? (
            <View style={[s.row, { borderTopWidth: 1, borderTopColor: C.border, marginHorizontal: 16 }]}>
              <Statistik angka={jumlah.anak} label="Anak" ulang={fokusKe} onPress={() => navigation.navigate('Anakku')} />
              <View style={{ width: 1, height: 24, backgroundColor: C.border }} />
              <Statistik angka={jumlah.ukur} label="Pengukuran" ulang={fokusKe} onPress={bukaPengukuran} />
            </View>
          ) : null}
        </View>

        <Card style={{ padding: 10, borderRadius: 28 }}>
          <Menu icon="edit" tone="blue" label="Ubah profil" onPress={() => navigation.navigate('EditProfil')} />
          <Menu icon="lock" tone="orange" label="Ganti password" onPress={() => navigation.navigate('GantiPassword')} />
          {orangTua ? <Menu icon="baby" tone="green" label="Data anak" onPress={() => navigation.navigate('Anakku')} /> : null}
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
