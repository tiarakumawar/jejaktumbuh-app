// Tes penyimpanan sesi login (SecureStore + AsyncStorage) memakai tiruan. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buatTokenStore, KUNCI_LAMA, KUNCI_TOKEN, KUNCI_USER } from '../src/utils/tokenStore.js';

// Tiruan AsyncStorage
function tiruanStorage(awal = {}, { gagal = [] } = {}) {
  const data = new Map(Object.entries(awal));
  const cek = (aksi) => { if (gagal.includes(aksi)) throw new Error(`${aksi} gagal`); };
  return {
    data,
    async getItem(k) { cek('getItem'); return data.has(k) ? data.get(k) : null; },
    async setItem(k, v) { cek('setItem'); data.set(k, v); },
    async removeItem(k) { cek('removeItem'); data.delete(k); },
  };
}

// Tiruan expo-secure-store
function tiruanSecure(awal = {}, { gagal = [] } = {}) {
  const data = new Map(Object.entries(awal));
  const cek = (aksi) => { if (gagal.includes(aksi)) throw new Error(`${aksi} gagal`); };
  return {
    data,
    async getItemAsync(k) { cek('get'); return data.has(k) ? data.get(k) : null; },
    async setItemAsync(k, v) { cek('set'); data.set(k, v); },
    async deleteItemAsync(k) { cek('delete'); data.delete(k); },
  };
}

const USER = { id: 'u1', name: 'Demo', role: 'orang_tua' };

test('simpan lalu muat sesi: token di SecureStore, record di AsyncStorage', async () => {
  const secure = tiruanSecure();
  const storage = tiruanStorage();
  const t = buatTokenStore({ secure, storage, isWeb: false });
  assert.equal(await t.simpanSesi({ token: 'abc', user: USER }), true);
  assert.equal(secure.data.get(KUNCI_TOKEN), 'abc');
  assert.equal(storage.data.has(KUNCI_TOKEN), false);
  assert.deepEqual(JSON.parse(storage.data.get(KUNCI_USER)), USER);
  assert.deepEqual(await t.muatSesi(), { token: 'abc', user: USER });
});

test('belum pernah login: hasilnya null', async () => {
  const t = buatTokenStore({ secure: tiruanSecure(), storage: tiruanStorage(), isWeb: false });
  assert.equal(await t.muatSesi(), null);
});

test('logout menghapus token dan record', async () => {
  const secure = tiruanSecure({ [KUNCI_TOKEN]: 'abc' });
  const storage = tiruanStorage({ [KUNCI_USER]: JSON.stringify(USER) });
  const t = buatTokenStore({ secure, storage, isWeb: false });
  await t.hapusSesi();
  assert.equal(secure.data.size, 0);
  assert.equal(storage.data.size, 0);
  assert.equal(await t.muatSesi(), null);
});

test('logout tetap menghapus record walau SecureStore gagal', async () => {
  const secure = tiruanSecure({ [KUNCI_TOKEN]: 'abc' }, { gagal: ['delete'] });
  const storage = tiruanStorage({ [KUNCI_USER]: JSON.stringify(USER) });
  const t = buatTokenStore({ secure, storage, isWeb: false });
  await assert.doesNotReject(t.hapusSesi());
  assert.equal(storage.data.has(KUNCI_USER), false);
});

test('web: token disimpan di AsyncStorage, SecureStore tidak dipakai', async () => {
  const secure = tiruanSecure({}, { gagal: ['get', 'set', 'delete'] });
  const storage = tiruanStorage();
  const t = buatTokenStore({ secure, storage, isWeb: true });
  await t.simpanSesi({ token: 'webtoken', user: USER });
  assert.equal(storage.data.get(KUNCI_TOKEN), 'webtoken');
  assert.deepEqual(await t.muatSesi(), { token: 'webtoken', user: USER });
  await t.hapusSesi();
  assert.equal(storage.data.size, 0);
});

test('peralihan: token lama di AsyncStorage dipindah ke SecureStore lalu dihapus', async () => {
  const secure = tiruanSecure();
  const storage = tiruanStorage({ [KUNCI_LAMA]: JSON.stringify({ token: 'lama', user: USER }) });
  const t = buatTokenStore({ secure, storage, isWeb: false });
  assert.deepEqual(await t.muatSesi(), { token: 'lama', user: USER });
  assert.equal(secure.data.get(KUNCI_TOKEN), 'lama');
  assert.deepEqual(JSON.parse(storage.data.get(KUNCI_USER)), USER);
  assert.equal(storage.data.has(KUNCI_LAMA), false);
  // Dibuka lagi: dibaca dari tempat baru
  assert.deepEqual(await t.muatSesi(), { token: 'lama', user: USER });
});

test('peralihan saat SecureStore gagal: tetap login, data lama tidak dihapus', async () => {
  const secure = tiruanSecure({}, { gagal: ['set'] });
  const storage = tiruanStorage({ [KUNCI_LAMA]: JSON.stringify({ token: 'lama', user: USER }) });
  const t = buatTokenStore({ secure, storage, isWeb: false });
  assert.deepEqual(await t.muatSesi(), { token: 'lama', user: USER });
  assert.equal(storage.data.has(KUNCI_LAMA), true);
});

test('data lama rusak (bukan JSON): dianggap belum login', async () => {
  const storage = tiruanStorage({ [KUNCI_LAMA]: '{rusak' });
  const t = buatTokenStore({ secure: tiruanSecure(), storage, isWeb: false });
  assert.equal(await t.muatSesi(), null);
});

test('record rusak atau tidak ada padahal token ada: dianggap belum login', async () => {
  const secure = tiruanSecure({ [KUNCI_TOKEN]: 'abc' });
  const t1 = buatTokenStore({ secure, storage: tiruanStorage(), isWeb: false });
  assert.equal(await t1.muatSesi(), null);
  const t2 = buatTokenStore({ secure, storage: tiruanStorage({ [KUNCI_USER]: 'xx' }), isWeb: false });
  assert.equal(await t2.muatSesi(), null);
});

test('penyimpanan melempar error saat dibaca: dianggap belum login, tidak crash', async () => {
  const t1 = buatTokenStore({ secure: tiruanSecure({}, { gagal: ['get'] }), storage: tiruanStorage(), isWeb: false });
  assert.equal(await t1.muatSesi(), null);
  const t2 = buatTokenStore({
    secure: tiruanSecure(), storage: tiruanStorage({}, { gagal: ['getItem'] }), isWeb: false,
  });
  assert.equal(await t2.muatSesi(), null);
});

test('simpan gagal: mengembalikan false tanpa melempar error', async () => {
  const t = buatTokenStore({ secure: tiruanSecure({}, { gagal: ['set'] }), storage: tiruanStorage(), isWeb: false });
  assert.equal(await t.simpanSesi({ token: 'a', user: USER }), false);
});
