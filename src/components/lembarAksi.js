// Lembar bawah bersama untuk aksi yang memakai catatan atau alasan: petugas (konfirmasi, tolak, selesaikan,
// batalkan jadwal; tolak pengajuan faskes), dokter (tolak dan selesaikan pesanan ke rumah), admin (tolak akun),
// dan lembar pindah jadwal.
// Aturan tampilan:
// - Kolom catatan SELALU di atas semua tombol pilihan.
// - Keyboard tidak menutupi kolom: KeyboardAvoidingView (padding) + ScrollView keyboardShouldPersistTaps="handled",
//   dan isi digulir otomatis ke kolom yang sedang diketik.
// - Kolom catatan multiline tumbuh sampai sekitar 5 baris lalu bisa digulir di dalamnya.
// - Ketuk di luar kolom menutup keyboard; tombol tetap bisa dijangkau dengan menggulir setelah keyboard tertutup.
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pesanUntukPengguna } from '../utils/pesanError';
import { Icon } from './icons';
import { Button, C, InfoBox, KolomPanjang, s } from './ui';

// Android (edge-to-edge sejak Expo 58) tidak lagi mengecilkan jendela saat keyboard muncul, jadi padding dipakai di
// kedua platform. KeyboardAvoidingView menghitung bagian yang tertutup keyboard; kalau jendela sudah mengecil,
// hasilnya 0 sehingga tidak ada jarak ganda.
export const PERILAKU_KEYBOARD = 'padding';

// Status keyboard (terbuka atau tidak) untuk keputusan "ketuk latar": tutup keyboard dulu, baru tutup lembar
function useKeyboardTerbuka() {
  const [buka, setBuka] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setBuka(true));
    const b = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setBuka(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  return buka;
}

// Kerangka lembar bawah: latar gelap, judul + tombol tutup, isi yang bisa digulir.
// gulirKe(y): gulir isi ke posisi y (dipakai kolom catatan saat fokus).
export function LembarBawah({ judul, onTutup, children, scrollRef }) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardTerbuka();
  return (
    <Modal animationType="slide" transparent visible onRequestClose={onTutup} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={PERILAKU_KEYBOARD}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(43,42,53,0.35)' }}>
          {/* Ketuk latar: tutup keyboard kalau terbuka, kalau tidak tutup lembar */}
          <Pressable style={{ flex: 1 }} onPress={() => (keyboard ? Keyboard.dismiss() : onTutup())}
            accessibilityRole="button" accessibilityLabel={keyboard ? 'Tutup keyboard' : 'Tutup lembar'} />
          <View style={{
            maxHeight: '88%', backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32,
            paddingTop: 20, paddingHorizontal: 20,
          }}>
            <View style={[s.row, { justifyContent: 'space-between', gap: 12, marginBottom: 8 }]}>
              <Text style={[s.h2, { flex: 1 }]} numberOfLines={2}>{judul}</Text>
              <Pressable onPress={onTutup} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tutup">
                <Icon name="x" size={24} color={C.text} />
              </Pressable>
            </View>
            <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: (keyboard ? 16 : Math.max(insets.bottom, 12)) + 16 }}>
              {/* Ketuk area kosong di dalam lembar juga menutup keyboard */}
              <Pressable onPress={Keyboard.dismiss} accessible={false}>
                {children}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// aksi: [{ kode, title, variant, wajibCatatan, pesanWajib, konfirmasi: { judul, pesan, ya, bahaya } }]
// catatan: { label, placeholder, maks } atau null (tanpa kolom catatan)
// validasi(kode, teks): pesan galat tambahan atau '' (opsional)
// onKirim(kode, teks): async; lempar error untuk menampilkan pesan di lembar. Lembar ditutup oleh pemanggil.
export function LembarAksi({ judul, keterangan, info, catatan, aksi, validasi, onTutup, onKirim, children }) {
  const [teks, setTeks] = useState('');
  const [galatCatatan, setGalatCatatan] = useState('');
  const [galat, setGalat] = useState('');
  const [proses, setProses] = useState('');
  const scrollRef = useRef(null);
  const posisiKolom = useRef(0);

  // Gulir ke kolom catatan setelah keyboard muncul
  const gulirKeKolom = () => setTimeout(() => {
    scrollRef.current?.scrollTo({ y: Math.max(0, posisiKolom.current - 12), animated: true });
  }, Platform.OS === 'ios' ? 50 : 250);

  async function jalankan(a) {
    setGalat('');
    setProses(a.kode);
    try {
      await onKirim(a.kode, teks.trim());
    } catch (e) {
      setGalat(pesanUntukPengguna(e));
      setProses('');
    }
  }

  function tekan(a) {
    Keyboard.dismiss();
    const isi = teks.trim();
    if (a.wajibCatatan && isi.length < 3) {
      setGalatCatatan(a.pesanWajib || 'Tulis alasan supaya penerima tahu.');
      return;
    }
    const lain = validasi?.(a.kode, isi);
    if (lain) { setGalatCatatan(lain); return; }
    if (!a.konfirmasi) { jalankan(a); return; }
    Alert.alert(a.konfirmasi.judul, a.konfirmasi.pesan || '', [
      { text: 'Batal', style: 'cancel' },
      { text: a.konfirmasi.ya || a.title, style: a.konfirmasi.bahaya ? 'destructive' : 'default', onPress: () => jalankan(a) },
    ]);
  }

  const wajibSemua = aksi.length > 0 && aksi.every((a) => a.wajibCatatan);
  return (
    <LembarBawah judul={judul} onTutup={onTutup} scrollRef={scrollRef}>
      {keterangan ? <Text style={[s.muted, { marginBottom: 12 }]}>{keterangan}</Text> : null}
      {children}
      {catatan ? (
        <View onLayout={(e) => { posisiKolom.current = e.nativeEvent.layout.y; }}>
          <KolomPanjang label={catatan.label || (wajibSemua ? 'Alasan' : 'Catatan (boleh kosong)')} icon="edit" value={teks}
            onChangeText={(x) => { setTeks(x); setGalatCatatan(''); }} onFocus={gulirKeKolom}
            baris={2} barisMaks={5} maxLength={catatan.maks || 500} error={galatCatatan}
            hint={`${teks.length}/${catatan.maks || 500} karakter`} placeholder={catatan.placeholder} />
        </View>
      ) : null}
      {info ? <InfoBox icon="info" text={info} /> : null}
      {galat ? <InfoBox tone="red" icon="alert" text={galat} /> : null}
      <View style={{ gap: 10 }}>
        {aksi.map((a) => (
          <Button key={a.kode} title={a.title} variant={a.variant} onPress={() => tekan(a)}
            loading={proses === a.kode} disabled={Boolean(proses) && proses !== a.kode} />
        ))}
      </View>
    </LembarBawah>
  );
}
