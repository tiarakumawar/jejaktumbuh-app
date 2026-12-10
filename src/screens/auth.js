// Layar Masuk dan Daftar, dengan validasi form
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksAjakMasuk } from '../utils/menu';
import { Icon } from '../components/icons';
import { AppBar, Bubble, Button, C, Card, Dekor, F, Field, InfoBox, Maskot, Screen, s } from '../components/ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Shell({ children, hiasan }) {
  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
          {hiasan}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// Kolom kata sandi dengan tombol lihat/sembunyikan
export function PasswordField(props) {
  const [lihat, setLihat] = useState(false);
  return (
    <Field
      icon="lock"
      secureTextEntry={!lihat}
      autoCapitalize="none"
      right={(
        <Pressable onPress={() => setLihat((v) => !v)} hitSlop={10}
          accessibilityLabel={lihat ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}>
          <Icon name="eye" size={20} color={lihat ? C.accent : C.muted} />
        </Pressable>
      )}
      {...props}
    />
  );
}

function TautanBawah({ teks, aksi, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ marginTop: 24, alignItems: 'center' }} hitSlop={8}>
      <Text style={[s.muted, { fontSize: 13 }]}>
        {teks} <Text style={{ fontFamily: F.semibold, color: C.accent }}>{aksi}</Text>
      </Text>
    </Pressable>
  );
}

// Latar atas layar Masuk: lingkaran peach, hijau, biru, dan bintang (frame 01 Masuk)
function HiasanMasuk() {
  return (
    <View style={{ position: 'absolute', top: -12, left: 0, right: 0, height: 340 }} pointerEvents="none">
      <Dekor nama="masuk-lingkaran-besar" width={510} height={420} style={{ left: -80, top: -90 }} />
      <Dekor nama="masuk-lingkaran-hijau" width={180} height={180} style={{ right: -40, top: 40 }} />
      <Dekor nama="masuk-lingkaran-biru" width={120} height={120} style={{ left: -70, top: 220 }} />
      <Dekor nama="bintang-oranye" width={26} height={26} style={{ left: 36, top: 92 }} />
      <Dekor nama="bintang-pink" width={18} height={18} style={{ right: 32, top: 210 }} />
      <Dekor nama="bintang-hijau" width={14} height={14} style={{ right: 56, top: 70 }} />
    </View>
  );
}

export function LoginScreen({ navigation }) {
  const { login, pesanKeluar } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (!email.trim()) e.email = 'Email wajib diisi.';
    else if (!EMAIL_RE.test(email.trim())) e.email = 'Format email tidak valid.';
    if (!password) e.password = 'Kata sandi wajib diisi.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (e) {
      if (e.fields) setErrors({ email: e.fields.identity || e.fields.email, password: e.fields.password });
      else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Shell hiasan={<HiasanMasuk />}>
      {navigation.canGoBack() ? <AppBar title="" onBack={() => navigation.goBack()} /> : null}
      <View style={{ alignItems: 'center', paddingTop: navigation.canGoBack() ? 0 : 14 }}>
        <Maskot pose="halo" size={140} />
        <Text style={{ fontFamily: F.judul, fontSize: 36, color: C.text, marginTop: 4 }}>JejakTumbuh</Text>
        <Text style={[s.muted, { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 6 }]}>
          Catat tumbuh kembang si kecil,{'\n'}biar tumbuhnya makin ceria!
        </Text>
      </View>
      {pesanKeluar ? <InfoBox tone="orange" icon="alert" text={pesanKeluar} style={{ marginTop: 20, marginBottom: -8 }} /> : null}
      <Card style={{ borderRadius: 28, padding: 22, marginTop: 28, marginBottom: 24 }}>
        <Text style={{ fontFamily: F.judulSemi, fontSize: 20, color: C.text, marginBottom: 18 }}>Selamat datang kembali 👋</Text>
        <Field soft label="Email" icon="mail" value={email} onChangeText={setEmail} error={errors.email}
          placeholder="nama@email.com" autoCapitalize="none" keyboardType="email-address" />
        <PasswordField soft label="Kata sandi" value={password} onChangeText={setPassword} error={errors.password}
          placeholder="Minimal 8 karakter" style={{ marginBottom: 4 }} />
        {serverError ? <Text style={[s.error, { marginTop: 8 }]}>{serverError}</Text> : null}
      </Card>
      <Button title="Masuk  →" onPress={submit} loading={loading} />
      <TautanBawah teks="Belum punya akun?" aksi="Daftar dulu" onPress={() => navigation.navigate('Register')} />
      <TautanBawah teks="Mau lihat-lihat dulu?" aksi="Lanjut tanpa masuk" onPress={() => navigation.navigate('BerandaTamu')} />
    </Shell>
  );
}

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [setuju, setSetuju] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Nama minimal 2 huruf.';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Format email tidak valid.';
    if (form.password.length < 8) e.password = 'Kata sandi minimal 8 karakter.';
    if (form.confirm !== form.password) e.confirm = 'Konfirmasi kata sandi tidak sama.';
    if (!setuju) e.setuju = 'Centang persetujuan untuk melanjutkan.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password });
    } catch (e) {
      if (e.fields) {
        const f = e.fields;
        setErrors({ name: f.name, email: f.email, password: f.password, confirm: f.passwordConfirm });
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Shell hiasan={<Dekor nama="daftar-lingkaran" width={220} height={220} style={{ right: -40, top: -60 }} />}>
      <AppBar title="Buat Akun" onBack={() => navigation.goBack()} />
      <Text style={[s.muted, { fontSize: 13, lineHeight: 20, marginBottom: 18 }]}>
        Isi data di bawah, biar kami bisa bantu pantau tumbuh kembang si kecil.
      </Text>
      <Field label="Nama lengkap" icon="user" value={form.name} onChangeText={set('name')} error={errors.name}
        placeholder="Nama lengkap" />
      <Field label="Email" icon="mail" value={form.email} onChangeText={set('email')} error={errors.email}
        placeholder="nama@email.com" autoCapitalize="none" keyboardType="email-address" />
      <PasswordField label="Kata sandi" value={form.password} onChangeText={set('password')} error={errors.password}
        placeholder="Minimal 8 karakter" />
      <PasswordField label="Ulangi kata sandi" value={form.confirm} onChangeText={set('confirm')} error={errors.confirm}
        placeholder="Ketik ulang kata sandi" />
      <Pressable onPress={() => setSetuju((v) => !v)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}
        accessibilityRole="checkbox" accessibilityState={{ checked: setuju }}>
        <View style={{
          width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
          backgroundColor: setuju ? C.primary : C.white, borderWidth: setuju ? 0 : 1.5, borderColor: C.border,
        }}>
          {setuju ? <Icon name="check" size={18} color={C.text} /> : null}
        </View>
        <Text style={[s.muted, { flex: 1, lineHeight: 18 }]}>
          Saya setuju data anak disimpan untuk keperluan pemantauan tumbuh kembang.
        </Text>
      </Pressable>
      {errors.setuju ? <Text style={s.error}>{errors.setuju}</Text> : null}
      {serverError ? <Text style={[s.error, { marginTop: 12 }]}>{serverError}</Text> : null}
      <View style={[s.row, { gap: 6, marginTop: 24, marginBottom: 24 }]}>
        <Maskot pose="halo" size={76} />
        <Bubble text="Yuk mulai catat! 🌱" />
      </View>
      <Button title="Daftar" onPress={submit} loading={loading} />
      <TautanBawah teks="Sudah punya akun?" aksi="Masuk" onPress={() => navigation.navigate('Login')} />
    </Shell>
  );
}

// Fitur yang butuh akun dibuka oleh tamu: tampilkan ajakan masuk, bukan pesan error.
// Didaftarkan di App.js dengan nama layar yang sama dengan layar aslinya (lihat FITUR_BUTUH_AKUN).
export function AjakMasukScreen({ navigation, route }) {
  return (
    <Shell>
      <AppBar title="Masuk dulu, yuk" onBack={() => navigation.goBack()} />
      <View style={{ alignItems: 'center', marginTop: 12 }}>
        <Maskot pose="halo" size={130} />
        <Text style={[s.h2, { textAlign: 'center', marginTop: 12 }]}>Fitur ini butuh akun</Text>
        <Text style={[s.body, { textAlign: 'center', color: C.muted, marginTop: 8, marginBottom: 24 }]}>
          {teksAjakMasuk(route.name)}
        </Text>
      </View>
      <Button title="Masuk" onPress={() => navigation.navigate('Login')} style={{ marginBottom: 12 }} />
      <Button title="Daftar Akun Baru" variant="secondary" onPress={() => navigation.navigate('Register')} />
    </Shell>
  );
}
