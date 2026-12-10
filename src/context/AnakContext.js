// Daftar anak milik orang tua dan anak yang sedang dipilih di Beranda.
// Anak terpilih dipakai di Beranda, Kuis Gizi, dan sebagai bawaan saat menyimpan riwayat jajan.
// Pilihan disimpan per akun di AsyncStorage supaya tidak hilang saat aplikasi dibuka ulang.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Api from '../services/ApiService';
import { useAuth } from './AuthContext';
import { kunciAnakTerpilih, tentukanAnakTerpilih } from '../utils/anakTerpilih';
import { kunciTema, temaDariKode, tentukanTema } from '../utils/temaAnak';
import { pesanUntukPengguna } from '../utils/pesanError';

const AnakContext = createContext(null);

export function AnakProvider({ children }) {
  const { auth, role } = useAuth();
  const token = auth?.token;
  const userId = auth?.user?.id;
  const aktif = Boolean(token) && role === 'orang_tua';
  const [anak, setAnak] = useState(null); // null = belum dimuat
  const [error, setError] = useState('');
  const [idTersimpan, setIdTersimpan] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [pilihanTema, setPilihanTema] = useState({}); // id anak -> kode tema yang dipilih orang tua
  const temaRef = useRef(pilihanTema);
  temaRef.current = pilihanTema;
  const tokenRef = useRef(token);
  tokenRef.current = token;

  const muatUlang = useCallback(async () => {
    if (!aktif) return;
    const t = token;
    setMemuat(true);
    setError('');
    try {
      const daftar = await Api.getChildren(t);
      if (tokenRef.current === t) setAnak(daftar);
    } catch (e) {
      if (tokenRef.current === t) setError(pesanUntukPengguna(e));
    } finally {
      setMemuat(false);
    }
  }, [aktif, token]);

  // Ganti akun atau logout: kosongkan, lalu muat pilihan tersimpan dan daftar anak
  useEffect(() => {
    setAnak(null);
    setError('');
    setIdTersimpan(null);
    setPilihanTema({});
    if (!aktif || !userId) return;
    let hidup = true;
    AsyncStorage.getItem(kunciAnakTerpilih(userId))
      .then((id) => { if (hidup) setIdTersimpan(id); })
      .catch(() => {});
    AsyncStorage.getItem(kunciTema(userId))
      .then((isi) => { if (hidup && isi) setPilihanTema(JSON.parse(isi) || {}); })
      .catch(() => {});
    muatUlang();
    return () => { hidup = false; };
  }, [aktif, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const pilih = useCallback(async (id) => {
    setIdTersimpan(id);
    if (!userId) return;
    try {
      await AsyncStorage.setItem(kunciAnakTerpilih(userId), id);
    } catch (_) {
      // gagal menyimpan: pilihan tetap berlaku selama aplikasi terbuka
    }
  }, [userId]);

  // Warna tema kartu per anak, disimpan di HP saja (tidak dikirim ke backend)
  const aturTema = useCallback(async (childId, kode) => {
    const baru = { ...temaRef.current, [childId]: kode };
    temaRef.current = baru;
    setPilihanTema(baru);
    if (!userId) return;
    try {
      await AsyncStorage.setItem(kunciTema(userId), JSON.stringify(baru));
    } catch (_) {
      // gagal menyimpan: warna tetap berlaku selama aplikasi terbuka
    }
  }, [userId]);
  const petaTema = useMemo(() => tentukanTema(anak || [], pilihanTema), [anak, pilihanTema]);
  // Anak di luar daftar (misalnya dibuka dokter) memakai warna pertama
  const temaUntuk = useCallback((child) => temaDariKode(child && petaTema[child.id]), [petaTema]);

  const terpilih = tentukanAnakTerpilih(anak, idTersimpan);
  const value = useMemo(() => ({ anak, error, memuat, terpilih, pilih, muatUlang, temaUntuk, aturTema, petaTema }),
    [anak, error, memuat, terpilih, pilih, muatUlang, temaUntuk, aturTema, petaTema]);
  return <AnakContext.Provider value={value}>{children}</AnakContext.Provider>;
}

export const useAnak = () => useContext(AnakContext);
