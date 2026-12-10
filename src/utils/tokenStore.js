// Penyimpanan sesi login.
// - Token disimpan di SecureStore (terenkripsi di HP). Di web SecureStore tidak ada, jadi pakai AsyncStorage.
// - Data akun (record, termasuk role) disimpan di AsyncStorage karena bukan rahasia dan bisa
//   melebihi batas ukuran SecureStore.
// - Versi lama menyimpan { token, user } di AsyncStorage dengan kunci "jejaktumbuh_auth".
//   Saat dibuka, data itu dipindahkan supaya pengguna tidak ter-logout.
// File ini tidak meng-import modul Expo supaya bisa dites dengan node --test memakai tiruan.

export const KUNCI_TOKEN = 'jejaktumbuh_token';
export const KUNCI_USER = 'jejaktumbuh_user';
export const KUNCI_LAMA = 'jejaktumbuh_auth';

function bacaJson(teks) {
  try {
    return teks ? JSON.parse(teks) : null;
  } catch (_) {
    return null;
  }
}

// secure: { getItemAsync, setItemAsync, deleteItemAsync } (expo-secure-store)
// storage: { getItem, setItem, removeItem } (AsyncStorage)
export function buatTokenStore({ secure, storage, isWeb }) {
  const pakaiStorage = isWeb || !secure;

  async function ambilToken() {
    if (pakaiStorage) return storage.getItem(KUNCI_TOKEN);
    return secure.getItemAsync(KUNCI_TOKEN);
  }

  async function tulisToken(token) {
    if (pakaiStorage) await storage.setItem(KUNCI_TOKEN, token);
    else await secure.setItemAsync(KUNCI_TOKEN, token);
  }

  async function hapusToken() {
    if (pakaiStorage) await storage.removeItem(KUNCI_TOKEN);
    else await secure.deleteItemAsync(KUNCI_TOKEN);
  }

  // Pindahkan sesi versi lama. Kunci lama baru dihapus setelah token berhasil ditulis,
  // jadi kalau penulisan gagal sesi tetap jalan dan peralihan dicoba lagi saat aplikasi dibuka berikutnya.
  async function pindahkanSesiLama() {
    const lama = bacaJson(await storage.getItem(KUNCI_LAMA));
    if (!lama?.token || !lama?.user) return null;
    try {
      await tulisToken(lama.token);
      await storage.setItem(KUNCI_USER, JSON.stringify(lama.user));
      await storage.removeItem(KUNCI_LAMA);
    } catch (_) {
      // dibiarkan, dicoba lagi lain kali
    }
    return { token: lama.token, user: lama.user };
  }

  // Hasil: { token, user } atau null (belum login). Tidak pernah melempar error.
  async function muatSesi() {
    try {
      const token = await ambilToken();
      if (token) {
        const user = bacaJson(await storage.getItem(KUNCI_USER));
        if (user && typeof user === 'object') return { token, user };
        // Token tanpa data akun: role tidak diketahui, anggap belum login
        return null;
      }
      return await pindahkanSesiLama();
    } catch (_) {
      return null;
    }
  }

  // Hasil true kalau tersimpan. Kalau gagal, sesi tetap jalan selama aplikasi terbuka.
  async function simpanSesi({ token, user }) {
    try {
      await tulisToken(token);
      await storage.setItem(KUNCI_USER, JSON.stringify(user));
      return true;
    } catch (_) {
      return false;
    }
  }

  // Simpan data akun saja (misalnya setelah edit profil)
  async function simpanUser(user) {
    try {
      await storage.setItem(KUNCI_USER, JSON.stringify(user));
      return true;
    } catch (_) {
      return false;
    }
  }

  async function hapusSesi() {
    for (const langkah of [hapusToken, () => storage.removeItem(KUNCI_USER), () => storage.removeItem(KUNCI_LAMA)]) {
      try {
        await langkah();
      } catch (_) {
        // lanjutkan ke langkah berikutnya
      }
    }
  }

  return { muatSesi, simpanSesi, simpanUser, hapusSesi };
}
