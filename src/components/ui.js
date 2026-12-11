// Komponen tampilan yang dipakai ulang di banyak layar.
// Warna, huruf, dan ukuran mengikuti desain Figma "JejakTumbuh v2 (Fun)" (frame Komponen v2).
import React from 'react';
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { Icon } from './icons';
import { DEKOR } from './aset';
import { SEMUA_POSE } from './maskotPose';
import { Ilustrasi, LatarGumpalan } from './ilustrasi';
import { TekanMemantul, gayaMuncul, useMunculBergantian } from './gerak';
import { labelBadge } from '../utils/ringkasan';

export const C = {
  primary: '#FFB938',      // kuning: tombol utama, tab aktif, chip aktif
  primaryDark: '#E8971A',  // bayangan tombol utama
  primaryLight: '#FFF0C9', // kuning muda: kotak info, kartu jadwal
  accent: '#F08A1C',       // oranye: tautan "Lihat semua", "Lupa kata sandi?"
  text: '#2B2A35',
  muted: '#7A7486',
  border: '#F0E3CF',
  bg: '#FFF8EE',           // krem: latar aplikasi dan kolom isian di kartu
  white: '#FFFFFF',
  green: '#2FA56B',
  greenText: '#258A5A',
  greenLight: '#CDEFD9',
  greenCard: '#4CC38A',    // kartu anak di Beranda dan Profil Anak
  blue: '#3B82E0',
  blueLight: '#D6E9FF',
  orange: '#E37A1F',
  orangeLight: '#FFE1C7',
  danger: '#D9506A',       // merah muda tua: ikon gigi, avatar, label "Gula tinggi"
  dangerLight: '#FFD6DE',
  dangerBtn: '#FFE4E4',    // tombol Keluar
  dangerBtnText: '#D9434B',
  infoText: '#7A4B12',     // teks di kotak info kuning
};

// Fredoka untuk judul, Poppins untuk isi. Keduanya dimuat di App.js
export const F = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  judul: 'Fredoka_700Bold',
  judulSemi: 'Fredoka_600SemiBold',
};

// Pasangan warna latar + warna isi untuk chip, kotak ikon, dan kotak info.
// "primary" dipertahankan sebagai nada informasi (biru) supaya pemanggil lama tetap jalan.
export const NADA = {
  primary: { bg: C.blueLight, fg: C.blue, teks: '#2563B8' },
  blue: { bg: C.blueLight, fg: C.blue, teks: '#2563B8' },
  green: { bg: C.greenLight, fg: C.green, teks: C.greenText },
  orange: { bg: C.orangeLight, fg: C.orange, teks: '#B85A10' },
  red: { bg: C.dangerLight, fg: C.danger, teks: C.danger },
  yellow: { bg: C.primaryLight, fg: C.orange, teks: C.infoText },
};

// Nada warna untuk teks status gizi dari API
export function nadaStatus(status) {
  if (!status) return 'primary';
  if (/sangat|buruk|obesitas/.test(status)) return 'red';
  if (/kurang|pendek|lebih|tinggi/.test(status)) return 'orange';
  return 'green';
}

export function inisial(nama) {
  const kata = String(nama || '').trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return '?';
  return (kata[0][0] + (kata[1] ? kata[1][0] : '')).toUpperCase();
}

// Maskot Jeje. Pose: halo, senang, berpikir, membaca, ukur, sedih
// Bulatan merah berisi angka notifikasi (maksimal "9+"). Angka 0 atau kosong: tidak tampil.
// Merah tua supaya teks putih kecil tetap terbaca (kontras di atas 4,5).
export const MERAH_BADGE = '#D7263D';
export function Badge({ angka, style }) {
  const teks = labelBadge(angka);
  if (!teks) return null;
  return (
    <View pointerEvents="none" accessible accessibilityLabel={`${teks} baru`}
      style={[{
        minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: MERAH_BADGE,
        alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.white,
      }, style]}>
      <Text style={{ fontFamily: F.bold, fontSize: 10, lineHeight: 13, color: C.white }}>{teks}</Text>
    </View>
  );
}

export function Maskot({ pose = 'halo', size = 100, style }) {
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <SvgXml xml={SEMUA_POSE[pose] || SEMUA_POSE.halo} width={size} height={size} />
    </View>
  );
}

// Hiasan bintang/lingkaran dari Figma (lihat assets/dekor)
export function Dekor({ nama, width, height, style }) {
  return (
    <View style={[{ position: 'absolute', width, height }, style]} pointerEvents="none">
      <SvgXml xml={DEKOR[nama]} width={width} height={height} />
    </View>
  );
}

// Lingkaran polos (hiasan di kartu berwarna)
export function Bulatan({ size, color = '#FFFFFF', opacity = 0.14, style }) {
  return (
    <View pointerEvents="none" style={[{
      position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity,
    }, style]} />
  );
}

// Gelembung ucapan maskot
export function Bubble({ text, style }) {
  return (
    <View style={[s.bubble, s.shadowCard, style]}>
      <Text style={{ fontFamily: F.judulSemi, fontSize: 15, color: C.text }}>{text}</Text>
    </View>
  );
}

// Wadah layar: latar krem dan jarak aman dari status bar
// Ukuran tab bar melayang (App.js). Konten layar bertab diberi jarak bawah setinggi tab bar + jaraknya
// dari tepi bawah (ikut safe area) + sedikit ruang, supaya isi paling bawah tidak tertutup saat digulir.
export const TAB_BAR = { tinggi: 68, jarakBawah: 12, ruang: 24 };
export const posisiTabBar = (insetBawah) => Math.max(insetBawah, 12) + TAB_BAR.jarakBawah;
export function useJarakBawahTab() {
  const insets = useSafeAreaInsets();
  return posisiTabBar(insets.bottom) + TAB_BAR.tinggi + TAB_BAR.ruang;
}
// Gaya contentContainerStyle untuk ScrollView/FlatList di layar bertab
export function useIsiTab() {
  const bawah = useJarakBawahTab();
  return [s.tabContent, { paddingBottom: bawah }];
}

export function Screen({ children, style }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.screen, { paddingTop: insets.top }, style]}>{children}</View>;
}

// Baris judul dengan tombol kembali bulat
export function AppBar({ title, onBack, right }) {
  return (
    <View style={s.appBar}>
      {onBack ? (
        <Pressable onPress={onBack} style={({ pressed }) => [s.backBtn, s.shadowCard, pressed && { opacity: 0.7 }]}
          accessibilityRole="button" accessibilityLabel="Kembali">
          <Icon name="chevron-left" size={22} color={C.text} />
        </Pressable>
      ) : null}
      <Text style={s.appBarTitle} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

// Tombol: primary (kuning dengan bayangan padat), secondary/ghost (putih bergaris), danger (merah muda)
export function Button({ title, onPress, variant = 'primary', loading, disabled, style }) {
  const ghost = variant === 'secondary' || variant === 'ghost';
  const danger = variant === 'danger';
  let gaya = s.btnPrimary;
  if (ghost) gaya = s.btnGhost;
  else if (danger) gaya = s.btnDanger;
  const warnaTeks = danger ? C.dangerBtnText : C.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn, gaya,
        pressed && !ghost && !danger && { transform: [{ translateY: 2 }], borderBottomWidth: 2 },
        (pressed || disabled) && { opacity: 0.8 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={warnaTeks} />
      ) : (
        <Text style={[s.btnText, { color: warnaTeks }]}>{title}</Text>
      )}
    </Pressable>
  );
}

// Kolom isian dengan label, ikon, dan pesan error/petunjuk di bawahnya.
// soft: latar krem tanpa garis (dipakai di dalam kartu putih, misalnya layar Masuk)
// multiline: otomatis memakai KolomPanjang supaya semua isian banyak baris tampil sama.
export function Field({ label, icon, error, hint, style, right, soft, ...props }) {
  if (props.multiline) return <KolomPanjang label={label} icon={icon} error={error} hint={hint} style={style} soft={soft} {...props} />;
  return (
    <View style={[{ marginBottom: 16 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.field, soft && s.fieldSoft, error && { borderColor: C.danger, borderWidth: 1.5 }]}>
        {icon ? <Icon name={icon} size={22} color={C.text} /> : null}
        <TextInput placeholderTextColor={C.muted} style={s.fieldInput} {...props} />
        {right}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

// Kolom isian banyak baris (alamat, keluhan, catatan, pesan).
// Ikon sejajar baris pertama, padding atas sama dengan bawah, tinggi minimal `baris` baris,
// lalu memanjang mengikuti isi sampai `barisMaks` baris (setelah itu bisa digulir).
const TINGGI_BARIS = 22;
const PADDING_KOLOM = 14;
export function KolomPanjang({ label, icon, error, hint, style, soft, baris = 3, barisMaks = 8, inputStyle, right, ...props }) {
  return (
    <View style={[{ marginBottom: 16 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.field, s.fieldPanjang, soft && s.fieldSoft, error && { borderColor: C.danger, borderWidth: 1.5 }]}>
        {icon ? (
          <View style={{ height: TINGGI_BARIS, justifyContent: 'center' }}>
            <Icon name={icon} size={22} color={C.text} />
          </View>
        ) : null}
        <TextInput
          placeholderTextColor={C.muted}
          multiline
          textAlignVertical="top"
          scrollEnabled
          style={[s.fieldInputPanjang, { minHeight: TINGGI_BARIS * baris, maxHeight: TINGGI_BARIS * barisMaks }, inputStyle]}
          {...props}
        />
        {right}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

// Grid tombol aksi 2 kolom: semua kotak sama lebar dan tinggi, ikon di kiri dan teks di kanan
// sejajar di tengah, teks paling banyak 2 baris. Dipakai di detail anak dan menu Beranda.
// aksi: [{ label, icon, tone, onPress }]
export function GridAksi({ aksi, kolom = 2, tinggi = 64, style }) {
  const barisan = [];
  for (let i = 0; i < aksi.length; i += kolom) barisan.push(aksi.slice(i, i + kolom));
  return (
    <View style={[{ gap: 10, marginBottom: 16 }, style]}>
      {barisan.map((isi, b) => (
        <View key={b} style={{ flexDirection: 'row', gap: 10 }}>
          {isi.map((a) => (
            <Pressable key={a.label} onPress={a.onPress} accessibilityRole="button" accessibilityLabel={a.label}
              style={({ pressed }) => [s.row, s.shadowCard, {
                flex: 1, height: tinggi, gap: 10, paddingHorizontal: 12, borderRadius: 20, backgroundColor: C.white,
              }, pressed && { opacity: 0.8 }]}>
              <IconBox name={a.icon} tone={a.tone} size={38} iconSize={19} radius={12} />
              <Text style={{ flex: 1, fontFamily: F.semibold, fontSize: 13, lineHeight: 17, color: C.text }} numberOfLines={2}>
                {a.label}
              </Text>
            </Pressable>
          ))}
          {/* pengisi supaya kotak di baris terakhir tetap selebar kotak lain */}
          {Array.from({ length: kolom - isi.length }).map((_, i) => <View key={`kosong${i}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

// Menu utama Beranda (orang tua dan tamu): SATU baris, kolom sama lebar, tanpa kartu dan teks keterangan.
// Tiap menu: ilustrasi (ilustrasi.js) di atas latar gumpalan pastel yang sedikit miring, label pendek di bawah,
// stiker "Baru" opsional. Saat layar dibuka, menu muncul bergantian sambil memantul; saat ditekan,
// mengecil sedikit lalu kembali dengan getar halus (gerak.js).
// item: [{ label, ilustrasi, tone, rotasi, varian, baru, badge, baris, onPress }]. badge (angka notifikasi) menggantikan
// stiker Baru. baris: jumlah baris label (bawaan 1; dashboard memakai 2 untuk label panjang seperti "Dokter ke rumah").
export function MenuGrid({ item, style }) {
  const muncul = useMunculBergantian(item.length);
  return (
    <View style={[{ flexDirection: 'row', marginBottom: 20 }, style]}>
      {item.map((m, i) => (
        <Animated.View key={m.label} style={[{ flex: 1 }, gayaMuncul(muncul[i])]}>
          <TekanMemantul onPress={m.onPress}
            accessibilityLabel={m.badge ? `${m.label}, ${labelBadge(m.badge)} baru` : m.baru ? `${m.label}, baru` : m.label}
            style={{ alignItems: 'center', paddingTop: 8, paddingBottom: 4, minHeight: 100 }}>
            <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
              <LatarGumpalan warna={(NADA[m.tone] || NADA.yellow).bg} size={60} rotasi={m.rotasi || 0} varian={m.varian || 0}
                style={{ position: 'absolute', left: 2, top: 4 }} />
              {/* ilustrasi sedikit keluar dari latar ke atas */}
              <Ilustrasi nama={m.ilustrasi} size={58} style={{ position: 'absolute', left: 3, top: -6 }} />
              {m.badge ? <Badge angka={m.badge} style={{ position: 'absolute', right: -6, top: -6 }} /> : m.baru ? (
                <View style={{
                  position: 'absolute', right: -10, top: -6, backgroundColor: C.dangerBtnText, borderRadius: 8,
                  paddingHorizontal: 6, paddingVertical: 1, transform: [{ rotate: '12deg' }],
                }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 9, lineHeight: 14, color: C.white }}>Baru</Text>
                </View>
              ) : null}
            </View>
            <Text numberOfLines={m.baris || 1}
              style={{ fontFamily: F.semibold, fontSize: 12, lineHeight: 16, color: C.text, textAlign: 'center', marginTop: 8, paddingHorizontal: 2 }}>
              {m.label}
            </Text>
          </TekanMemantul>
        </Animated.View>
      ))}
    </View>
  );
}

// Chip: label kecil berbentuk pil. Kalau ada onPress, dipakai sebagai filter (aktif = kuning).
export function Chip({ label, active, onPress, tone = 'primary', style, besar }) {
  const n = NADA[tone] || NADA.primary;
  if (!onPress) {
    return (
      <View style={[s.chip, { backgroundColor: n.bg }, style]}>
        <Text style={[s.chipText, { color: n.teks }]}>{label}</Text>
      </View>
    );
  }
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [
      s.chipFilter, besar && s.chipBesar,
      active ? { backgroundColor: C.primary, borderColor: C.primary } : { backgroundColor: C.white, borderColor: C.border },
      pressed && { opacity: 0.8 }, style,
    ]}>
      <Text style={[s.chipFilterText, besar && { fontSize: 13 }, { color: active ? C.text : C.muted }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style, onPress }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, s.shadowCard, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, s.shadowCard, style]}>{children}</View>;
}

// Kotak berwarna berisi ikon (dipakai di daftar artikel, fasilitas, menu)
export function IconBox({ name, tone = 'primary', size = 42, iconSize = 20, radius, solid, style, children }) {
  const n = NADA[tone] || NADA.primary;
  return (
    <View style={[{
      width: size, height: size, borderRadius: radius ?? Math.round(size * 0.3), alignItems: 'center', justifyContent: 'center',
      backgroundColor: solid ? C.white : n.bg,
    }, style]}>
      {children || <Icon name={name} size={iconSize} color={n.fg} />}
    </View>
  );
}

// Lingkaran berisi inisial nama (merah muda seperti desain)
export function Avatar({ name, size = 48, tone = 'red', style }) {
  const n = NADA[tone] || NADA.red;
  return (
    <View style={[{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: n.bg,
    }, style]}>
      <Text style={{ fontFamily: F.judul, fontSize: Math.round(size * 0.36), color: n.fg }}>{inisial(name)}</Text>
    </View>
  );
}

// Kotak keterangan berikon. Nada: yellow (default), primary/blue, green, orange, red
export function InfoBox({ text, tone = 'yellow', icon = 'info', style, children }) {
  const n = NADA[tone] || NADA.yellow;
  return (
    <View style={[s.infoBox, { backgroundColor: n.bg }, style]}>
      {icon ? <Icon name={icon} size={22} color={n.fg} /> : null}
      <View style={{ flex: 1 }}>
        {text ? <Text style={[s.infoText, { color: n.teks }]}>{text}</Text> : null}
        {children}
      </View>
    </View>
  );
}

// badge: angka notifikasi di samping judul (opsional)
export function SectionHeader({ title, action, onAction, style, badge }) {
  return (
    <View style={[s.sectionHeader, style]}>
      <View style={[s.row, { gap: 8, flexShrink: 1 }]}>
        <Text style={s.h2}>{title}</Text>
        <Badge angka={badge} />
      </View>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={s.link}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// Kolom pencarian
export function SearchBar({ style, ...props }) {
  return (
    <View style={[s.search, style]}>
      <Icon name="search" size={22} color={C.text} />
      <TextInput placeholderTextColor={C.muted} style={s.searchInput} returnKeyType="search" {...props} />
    </View>
  );
}

// Tombol bulat kecil berisi ikon (tambah, panah, lonceng)
export function TombolIkon({ icon, onPress, size = 36, warna = C.primary, warnaIkon = C.text, label, style }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => [{
        width: size, height: size, borderRadius: size / 2, backgroundColor: warna, alignItems: 'center', justifyContent: 'center',
      }, pressed && { opacity: 0.8 }, style]}>
      <Icon name={icon} size={Math.round(size * 0.55)} color={warnaIkon} />
    </Pressable>
  );
}

// Tombol kecil berlabel (ikon + teks) untuk aksi di judul bagian, misalnya "Buat jadwal tambahan".
// Dipakai menggantikan tombol plus tanpa tulisan supaya jelas apa yang terjadi saat ditekan.
export function TombolLabel({ title, icon = 'plus', onPress, style }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} hitSlop={6}
      style={({ pressed }) => [s.row, {
        gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: C.primary, flexShrink: 1,
      }, pressed && { opacity: 0.8 }, style]}>
      <Icon name={icon} size={18} color={C.text} />
      <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.text, flexShrink: 1 }} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={C.primaryDark} />
    </View>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <View style={s.center}>
      <Maskot pose="sedih" size={96} />
      <Text style={[s.body, { textAlign: 'center', marginVertical: 14 }]}>{message}</Text>
      {onRetry && <Button title="Coba lagi" variant="secondary" onPress={onRetry} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}

export function Empty({ text, icon = 'info', action, onAction, pose }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 12 }}>
      {pose ? <Maskot pose={pose} size={96} /> : <IconBox name={icon} size={64} iconSize={28} radius={32} />}
      <Text style={[s.muted, { textAlign: 'center', marginTop: 12, fontSize: 13 }]}>{text}</Text>
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: 16, alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32 },
  tabContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 120 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: C.bg },
  h1: { fontFamily: F.judul, fontSize: 26, color: C.text },
  h2: { fontFamily: F.judul, fontSize: 19, color: C.text },
  h3: { fontFamily: F.judulSemi, fontSize: 16, color: C.text },
  body: { fontFamily: F.regular, fontSize: 14, color: C.text, lineHeight: 22 },
  muted: { fontFamily: F.regular, fontSize: 12, color: C.muted },
  small: { fontFamily: F.regular, fontSize: 11, color: C.muted },
  link: { fontFamily: F.semibold, fontSize: 12, color: C.accent },
  label: { fontFamily: F.medium, fontSize: 12, color: C.muted, marginBottom: 8, marginLeft: 4 },
  appBar: { flexDirection: 'row', alignItems: 'center', height: 44, marginBottom: 18, gap: 14 },
  appBarTitle: { flex: 1, fontFamily: F.judul, fontSize: 20, color: C.text },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, paddingHorizontal: 16,
    borderWidth: 1.5, borderColor: C.border, borderRadius: 18, backgroundColor: C.white,
  },
  fieldSoft: { backgroundColor: C.bg, borderColor: C.bg },
  fieldInput: { flex: 1, fontFamily: F.regular, fontSize: 14, color: C.text, paddingVertical: 0, height: '100%' },
  fieldPanjang: { height: undefined, alignItems: 'flex-start', paddingVertical: PADDING_KOLOM },
  fieldInputPanjang: {
    flex: 1, fontFamily: F.regular, fontSize: 14, lineHeight: TINGGI_BARIS, color: C.text,
    paddingTop: 0, paddingBottom: 0, paddingHorizontal: 0, margin: 0,
  },
  error: { fontFamily: F.regular, color: C.danger, fontSize: 12, marginTop: 6, marginLeft: 4 },
  hint: { fontFamily: F.regular, color: C.muted, fontSize: 12, marginTop: 6, marginLeft: 4 },
  btn: { height: 56, borderRadius: 999, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: C.primary, borderBottomWidth: 4, borderBottomColor: C.primaryDark },
  btnGhost: { backgroundColor: C.white, borderWidth: 2, borderColor: C.border },
  btnDanger: { backgroundColor: C.dangerBtn },
  btnText: { fontFamily: F.judulSemi, fontSize: 18 },
  chip: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  chipText: { fontFamily: F.semibold, fontSize: 11 },
  chipFilter: {
    alignSelf: 'flex-start', height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
  },
  chipBesar: { height: 40, borderRadius: 20, paddingHorizontal: 16 },
  chipFilterText: { fontFamily: F.semibold, fontSize: 12 },
  card: { backgroundColor: C.white, borderRadius: 24, padding: 16, marginBottom: 14 },
  shadowCard: {
    shadowColor: '#8C6633', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 6 }, shadowRadius: 9, elevation: 3,
  },
  infoBox: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 22, marginBottom: 16 },
  infoText: { fontFamily: F.regular, fontSize: 12, lineHeight: 18 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, paddingHorizontal: 18,
    backgroundColor: C.white, borderRadius: 18, borderWidth: 1.5, borderColor: C.border,
  },
  searchInput: { flex: 1, fontFamily: F.regular, fontSize: 14, color: C.text, paddingVertical: 0, height: '100%' },
  bubble: { backgroundColor: C.white, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 11 },
  row: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 16, backgroundColor: C.bg },
  statValue: { fontFamily: F.judulSemi, fontSize: 15, color: C.text },
  statLabel: { fontFamily: F.regular, fontSize: 10, color: C.muted },
});
