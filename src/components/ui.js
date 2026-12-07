// Komponen tampilan yang dipakai ulang di banyak layar.
// Warna, huruf, dan ukuran mengikuti desain Figma JejakTumbuh (halaman Komponen).
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icons';

export const C = {
  primary: '#2F6BFF',     // primary/500
  primary100: '#D6E4FF',  // primary/100
  primaryLight: '#EAF1FF', // primary/50
  text: '#0F172A',        // text/primary
  muted: '#64748B',       // text/muted
  border: '#E4E9F2',      // border/default
  bg: '#F3F6FC',          // bg/app
  white: '#FFFFFF',       // surface/card
  green: '#1FAE6B',       // green/500
  greenLight: '#E5F7EE',  // green/50
  orange: '#F08C00',      // orange/500
  orangeLight: '#FFF3E0', // orange/50
  danger: '#E5484D',      // red/500
  dangerLight: '#FDECEC', // red/50
};

// Font Poppins dimuat di App.js
export const F = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};

// Pasangan warna latar + warna isi untuk chip, kotak ikon, dan kotak info
export const NADA = {
  primary: { bg: C.primaryLight, fg: C.primary },
  green: { bg: C.greenLight, fg: C.green },
  orange: { bg: C.orangeLight, fg: C.orange },
  red: { bg: C.dangerLight, fg: C.danger },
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

// Wadah layar: latar abu-biru dan jarak aman dari status bar
export function Screen({ children, style }) {
  const insets = useSafeAreaInsets();
  return <View style={[s.screen, { paddingTop: insets.top }, style]}>{children}</View>;
}

// Baris judul dengan tombol kembali
export function AppBar({ title, onBack, right }) {
  return (
    <View style={s.appBar}>
      {onBack ? (
        <Pressable onPress={onBack} style={({ pressed }) => [s.backBtn, pressed && { opacity: 0.7 }]}
          accessibilityRole="button" accessibilityLabel="Kembali">
          <Icon name="chevron-left" size={22} color={C.text} />
        </Pressable>
      ) : null}
      <Text style={s.appBarTitle} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, style }) {
  const secondary = variant === 'secondary';
  const danger = variant === 'danger';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        secondary ? s.btnSecondary : danger ? s.btnDanger : [s.btnPrimary, s.shadowFloating],
        (pressed || disabled) && { opacity: 0.75 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? C.primary : danger ? C.danger : C.white} />
      ) : (
        <Text style={[s.btnText, secondary && { color: C.primary }, danger && { color: C.danger }]}>{title}</Text>
      )}
    </Pressable>
  );
}

// Kolom isian dengan label, ikon, dan pesan error/petunjuk di bawahnya
export function Field({ label, icon, error, hint, style, right, ...props }) {
  return (
    <View style={[{ marginBottom: 18 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.field, error && { borderColor: C.danger }]}>
        {icon ? <Icon name={icon} size={20} color={C.muted} /> : null}
        <TextInput placeholderTextColor={C.muted} style={s.fieldInput} {...props} />
        {right}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

// Chip: label kecil berbentuk pil. Kalau ada onPress, bisa dipakai sebagai filter.
export function Chip({ label, active, onPress, tone = 'primary', style }) {
  const n = NADA[tone] || NADA.primary;
  const box = [s.chip, { backgroundColor: active ? C.primary : onPress ? C.white : n.bg }, style];
  const txt = [s.chipText, { color: active ? C.white : onPress ? C.muted : n.fg }];
  if (!onPress) {
    return <View style={box}><Text style={txt}>{label}</Text></View>;
  }
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [box, pressed && { opacity: 0.8 }]}>
      <Text style={txt}>{label}</Text>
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
export function IconBox({ name, tone = 'primary', size = 42, iconSize = 20, radius = 12, solid, style }) {
  const n = NADA[tone] || NADA.primary;
  return (
    <View style={[{
      width: size, height: size, borderRadius: radius, alignItems: 'center', justifyContent: 'center',
      backgroundColor: solid ? C.white : n.bg,
    }, style]}>
      <Icon name={name} size={iconSize} color={n.fg} />
    </View>
  );
}

// Lingkaran berisi inisial nama
export function Avatar({ name, size = 48, inverse }) {
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: inverse ? C.white : C.primary100,
    }}>
      <Text style={{ fontFamily: F.semibold, fontSize: Math.round(size / 3), color: C.primary }}>{inisial(name)}</Text>
    </View>
  );
}

// Kotak keterangan berikon (info biru atau peringatan oranye)
export function InfoBox({ text, tone = 'primary', icon = 'info', style, children }) {
  const n = NADA[tone] || NADA.primary;
  return (
    <View style={[s.infoBox, { backgroundColor: n.bg }, style]}>
      <Icon name={icon} size={20} color={n.fg} />
      <View style={{ flex: 1 }}>
        {text ? <Text style={s.infoText}>{text}</Text> : null}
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

// Kolom pencarian berbentuk kartu
export function SearchBar({ style, ...props }) {
  return (
    <View style={[s.search, s.shadowCard, style]}>
      <Icon name="search" size={20} color={C.muted} />
      <TextInput placeholderTextColor={C.muted} style={s.searchInput} returnKeyType="search" {...props} />
    </View>
  );
}

export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={C.primary} />
    </View>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <View style={s.center}>
      <IconBox name="alert" tone="red" size={64} iconSize={30} radius={32} />
      <Text style={[s.body, { textAlign: 'center', marginVertical: 14 }]}>{message}</Text>
      {onRetry && <Button title="Coba lagi" variant="secondary" onPress={onRetry} style={{ alignSelf: 'stretch' }} />}
    </View>
  );
}

export function Empty({ text, icon = 'info', action, onAction }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 12 }}>
      <IconBox name={icon} size={64} iconSize={28} radius={32} />
      <Text style={[s.muted, { textAlign: 'center', marginTop: 12 }]}>{text}</Text>
      {action ? <Button title={action} onPress={onAction} style={{ marginTop: 16, alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 32 },
  tabContent: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 120 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: C.bg },
  h1: { fontFamily: F.bold, fontSize: 24, color: C.text },
  h2: { fontFamily: F.semibold, fontSize: 17, color: C.text },
  h3: { fontFamily: F.semibold, fontSize: 15, color: C.text },
  body: { fontFamily: F.regular, fontSize: 14, color: C.text, lineHeight: 22 },
  muted: { fontFamily: F.regular, fontSize: 12, color: C.muted },
  small: { fontFamily: F.regular, fontSize: 11, color: C.muted },
  link: { fontFamily: F.medium, fontSize: 13, color: C.primary },
  label: { fontFamily: F.medium, fontSize: 13, color: C.text, marginBottom: 8 },
  appBar: { flexDirection: 'row', alignItems: 'center', height: 48, marginBottom: 16, gap: 12 },
  appBarTitle: { flex: 1, fontFamily: F.semibold, fontSize: 18, color: C.text },
  backBtn: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center',
    shadowColor: '#1F3880', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 12, elevation: 3,
  },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 12, height: 52, paddingHorizontal: 16,
    borderWidth: 1, borderColor: C.border, borderRadius: 14, backgroundColor: C.white,
  },
  fieldInput: { flex: 1, fontFamily: F.regular, fontSize: 14, color: C.text, paddingVertical: 0, height: '100%' },
  error: { fontFamily: F.regular, color: C.danger, fontSize: 12, marginTop: 6 },
  hint: { fontFamily: F.regular, color: C.muted, fontSize: 12, marginTop: 6 },
  btn: { height: 54, borderRadius: 16, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { backgroundColor: C.primary },
  btnSecondary: { backgroundColor: C.primaryLight },
  btnDanger: { backgroundColor: C.dangerLight },
  btnText: { fontFamily: F.semibold, color: C.white, fontSize: 15 },
  chip: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  chipText: { fontFamily: F.medium, fontSize: 12 },
  card: { backgroundColor: C.white, borderRadius: 20, padding: 14, marginBottom: 16 },
  shadowCard: {
    shadowColor: '#1F3880', shadowOpacity: 0.08, shadowOffset: { width: 0, height: 8 }, shadowRadius: 12, elevation: 3,
  },
  shadowFloating: {
    shadowColor: '#2E6BFF', shadowOpacity: 0.28, shadowOffset: { width: 0, height: 10 }, shadowRadius: 12, elevation: 6,
  },
  infoBox: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, marginBottom: 18 },
  infoText: { fontFamily: F.regular, fontSize: 12, lineHeight: 18, color: C.text },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 12, height: 54, paddingLeft: 16, paddingRight: 8,
    backgroundColor: C.white, borderRadius: 16, marginBottom: 18,
  },
  searchInput: { flex: 1, fontFamily: F.regular, fontSize: 13, color: C.text, paddingVertical: 0, height: '100%' },
  row: { flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, backgroundColor: C.bg },
  statValue: { fontFamily: F.semibold, fontSize: 16, color: C.text },
  statLabel: { fontFamily: F.regular, fontSize: 11, color: C.muted },
});
