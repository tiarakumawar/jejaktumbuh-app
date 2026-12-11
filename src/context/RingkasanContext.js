// Angka badge notifikasi dan dashboard dari GET /ringkasan-saya (kontrak 1.5.0).
// Dimuat saat login, saat aplikasi kembali dari latar belakang, saat pindah layar (paling sering tiap 3 detik),
// saat layar ditarik ke bawah, dan sesudah aksi yang mengubah angka (memanggil `muat()`).
// Akun dokter dan petugas yang belum aktif tidak memanggilnya (server membalas 403).
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from './AuthContext';
import { angkaRingkasan, badgeTab } from '../utils/ringkasan';
import { hitungMenungguBayar } from '../utils/konsulBayar';

const RingkasanContext = createContext(null);
const JEDA_MIN_MS = 3000;

// Panggil fn setiap aplikasi kembali dari latar belakang ke layar depan
export function useSaatAktif(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let sebelum = AppState.currentState;
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active' && sebelum !== 'active') ref.current?.();
      sebelum = st;
    });
    return () => sub.remove();
  }, []);
}

export function RingkasanProvider({ children }) {
  const { auth, role, statusAkun } = useAuth();
  const token = auth?.token;
  const aktif = Boolean(token) && statusAkun === 'aktif';
  const [data, setData] = useState(null); // { peran, waktu, angka }
  const terakhir = useRef(0);
  const urutan = useRef(0);

  // paksa false: lewati kalau baru saja dimuat (dipakai saat pindah layar)
  const muat = useCallback(async ({ paksa = true } = {}) => {
    if (!aktif) return null;
    if (!paksa && Date.now() - terakhir.current < JEDA_MIN_MS) return null;
    terakhir.current = Date.now();
    const ke = ++urutan.current;
    try {
      // Orang tua: /ringkasan-saya tidak menghitung konsultasi menunggu bayar, jadi dihitung dari daftar
      // konsultasinya sendiri (gagal memuat daftar: dianggap 0, badge lain tetap tampil).
      const [r, konsul] = await Promise.all([
        Api.getRingkasanSaya(token),
        role === 'orang_tua' ? Api.getConsultations(token).catch(() => null) : null,
      ]);
      const hasil = role === 'orang_tua' ? { ...r, lokal: { konsultasi_menunggu_bayar: hitungMenungguBayar(konsul) } } : r;
      if (ke === urutan.current) setData(hasil);
      return hasil;
    } catch (e) {
      // Gagal memuat angka tidak mengganggu layar lain: badge tetap memakai angka terakhir
      console.log('ringkasan-saya gagal:', e.status || '', e.kode || '');
      return null;
    }
  }, [aktif, token, role]);

  // Ganti akun atau keluar: kosongkan angka lama, lalu muat untuk akun baru
  const idAkun = auth?.user?.id;
  useEffect(() => { setData(null); }, [idAkun, aktif]);
  useEffect(() => { muat(); }, [muat]);
  useSaatAktif(() => muat());

  const value = useMemo(() => ({
    ringkasan: data,
    angka: data?.angka || {},
    muat,
    muatJikaPerlu: () => muat({ paksa: false }),
    badgeTab: badgeTab(role, data),
    jumlah: (kunci) => angkaRingkasan(data, kunci),
  }), [data, muat, role]);
  return <RingkasanContext.Provider value={value}>{children}</RingkasanContext.Provider>;
}

const KOSONG = { ringkasan: null, angka: {}, muat: async () => null, muatJikaPerlu: () => {}, badgeTab: {}, jumlah: () => 0 };
export const useRingkasan = () => useContext(RingkasanContext) || KOSONG;
