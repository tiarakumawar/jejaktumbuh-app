// Animasi bersama: muncul bergantian, tekan memantul + getar halus, maskot berkedip dan melambai,
// serta perayaan konfeti. Semua animasi mati kalau pengaturan "Kurangi gerakan" di HP aktif.
// Catatan: file ini tidak meng-import ui.js supaya tidak terjadi import melingkar.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { SEMUA_POSE } from './maskotPose';

// ---------- Kurangi gerakan ----------
export function useKurangiGerak() {
  const [kurangi, setKurangi] = useState(false);
  useEffect(() => {
    let hidup = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => { if (hidup) setKurangi(Boolean(v)); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => setKurangi(Boolean(v)));
    return () => { hidup = false; sub?.remove?.(); };
  }, []);
  return kurangi;
}

// Getar halus saat menekan menu. Diam saja kalau HP tidak mendukung.
export function getarHalus() {
  Haptics.selectionAsync().catch(() => {});
}

// ---------- Muncul bergantian dengan sedikit memantul ----------
// Nilai 0..1 untuk tiap item; diputar ulang setiap kali layar dibuka (fokus), bukan terus-menerus.
export function useMunculBergantian(jumlah, { jeda = 90 } = {}) {
  const kurangi = useKurangiGerak();
  const nilai = useRef([]);
  while (nilai.current.length < jumlah) nilai.current.push(new Animated.Value(0));
  useFocusEffect(useCallback(() => {
    const daftar = nilai.current.slice(0, jumlah);
    if (kurangi) {
      daftar.forEach((v) => v.setValue(1));
      return undefined;
    }
    daftar.forEach((v) => v.setValue(0));
    const anim = Animated.stagger(jeda, daftar.map((v) => Animated.spring(v, {
      toValue: 1, friction: 5, tension: 120, useNativeDriver: true,
    })));
    anim.start();
    return () => anim.stop();
  }, [jumlah, jeda, kurangi]));
  return nilai.current.slice(0, jumlah);
}

export const gayaMuncul = (v) => ({
  opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
  transform: [
    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
    { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
  ],
});

// ---------- Tombol yang mengecil sedikit saat ditekan lalu kembali ----------
export function TekanMemantul({ onPress, children, style, accessibilityLabel, getar = true }) {
  const kurangi = useKurangiGerak();
  const skala = useRef(new Animated.Value(1)).current;
  const ke = (toValue) => {
    if (kurangi) return;
    Animated.spring(skala, { toValue, friction: 4, tension: 300, useNativeDriver: true }).start();
  };
  return (
    <Pressable
      onPress={() => { if (getar) getarHalus(); onPress?.(); }}
      onPressIn={() => ke(0.9)}
      onPressOut={() => ke(1)}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      <Animated.View style={{ alignItems: 'center', transform: [{ scale: skala }] }}>{children}</Animated.View>
    </Pressable>
  );
}

// ---------- Maskot yang sesekali berkedip, dan melambai saat diketuk ----------
// Mata pose halo, ukur, berpikir, dan pose status (maskotPose.js) ada di (41,40) dan (59,40) pada viewBox 100x100.
// Pose senang dan membaca matanya sudah terpejam, jadi tidak berkedip.
const POSE_BERKEDIP = ['halo', 'ukur', 'berpikir', 'ceria', 'ceria_polos', 'khawatir', 'meteran', 'stetoskop', 'papan', 'kaca'];

// Kelopak mata tertutup di atas gambar: maskot persegi 100x100 dengan mata di (41,40) dan (59,40).
const MATA_BIASA = { lebar: 100, tinggi: 100, mata: [[41, 40], [59, 40]], skala: 1 };
function KelopakMata({ lebar, tinggi, bentuk = MATA_BIASA }) {
  const k = bentuk.skala;
  const garis = bentuk.mata.map(([x, y]) => `M${x - 4 * k} ${y}C${x - 1.33 * k} ${y + 2.67 * k} ${x + 1.33 * k} ${y + 2.67 * k} ${x + 4 * k} ${y}`).join('');
  return (
    <Svg width={lebar} height={tinggi} viewBox={`0 0 ${bentuk.lebar} ${bentuk.tinggi}`} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {bentuk.mata.map(([x, y]) => <Ellipse key={x} cx={x} cy={y} rx={4.6 * k} ry={4.6 * k} fill="#FFC75A" />)}
      <Path d={garis} stroke="#2B2A35" strokeWidth={2.6 * k} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// tips: teks gelembung bicara saat diketuk (beberapa detik). Tanpa tips, maskot tidak bisa diketuk
// (sentuhan diteruskan ke kartu di bawahnya). arahGelembung: 'kiri' (default) atau 'kanan'.
// Gambar selalu persegi sesuai viewBox 100x100 (tidak ditarik). aktif: maskot bergoyang pelan sekali setiap
// kali nilainya berubah menjadi truthy (kartu muncul, digeser ke depan, atau layar dibuka lagi).
// Kurangi gerakan aktif: tidak bergoyang dan tidak berkedip.
export function MaskotHidup({ pose = 'halo', size = 92, style, tips, miring = 0, arahGelembung = 'kiri', aktif }) {
  const kurangi = useKurangiGerak();
  const [kedip, setKedip] = useState(false);
  const [bicara, setBicara] = useState(false);
  const lambai = useRef(new Animated.Value(0)).current;
  const munculGelembung = useRef(new Animated.Value(0)).current;
  const bisaKedip = POSE_BERKEDIP.includes(pose) && !kurangi;
  // Selalu persegi sesuai viewBox 100x100 (preserveAspectRatio meet), jadi tidak pernah ditarik
  const lebar = size;
  const tinggi = size;
  const xml = SEMUA_POSE[pose] || SEMUA_POSE.halo;

  // Kedip dengan jeda acak 3-7 detik
  useEffect(() => {
    if (!bisaKedip) return undefined;
    let t1;
    let t2;
    const jadwalkan = () => {
      t1 = setTimeout(() => {
        setKedip(true);
        t2 = setTimeout(() => { setKedip(false); jadwalkan(); }, 140);
      }, 3000 + Math.random() * 4000);
    };
    jadwalkan();
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [bisaKedip]);

  // Goyang pelan sekali saat kartu muncul atau digeser ke depan
  useEffect(() => {
    if (!aktif || kurangi) return undefined;
    lambai.setValue(0);
    const anim = Animated.sequence([0.07, -0.06, 0.04, -0.02, 0].map((toValue) => Animated.timing(lambai, {
      toValue, duration: 220, easing: Easing.inOut(Easing.quad), useNativeDriver: true,
    })));
    const t = setTimeout(() => anim.start(), 250);
    return () => { clearTimeout(t); anim.stop(); };
  }, [aktif, kurangi, lambai]);

  // Gelembung hilang sendiri setelah 4 detik
  useEffect(() => {
    if (!bicara) return undefined;
    const t = setTimeout(() => setBicara(false), 4000);
    return () => clearTimeout(t);
  }, [bicara]);

  function ketuk() {
    getarHalus();
    setBicara(true);
    munculGelembung.setValue(kurangi ? 1 : 0);
    if (kurangi) return;
    Animated.spring(munculGelembung, { toValue: 1, friction: 6, useNativeDriver: true }).start();
    lambai.setValue(0);
    Animated.sequence([0.1, -0.1, 0.08, -0.06, 0].map((toValue) => Animated.timing(lambai, {
      toValue, duration: 140, easing: Easing.inOut(Easing.quad), useNativeDriver: true,
    }))).start();
  }

  const putar = lambai.interpolate({ inputRange: [-1, 1], outputRange: [`${miring - 57}deg`, `${miring + 57}deg`] });
  // Berputar dengan poros di tengah bawah badan, jadi kepala yang bergoyang
  const gambar = (
    <Animated.View style={{ width: lebar, height: tinggi, transform: [{ translateY: tinggi / 2 }, { rotate: putar }, { translateY: -tinggi / 2 }] }}>
      <SvgXml xml={xml} width={lebar} height={tinggi} preserveAspectRatio="xMidYMid meet" />
      {kedip ? <KelopakMata lebar={lebar} tinggi={tinggi} /> : null}
    </Animated.View>
  );
  return (
    <View pointerEvents={tips ? 'auto' : 'none'} style={[{ width: lebar, height: tinggi }, style]}>
      {tips ? (
        <Pressable onPress={ketuk} hitSlop={6} accessibilityRole="button" accessibilityLabel="Maskot Jeje, ketuk untuk tips hari ini">
          {gambar}
        </Pressable>
      ) : gambar}
      {bicara && tips ? (
        <Animated.View pointerEvents="none" style={{
          position: 'absolute', top: 0, width: 190, [arahGelembung === 'kiri' ? 'right' : 'left']: size - 8,
          backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9,
          shadowColor: '#8C6633', shadowOpacity: 0.12, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, elevation: 4,
          opacity: munculGelembung, transform: [{ scale: munculGelembung.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
        }}>
          <Text style={{ fontFamily: 'Poppins_500Medium', fontSize: 11, lineHeight: 16, color: '#2B2A35' }}>{tips}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

// ---------- Perayaan: konfeti jatuh dan maskot bersorak, sekitar 1,5 detik ----------
const WARNA_KONFETI = ['#FF9AA8', '#7EDBA4', '#FFB938', '#3B82E0', '#FF7B6E', '#B79CFF'];
const JUMLAH_KONFETI = 26;

// tampil: true untuk memulai. Tidak menghalangi sentuhan. Kurangi gerakan aktif: tidak tampil.
export function Perayaan({ tampil, onSelesai }) {
  const kurangi = useKurangiGerak();
  const { width, height } = useWindowDimensions();
  const jalan = useRef(new Animated.Value(0)).current;
  const [aktif, setAktif] = useState(false);
  const potongan = useRef(Array.from({ length: JUMLAH_KONFETI }, (_, i) => ({
    x: Math.random(), geser: (Math.random() - 0.5) * 120, putar: (Math.random() - 0.5) * 720,
    tunda: Math.random() * 0.25, lebar: 8 + Math.random() * 6, warna: WARNA_KONFETI[i % WARNA_KONFETI.length],
  }))).current;

  useEffect(() => {
    if (!tampil || kurangi) return undefined;
    setAktif(true);
    jalan.setValue(0);
    const anim = Animated.timing(jalan, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true });
    anim.start(() => { setAktif(false); onSelesai?.(); });
    return () => anim.stop();
  }, [tampil, kurangi]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!aktif) return null;
  const lompat = jalan.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [40, -24, 0, -14, 0, 0] });
  const pudar = jalan.interpolate({ inputRange: [0, 0.1, 0.8, 1], outputRange: [0, 1, 1, 0] });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 50, elevation: 50 }}>
      {potongan.map((p, i) => {
        const mulai = p.tunda;
        const y = jalan.interpolate({ inputRange: [0, mulai, 1], outputRange: [-30, -30, height * 0.75] });
        const x = jalan.interpolate({ inputRange: [0, 1], outputRange: [0, p.geser] });
        const r = jalan.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.putar}deg`] });
        return (
          <Animated.View key={i} style={{
            position: 'absolute', left: p.x * width, top: 0, width: p.lebar, height: p.lebar / 2, borderRadius: 2,
            backgroundColor: p.warna, opacity: pudar, transform: [{ translateY: y }, { translateX: x }, { rotate: r }],
          }} />
        );
      })}
      <Animated.View style={{
        position: 'absolute', alignSelf: 'center', top: height * 0.3, opacity: pudar, transform: [{ translateY: lompat }],
      }}>
        <SvgXml xml={SEMUA_POSE.senang} width={120} height={120} />
      </Animated.View>
    </View>
  );
}

// ---------- Angka yang menghitung naik singkat saat layar dibuka ----------
// target bukan angka (misalnya '-' saat memuat): dikembalikan apa adanya. Kurangi gerakan: langsung angka akhir.
// ulang: ganti nilainya (misalnya hitungan fokus layar) untuk memutar ulang animasi.
export function useAngkaNaik(target, { durasi = 700, ulang = 0 } = {}) {
  const kurangi = useKurangiGerak();
  const angka = typeof target === 'number' && Number.isFinite(target);
  const [tampil, setTampil] = useState(angka ? 0 : target);
  const nilai = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!angka) { setTampil(target); return undefined; }
    if (kurangi || target === 0) { setTampil(target); return undefined; }
    nilai.setValue(0);
    const id = nilai.addListener(({ value }) => setTampil(Math.round(value)));
    const anim = Animated.timing(nilai, { toValue: target, duration: durasi, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    anim.start(() => setTampil(target));
    return () => { anim.stop(); nilai.removeListener(id); };
  }, [target, angka, kurangi, durasi, nilai, ulang]);
  return tampil;
}
