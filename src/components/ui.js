// Komponen tampilan yang dipakai ulang di banyak layar.
// Warna, huruf, dan ukuran mengikuti desain Figma "JejakTumbuh v2 (Fun)" (frame Komponen v2).
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { Icon } from './icons';
import { DEKOR, MASKOT } from './aset';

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
export function Maskot({ pose = 'halo', size = 100, style }) {
  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <SvgXml xml={MASKOT[pose] || MASKOT.halo} width={size} height={size} />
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
export function Field({ label, icon, error, hint, style, right, soft, ...props }) {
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

export function SectionHeader({ title, action, onAction, style }) {
  return (
    <View style={[s.sectionHeader, style]}>
      <Text style={s.h2}>{title}</Text>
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
