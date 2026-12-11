// Potongan tampilan yang dipakai layar jadwal, home service, konsultasi, dan riwayat jajan.
// Semua dibangun dari komponen di ui.js supaya gayanya sama.
import React, { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { pesanUntukPengguna } from '../utils/pesanError';
import { AppBar, Badge, Button, C, Card, Chip, Empty, F, IconBox, Screen, s } from './ui';
import { PERILAKU_KEYBOARD } from './lembarAksi';

// Kartu "Catat pertumbuhan di luar jadwal": SAMA di Profil Anak dan layar Pemeriksaan.
// Membuka form Catat Pengukuran tanpa appointment (tidak berhubungan dengan jadwal wajib).
export function KartuCatatLuarJadwal({ onPress, style }) {
  return (
    <Card style={[{ padding: 16 }, style]}>
      <Button title="Catat pertumbuhan di luar jadwal" variant="secondary" onPress={onPress} />
      <Text style={[s.small, { marginTop: 10, lineHeight: 17, textAlign: 'center' }]}>
        Untuk penimbangan di rumah atau di tempat lain. Pemeriksaan wajib tetap mengikuti jadwal di Agenda.
      </Text>
    </Card>
  );
}

// Muat data setiap kali layar dibuka, dengan tarik untuk menyegarkan.
// Pemuatan ulang saat kembali ke layar tidak menampilkan layar memuat lagi.
export function useMuatFokus(fn) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const urutan = useRef(0);
  const muat = useCallback(async (segarkan) => {
    const ke = ++urutan.current;
    if (segarkan) setRefreshing(true);
    try {
      const hasil = await fn();
      if (ke === urutan.current) { setData(hasil); setError(''); }
    } catch (e) {
      if (ke === urutan.current) setError(pesanUntukPengguna(e));
    } finally {
      if (ke === urutan.current) setRefreshing(false);
    }
  }, [fn]);
  useFocusEffect(useCallback(() => { muat(false); }, [muat]));
  return { data, error, refreshing, reload: () => muat(true), muatDiam: () => muat(false), setData };
}

// Wadah form: AppBar, keyboard tidak menutupi kolom, bisa digulir
export function FormShell({ title, onBack, children }) {
  return (
    <Screen>
      {/* Keyboard tidak menutupi kolom (lihat lembarAksi.js); geser daftar ke bawah menutup keyboard */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={PERILAKU_KEYBOARD}>
        <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <AppBar title={title} onBack={onBack} />
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

// Pilih anak dengan chip. anak: daftar dari AnakContext.
export function PilihAnak({ anak, value, onChange, error, onTambah }) {
  if (!anak?.length) {
    return <Empty pose="halo" text="Belum ada profil anak. Tambahkan dulu." action={onTambah ? 'Tambah Profil Anak' : undefined} onAction={onTambah} />;
  }
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={s.label}>Anak</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {anak.map((a) => <Chip besar key={a.id} label={a.name} active={value === a.id} onPress={() => onChange(a.id)} />)}
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

// Baris keterangan berikon: label kecil di atas, nilai di bawah
export function BarisInfo({ icon, label, children, tone = 'yellow' }) {
  return (
    <View style={[s.row, { gap: 12, alignItems: 'flex-start', marginBottom: 12 }]}>
      <IconBox name={icon} tone={tone} size={38} iconSize={18} radius={12} />
      <View style={{ flex: 1 }}>
        <Text style={s.small}>{label}</Text>
        {typeof children === 'string' ? <Text style={[s.body, { fontSize: 13, lineHeight: 20 }]}>{children}</Text> : children}
      </View>
    </View>
  );
}

// Kartu "Ringkasan" sebelum mengirim pesanan (Dokter ke Rumah; dipakai juga untuk ringkasan lain dengan gaya sama).
// Jarak judul ke isi 12 px, antar baris 10 px, label di kiri dan nilai di kanan, garis tipis di atas baris biaya.
// baris: [[label, nilai]]. total: [label, nilai] (baris biaya, opsional). catatan: teks kecil di bawah (opsional).
const GARIS_RINGKASAN = '#E6D6BE';
function BarisRingkas({ label, nilai, tebal }) {
  return (
    <View style={[s.row, { alignItems: 'flex-start', gap: 12 }]}>
      <Text style={{ fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: C.muted }}>{label}</Text>
      <Text style={{ flex: 1, fontFamily: tebal ? F.bold : F.semibold, fontSize: tebal ? 14 : 13, lineHeight: 19, color: C.text, textAlign: 'right' }}>
        {nilai}
      </Text>
    </View>
  );
}
export function KartuRingkasan({ judul = 'Ringkasan', baris = [], total, catatan, style }) {
  return (
    <Card style={[{ padding: 16 }, style]}>
      <Text style={s.h3}>{judul}</Text>
      <View style={{ marginTop: 12, gap: 10 }}>
        {baris.map(([label, nilai]) => <BarisRingkas key={label} label={label} nilai={nilai} />)}
        {total ? (
          <View style={{ borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: GARIS_RINGKASAN, paddingTop: 10 }}>
            <BarisRingkas label={total[0]} nilai={total[1]} tebal />
          </View>
        ) : null}
      </View>
      {catatan ? <Text style={[s.small, { marginTop: 8, lineHeight: 17 }]}>{catatan}</Text> : null}
    </Card>
  );
}

// Pesan error di bawah form (dari server, bukan error per kolom)
// onRetry (opsional): tampilkan tombol "Coba lagi" di bawah pesan
export function PesanForm({ teks, onRetry, memuat }) {
  if (!teks) return null;
  if (!onRetry) return <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{teks}</Text>;
  return (
    <View style={{ backgroundColor: C.dangerLight, borderRadius: 16, padding: 12, marginBottom: 12 }}>
      <Text style={[s.error, { marginTop: 0 }]}>{teks}</Text>
      <Button title="Coba lagi" variant="secondary" onPress={onRetry} loading={memuat} style={{ marginTop: 10, height: 44 }} />
    </View>
  );
}

// Pilihan bagian dengan chip (misalnya Jadwal / Home Service / Konsultasi).
// pilihan: [[kode, label, badge?]]; badge = angka notifikasi di sudut chip
export function PilihBagian({ pilihan, value, onChange, style }) {
  return (
    // paddingTop memberi ruang untuk badge di sudut chip (ScrollView memotong isi yang keluar batas)
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[{ marginHorizontal: -20, marginTop: -8, marginBottom: 16, flexGrow: 0 }, style]}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingTop: 8 }}>
      {pilihan.map(([k, label, badge]) => (
        <View key={k}>
          <Chip besar label={label} active={value === k} onPress={() => onChange(k)} />
          <Badge angka={badge} style={{ position: 'absolute', right: -4, top: -6 }} />
        </View>
      ))}
    </ScrollView>
  );
}
