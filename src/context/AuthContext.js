import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Api from '../services/ApiService';
import { buatTokenStore } from '../utils/tokenStore';
import { statusAkun } from '../utils/akunPeran';

const AuthContext = createContext(null);

const tokenStore = buatTokenStore({ secure: SecureStore, storage: AsyncStorage, isWeb: Platform.OS === 'web' });

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(null); // { token, user }
  const [loading, setLoading] = useState(true);
  const [pesanKeluar, setPesanKeluar] = useState(''); // ditampilkan di layar Masuk setelah logout otomatis
  const authRef = useRef(null);
  authRef.current = auth;

  const simpan = useCallback(async (data) => {
    setAuth(data);
    if (data) await tokenStore.simpanSesi(data);
    else await tokenStore.hapusSesi();
  }, []);

  const logout = useCallback(async (pesan = '') => {
    setPesanKeluar(pesan);
    await simpan(null);
  }, [simpan]);

  // Respons 401 dari API JejakTumbuh saat sudah login berarti sesi habis
  useEffect(() => {
    Api.aturSaatSesiHabis((token) => {
      if (authRef.current && authRef.current.token === token) {
        logout('Sesi login kamu sudah habis. Silakan masuk lagi.');
      }
    });
    return () => Api.aturSaatSesiHabis(null);
  }, [logout]);

  // Saat aplikasi dibuka: muat sesi tersimpan, lalu segarkan token dan data akun (termasuk role).
  // Tanpa internet, data tersimpan tetap dipakai. Kalau token ditolak (401), logout lewat aturSaatSesiHabis.
  useEffect(() => {
    let aktif = true;
    (async () => {
      const sesi = await tokenStore.muatSesi();
      if (!aktif) return;
      setAuth(sesi);
      setLoading(false);
      if (!sesi) return;
      try {
        const res = await Api.refreshAuth(sesi.token);
        if (aktif && res?.token && res?.record && authRef.current?.token === sesi.token) {
          await simpan({ token: res.token, user: res.record });
        }
      } catch (e) {
        console.log('auth-refresh gagal:', e.status || '', e.kode || '');
      }
    })();
    return () => { aktif = false; };
  }, [simpan]);

  const login = useCallback(async (email, password) => {
    const res = await Api.login(email, password);
    setPesanKeluar('');
    await simpan({ token: res.token, user: res.record });
  }, [simpan]);

  // body: hasil bodyDaftar (berisi email dan password untuk login sesudahnya)
  const register = useCallback(async (body) => {
    await Api.register(body);
    await login(body.email, body.password);
  }, [login]);

  // Ambil ulang data akun (status verifikasi, profil dokter) lewat auth-refresh.
  // Dipakai tombol "Cek lagi" di layar status akun dan saat layar Akun ditarik ke bawah.
  const segarkanAkun = useCallback(async () => {
    const cur = authRef.current;
    if (!cur) return null;
    const res = await Api.refreshAuth(cur.token);
    if (res?.token && res?.record && authRef.current?.token === cur.token) {
      await simpan({ token: res.token, user: res.record });
    }
    return res?.record || null;
  }, [simpan]);

  // Perbarui data akun setelah edit profil
  const perbaruiUser = useCallback(async (user) => {
    const cur = authRef.current;
    if (!cur) return;
    const baru = { ...cur, user: { ...cur.user, ...user } };
    setAuth(baru);
    await tokenStore.simpanUser(baru.user);
  }, []);

  // Ganti password membuat token lama tidak berlaku, jadi langsung login ulang dengan password baru
  const gantiPassword = useCallback(async ({ oldPassword, password }) => {
    const cur = authRef.current;
    await Api.changePassword(cur.token, cur.user.id, { oldPassword, password });
    await login(cur.user.email, password);
  }, [login]);

  const value = useMemo(() => ({
    auth, loading, login, register, logout: () => logout(''), perbaruiUser, gantiPassword, pesanKeluar, segarkanAkun,
    role: auth?.user?.role || 'orang_tua',
    // 'aktif' | 'menunggu' | 'ditolak'. Dokter dan petugas yang belum aktif hanya melihat layar status dan Akun.
    statusAkun: statusAkun(auth?.user),
  }), [auth, loading, login, register, logout, perbaruiUser, gantiPassword, pesanKeluar, segarkanAkun]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
