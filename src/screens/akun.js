// Tab Akun: data akun, ubah profil, ganti password, layanan yang terhubung, dan keluar.
// Isi menyesuaikan peran: orang tua, petugas fasilitas, atau dokter.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useAnak } from '../context/AnakContext';
import Svg, { Path } from 'react-native-svg';
import { useAngkaNaik } from '../components/gerak';
import { kontakSatuBaris } from '../utils/profil';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Button, C, Card, Chip, F, Field, IconBox, InfoBox, Maskot, Screen, TombolIkon, s, useIsiTab,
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

// Latar kartu profil: SATU warna pastel lembut di bagian atas dengan tepi bawah melengkung halus
const TINGGI_LATAR = 84;
function LatarProfil() {
  return (
    <Svg pointerEvents="none" width="100%" height={TINGGI_LATAR} viewBox={`0 0 100 ${TINGGI_LATAR}`} preserveAspectRatio="none"
      style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
      <Path d={`M0 0 H100 V${TINGGI_LATAR - 22} Q50 ${TINGGI_LATAR + 6} 0 ${TINGGI_LATAR - 22} Z`} fill={C.primaryLight} />
    </Svg>
  );
}

// Kotak statistik ringkas (sekitar 64 px): ikon kecil, angka (menghitung naik), dan label dalam satu baris
function KotakStat({ icon, angka, label, bg, warna, onPress, ulang }) {
  const tampil = useAngkaNaik(angka, { ulang });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${angka} ${label}, buka`}
      style={({ pressed }) => [s.row, {
        flex: 1, height: 64, justifyContent: 'center', gap: 8, paddingHorizontal: 10, borderRadius: 18, backgroundColor: bg,
      }, pressed && { opacity: 0.8 }]}>
      <Icon name={icon} size={18} color={warna} />
      <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 26, color: warna }}>{tampil}</Text>
      <Text style={{ fontFamily: F.medium, fontSize: 12, color: warna, flexShrink: 1 }} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// Email dan telepon rata tengah: satu baris dipisah titik kalau muat, kalau tidak telepon di baris kedua
function BarisKontak({ email, telepon }) {
  const [lebar, setLebar] = useState(0);
  const satu = !lebar || kontakSatuBaris(email, telepon, lebar);
  const Email = (
    <View style={[s.row, { gap: 4, flexShrink: 1, minWidth: 0 }]}>
      <Icon name="mail" size={14} color={C.muted} />
      <Text style={[s.muted, { fontSize: 12, flexShrink: 1 }]} numberOfLines={1} ellipsizeMode="middle">{email}</Text>
    </View>
  );
  const Telepon = telepon ? (
    <View style={[s.row, { gap: 4 }]}>
      <Icon name="phone" size={14} color={C.muted} />
      <Text style={[s.muted, { fontSize: 12 }]} numberOfLines={1}>{telepon}</Text>
    </View>
  ) : null;
  return (
    <View onLayout={(e) => setLebar(Math.floor(e.nativeEvent.layout.width))} style={{ alignSelf: 'stretch', alignItems: 'center', marginTop: 4, paddingHorizontal: 16 }}>
      {satu ? (
        <View style={[s.row, { justifyContent: 'center', maxWidth: '100%' }]}>
          {Email}
          {Telepon ? <Text style={[s.muted, { marginHorizontal: 6 }]}>·</Text> : null}
          {Telepon}
        </View>
      ) : (
        <>
          <View style={[s.row, { justifyContent: 'center', maxWidth: '100%' }]}>{Email}</View>
          <View style={{ marginTop: 2 }}>{Telepon}</View>
        </>
      )}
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
        <View style={[{ backgroundColor: C.white, borderRadius: 28, marginBottom: 16, overflow: 'hidden', paddingBottom: 18, alignItems: 'center' }, s.shadowCard]}>
          <LatarProfil />
          <TombolIkon icon="edit" size={30} label="Ubah profil" warna={C.white} onPress={() => navigation.navigate('EditProfil')}
            style={{ position: 'absolute', right: 12, top: 12 }} />

          {/* Lingkaran inisial sedikit menumpang ke tepi bawah latar */}
          <View style={{
            marginTop: 40, borderWidth: 3, borderColor: C.white, borderRadius: 39, backgroundColor: C.white,
            shadowColor: '#8C6633', shadowOpacity: 0.16, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10, elevation: 5,
          }}>
            <Avatar name={u.name || u.email} size={72} />
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 8, rowGap: 4, marginTop: 12, paddingHorizontal: 16 }}>
            <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 28, color: C.text, textAlign: 'center', flexShrink: 1 }} numberOfLines={2}>
              {u.name || '-'}
            </Text>
            <View style={{ backgroundColor: orangTua ? C.greenLight : C.blueLight, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 10, color: orangTua ? C.greenText : '#2563B8' }}>{NAMA_PERAN[role] || role}</Text>
            </View>
          </View>
          <BarisKontak email={u.email} telepon={u.phone} />
          {role === 'petugas' ? (
            <Text style={[s.muted, { fontSize: 12, marginTop: 4, textAlign: 'center', paddingHorizontal: 16 }]} numberOfLines={2}>
              {namaFasilitas || 'Memuat nama fasilitas...'}
            </Text>
          ) : null}

          {orangTua ? (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, alignSelf: 'stretch', paddingHorizontal: 16 }}>
              <KotakStat icon="baby" angka={jumlah.anak} label="Anak" bg={C.blueLight} warna="#2563B8" ulang={fokusKe}
                onPress={() => navigation.navigate('Anakku')} />
              <KotakStat icon="ruler" angka={jumlah.ukur} label="Pengukuran" bg={C.greenLight} warna={C.greenText} ulang={fokusKe}
                onPress={bukaPengukuran} />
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
