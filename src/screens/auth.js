// Layar Masuk dan Daftar, dengan validasi form
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/icons';
import { AppBar, Button, C, F, Field, Screen, s } from '../components/ui';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Shell({ children }) {
  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// Kolom kata sandi dengan tombol lihat/sembunyikan
function PasswordField(props) {
  const [lihat, setLihat] = useState(false);
  return (
    <Field
      icon="lock"
      secureTextEntry={!lihat}
      autoCapitalize="none"
      right={(
        <Pressable onPress={() => setLihat((v) => !v)} hitSlop={10}
          accessibilityLabel={lihat ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}>
          <Icon name="eye" size={20} color={lihat ? C.primary : C.muted} />
        </Pressable>
      )}
      {...props}
    />
  );
}

function TautanBawah({ teks, aksi, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ marginTop: 20, alignItems: 'center' }}>
      <Text style={[s.muted, { fontSize: 13 }]}>
        {teks} <Text style={{ fontFamily: F.semibold, color: C.primary }}>{aksi}</Text>
      </Text>
    </Pressable>
  );
}

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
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
      setServerError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Shell>
      <View style={[{ backgroundColor: C.primary, borderRadius: 28, padding: 24, marginBottom: 20 }, s.shadowFloating]}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sprout" size={30} color={C.primary} />
        </View>
        <Text style={{ fontFamily: F.bold, fontSize: 26, color: C.white, marginTop: 14 }}>JejakTumbuh</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 13, lineHeight: 20, color: C.white, marginTop: 14 }}>
          Pantau tumbuh kembang anak dari balita sampai remaja, sesuai standar WHO.
        </Text>
      </View>
      <Text style={{ fontFamily: F.semibold, fontSize: 20, color: C.text }}>Selamat datang kembali</Text>
      <Text style={[s.muted, { fontSize: 13, marginTop: 4, marginBottom: 20 }]}>Masuk untuk melihat perkembangan si kecil.</Text>
      <Field label="Email" icon="mail" value={email} onChangeText={setEmail} error={errors.email}
        placeholder="nama@email.com" autoCapitalize="none" keyboardType="email-address" />
      <PasswordField label="Kata sandi" value={password} onChangeText={setPassword} error={errors.password}
        placeholder="Minimal 8 karakter" />
      {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 14 }]}>{serverError}</Text> : null}
      <Button title="Masuk" onPress={submit} loading={loading} />
      <TautanBawah teks="Belum punya akun?" aksi="Daftar" onPress={() => navigation.navigate('Register')} />
      <Text style={[s.small, { textAlign: 'center', marginTop: 24 }]}>
        Akun demo: demo@jejaktumbuh.id / demo12345
      </Text>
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
      setServerError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Shell>
      <AppBar title="Buat Akun" onBack={() => navigation.goBack()} />
      <Text style={[s.muted, { fontSize: 13, lineHeight: 20, marginBottom: 18 }]}>
        Lengkapi data di bawah untuk mulai mencatat pertumbuhan anak.
      </Text>
      <Field label="Nama orang tua" icon="user" value={form.name} onChangeText={set('name')} error={errors.name}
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
          width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center',
          backgroundColor: setuju ? C.primary : C.white, borderWidth: setuju ? 0 : 1.5, borderColor: C.border,
        }}>
          {setuju ? <Icon name="check" size={14} color={C.white} strokeWidth={2.5} /> : null}
        </View>
        <Text style={[s.muted, { flex: 1, lineHeight: 18 }]}>
          Saya setuju data anak disimpan untuk memantau pertumbuhannya.
        </Text>
      </Pressable>
      {errors.setuju ? <Text style={s.error}>{errors.setuju}</Text> : null}
      {serverError ? <Text style={[s.error, { marginTop: 12 }]}>{serverError}</Text> : null}
      <Button title="Daftar" onPress={submit} loading={loading} style={{ marginTop: 18 }} />
      <TautanBawah teks="Sudah punya akun?" aksi="Masuk" onPress={() => navigation.goBack()} />
    </Shell>
  );
}
