// Layar Masuk dan Daftar, dengan validasi form
import React, { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksAjakMasuk } from '../utils/menu';
import { Icon } from '../components/icons';
import { PERILAKU_KEYBOARD } from '../components/lembarAksi';
import { AppBar, Bubble, Button, C, Card, Chip, Dekor, F, Field, IconBox, InfoBox, Loading, Maskot, Screen, s, useIsiTab } from '../components/ui';
import { KolomFasilitas } from '../components/pilihFasilitas';
import { MaskotHidup } from '../components/gerak';
import {
  LAINNYA, PERAN_DAFTAR, PILIHAN_SPESIALISASI, bodyDaftar, statusAkun, teksStatusAkun, validasiPeran,
} from '../utils/akunPeran';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Shell({ children, hiasan }) {
  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={PERILAKU_KEYBOARD}>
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

// Kotak centang kecil (persetujuan dan pilihan layanan dokter)
function Centang({ aktif, onPress, teks }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 12 }}
      accessibilityRole="checkbox" accessibilityState={{ checked: aktif }} accessibilityLabel={teks}>
      <View style={{
        width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
        backgroundColor: aktif ? C.primary : C.white, borderWidth: aktif ? 0 : 1.5, borderColor: C.border,
      }}>
        {aktif ? <Icon name="check" size={18} color={C.text} /> : null}
      </View>
      <Text style={[s.muted, { flex: 1, lineHeight: 20, color: C.text }]}>{teks}</Text>
    </Pressable>
  );
}

// Kartu pilihan peran saat daftar
function PilihPeran({ value, onChange }) {
  return (
    <View style={{ gap: 10, marginBottom: 18 }} accessibilityRole="radiogroup">
      {PERAN_DAFTAR.map((p) => {
        const aktif = value === p.kode;
        return (
          <Pressable key={p.kode} onPress={() => onChange(p.kode)} accessibilityRole="radio" accessibilityState={{ selected: aktif }}
            style={({ pressed }) => [s.row, {
              gap: 12, padding: 12, borderRadius: 20, borderWidth: 2,
              borderColor: aktif ? C.primary : C.border, backgroundColor: aktif ? C.primaryLight : C.white,
            }, pressed && { opacity: 0.85 }]}>
            <IconBox name={p.icon} tone={aktif ? 'yellow' : 'blue'} size={42} iconSize={20} radius={14} />
            <View style={{ flex: 1 }}>
              <Text style={s.h3}>{p.judul}</Text>
              <Text style={s.small}>{p.teks}</Text>
            </View>
            <View style={{
              width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: aktif ? C.text : C.border,
              alignItems: 'center', justifyContent: 'center',
            }}>
              {aktif ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.text }} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [peran, setPeran] = useState('orang_tua');
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  // Isian khusus dokter dan petugas (lihat utils/akunPeran.js)
  const [isian, setIsian] = useState({
    fasilitas: null, spesialisasiPilihan: '', spesialisasiLain: '', tempatPraktik: '', terimaKonsultasi: true, biayaKonsultasi: '',
    terimaHomeService: false, areaLayanan: '', biayaHomeService: '',
  });
  const [setuju, setSetuju] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const setI = (k) => (v) => setIsian((f) => ({ ...f, [k]: v }));

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Nama minimal 2 huruf.';
    if (!EMAIL_RE.test(form.email.trim())) e.email = 'Format email tidak valid.';
    if (form.password.length < 8) e.password = 'Kata sandi minimal 8 karakter.';
    if (form.confirm !== form.password) e.confirm = 'Konfirmasi kata sandi tidak sama.';
    if (!setuju) e.setuju = 'Centang persetujuan untuk melanjutkan.';
    Object.assign(e, validasiPeran(peran, isian));
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await register(bodyDaftar(peran, { name: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password }, isian));
    } catch (e) {
      if (e.fields) {
        const f = e.fields;
        setErrors({
          name: f.name, email: f.email, password: f.password, confirm: f.passwordConfirm, fasilitas: f.facility_id,
          spesialisasi: f.spesialisasi, areaLayanan: f.area_layanan, biayaHomeService: f.biaya_home_service,
        });
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const persetujuan = peran === 'orang_tua'
    ? 'Saya setuju data anak disimpan untuk keperluan pemantauan tumbuh kembang.'
    : 'Saya setuju data akun diperiksa admin JejakTumbuh sebelum dipakai.';

  return (
    <Shell hiasan={<Dekor nama="daftar-lingkaran" width={220} height={220} style={{ right: -40, top: -60 }} />}>
      <AppBar title="Buat Akun" onBack={() => navigation.goBack()} />
      <Text style={[s.muted, { fontSize: 13, lineHeight: 20, marginBottom: 14 }]}>
        Daftar sebagai siapa?
      </Text>
      <PilihPeran value={peran} onChange={(p) => { setPeran(p); setErrors({}); }} />
      <Field label="Nama lengkap" icon="user" value={form.name} onChangeText={set('name')} error={errors.name}
        placeholder={peran === 'dokter' ? 'Contoh: dr. Andi Pratama' : 'Nama lengkap'} />
      <Field label="Email" icon="mail" value={form.email} onChangeText={set('email')} error={errors.email}
        placeholder="nama@email.com" autoCapitalize="none" keyboardType="email-address" />
      <PasswordField label="Kata sandi" value={form.password} onChangeText={set('password')} error={errors.password}
        placeholder="Minimal 8 karakter" />
      <PasswordField label="Ulangi kata sandi" value={form.confirm} onChangeText={set('confirm')} error={errors.confirm}
        placeholder="Ketik ulang kata sandi" />

      {peran === 'petugas' ? (
        <KolomFasilitas label="Faskes tempat bertugas" value={isian.fasilitas} onChange={setI('fasilitas')} bolehKosong={false}
          error={errors.fasilitas} placeholder="Pilih faskes" />
      ) : null}

      {peran === 'dokter' ? (
        <>
          {/* Spesialisasi wajib (kontrak 1.5.0, minimal 3 huruf): pilih chip, "Lainnya" membuka isian teks */}
          <Text style={s.label}>Spesialisasi</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: errors.spesialisasi && isian.spesialisasiPilihan !== LAINNYA ? 4 : 16 }}>
            {PILIHAN_SPESIALISASI.map((p) => (
              <Chip besar key={p} label={p} active={isian.spesialisasiPilihan === p}
                onPress={() => { setI('spesialisasiPilihan')(p); setErrors((e) => ({ ...e, spesialisasi: undefined })); }} />
            ))}
          </View>
          {isian.spesialisasiPilihan === LAINNYA ? (
            <Field label="Tulis spesialisasimu" icon="heart" value={isian.spesialisasiLain} error={errors.spesialisasi}
              onChangeText={(x) => { setI('spesialisasiLain')(x); setErrors((e) => ({ ...e, spesialisasi: undefined })); }}
              placeholder="Contoh: Spesialis tumbuh kembang anak" maxLength={100} />
          ) : errors.spesialisasi ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{errors.spesialisasi}</Text> : null}
          <Field label="Tempat praktik (boleh kosong)" icon="puskesmas" value={isian.tempatPraktik} onChangeText={setI('tempatPraktik')}
            placeholder="Nama klinik, faskes, atau praktik mandiri" />
          <Text style={s.label}>Layanan yang kamu buka</Text>
          <Centang aktif={isian.terimaKonsultasi} onPress={() => setI('terimaKonsultasi')(!isian.terimaKonsultasi)} teks="Konsultasi lewat pesan" />
          {isian.terimaKonsultasi ? (
            <Field label="Biaya konsultasi dalam rupiah (boleh kosong)" icon="file" value={isian.biayaKonsultasi}
              onChangeText={setI('biayaKonsultasi')} keyboardType="number-pad" placeholder="Contoh: 50000"
              hint="Kosong berarti tampil sebagai Biaya belum dicantumkan." />
          ) : null}
          <Centang aktif={isian.terimaHomeService} onPress={() => setI('terimaHomeService')(!isian.terimaHomeService)} teks="Dokter ke rumah" />
          {isian.terimaHomeService ? (
            <>
              <Field label="Area kunjungan" icon="map-pin" value={isian.areaLayanan} onChangeText={setI('areaLayanan')}
                error={errors.areaLayanan} placeholder="Contoh: Coblong, Kota Bandung" />
              <Field label="Biaya kunjungan dalam rupiah" icon="file" value={isian.biayaHomeService} onChangeText={setI('biayaHomeService')}
                error={errors.biayaHomeService} keyboardType="number-pad" placeholder="Contoh: 150000" />
            </>
          ) : null}
          {errors.layanan ? <Text style={[s.error, { marginTop: -6, marginBottom: 12 }]}>{errors.layanan}</Text> : null}
        </>
      ) : null}

      <Centang aktif={setuju} onPress={() => setSetuju((v) => !v)} teks={persetujuan} />
      {errors.setuju ? <Text style={[s.error, { marginTop: -6 }]}>{errors.setuju}</Text> : null}
      {serverError ? <Text style={[s.error, { marginTop: 12 }]}>{serverError}</Text> : null}
      {peran === 'orang_tua' ? (
        <View style={[s.row, { gap: 6, marginTop: 24, marginBottom: 24 }]}>
          <Maskot pose="halo" size={76} />
          <Bubble text="Yuk mulai catat! 🌱" />
        </View>
      ) : (
        // Peringatan mencolok khusus dokter dan petugas, tepat di atas tombol Daftar (tombol tetap aktif)
        <View accessibilityRole="alert" style={[s.row, {
          gap: 12, alignItems: 'flex-start', marginTop: 20, marginBottom: 20, padding: 16, borderRadius: 20,
          backgroundColor: '#FFE1A8', borderWidth: 2, borderColor: C.primary,
        }]}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="alert" size={20} color={C.white} />
          </View>
          <Text style={{ flex: 1, fontFamily: F.bold, fontSize: 14, lineHeight: 20, color: '#5A3200' }}>
            Akun dokter dan petugas faskes harus diperiksa admin dulu. Kamu baru bisa memakai fitur peranmu setelah akun disetujui.
          </Text>
        </View>
      )}
      <Button title="Daftar" onPress={submit} loading={loading} />
      <TautanBawah teks="Sudah punya akun?" aksi="Masuk" onPress={() => navigation.navigate('Login')} />
    </Shell>
  );
}

// Layar status untuk dokter dan petugas yang belum aktif (menggantikan tab peran sampai akun disetujui)
export function StatusAkunScreen() {
  const { auth, segarkanAkun, logout } = useAuth();
  const isiTab = useIsiTab();
  const [cek, setCek] = useState(false);
  const [pesan, setPesan] = useState('');
  const t = teksStatusAkun(auth?.user);
  if (!t) return <Screen><Loading /></Screen>;
  async function cekLagi() {
    setCek(true);
    setPesan('');
    try {
      const u = await segarkanAkun();
      if (u && statusAkun(u) !== 'aktif') setPesan(u.status_akun === 'ditolak' ? '' : 'Akun masih dalam pemeriksaan. Coba cek lagi nanti.');
    } catch (e) {
      setPesan(pesanUntukPengguna(e));
    } finally {
      setCek(false);
    }
  }
  const ditolak = statusAkun(auth?.user) === 'ditolak';
  return (
    <Screen>
      <ScrollView contentContainerStyle={[s.content, isiTab, { flexGrow: 1, justifyContent: 'center' }]}>
        <View style={{ alignItems: 'center' }}>
          <MaskotHidup pose={t.pose} size={140} />
          <Text style={[s.h1, { textAlign: 'center', marginTop: 12 }]}>{t.judul}</Text>
          <Text style={[s.muted, { textAlign: 'center', fontSize: 15, lineHeight: 22, marginTop: 8, color: C.text }]}>{t.teks}</Text>
        </View>
        {ditolak ? (
          <InfoBox tone="orange" icon="alert" style={{ marginTop: 18 }}
            text="Kalau datamu sudah diperbaiki, hubungi admin JejakTumbuh atau daftar ulang dengan email lain." />
        ) : (
          <InfoBox icon="info" style={{ marginTop: 18 }}
            text="Sambil menunggu, kamu bisa melengkapi profil di tab Akun." />
        )}
        {pesan ? <Text style={[s.muted, { textAlign: 'center', marginTop: 12, color: C.text }]}>{pesan}</Text> : null}
        <Button title="Cek lagi" onPress={cekLagi} loading={cek} style={{ marginTop: 18 }} />
        <Button title="Keluar" variant="danger" onPress={logout} style={{ marginTop: 12 }} />
      </ScrollView>
    </Screen>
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
