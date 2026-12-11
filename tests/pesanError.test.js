// Tes pemetaan pesan error dan logout otomatis karena 401. Jalankan: npm test
import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  errorJaringan, errorJejakTumbuh, errorMitra, PESAN, pesanServerLayak, pesanUntukPengguna, rapikanPesanServer,
} from '../src/utils/pesanError.js';
import * as Api from '../src/services/ApiService.js';
import { konsulBelumDibalas, konsulSudahDibalas } from '../src/utils/konsultasi.js';

globalThis.__SENYAP_LOG__ = true; // jangan penuhi output tes dengan log debugging

const HTML_CLOUDFLARE = '<!DOCTYPE html><html><head><title>Error 1033</title></head><body>Cloudflare Tunnel error</body></html>';
const TEKNIS = /\b\d{3}\b|<|error|exception|abort|typeerror|html/i;

// Pesan untuk pengguna tidak boleh berisi kode HTTP, nama error teknis, atau HTML
function bersih(pesan) {
  assert.equal(typeof pesan, 'string');
  assert.ok(!TEKNIS.test(pesan), `pesan mengandung hal teknis: ${pesan}`);
}

test('server tidak bisa dihubungi: 502, 503, 504, 520-530, dan respons bukan JSON', () => {
  for (const st of [502, 503, 504, 520, 522, 524, 530]) {
    const e = errorJejakTumbuh(st, { message: 'Bad gateway' });
    assert.equal(e.message, PESAN.serverMati);
    assert.equal(e.status, st);
  }
  assert.equal(errorJejakTumbuh(530, null).message, PESAN.serverMati); // halaman HTML 1033
  assert.equal(errorJejakTumbuh(404, null).message, PESAN.serverMati);
});

test('pemetaan 401, 403, 404, 409, 429, dan kode lain', () => {
  assert.equal(errorJejakTumbuh(401, { message: 'Login diperlukan.' }).message, PESAN.sesiHabis);
  assert.equal(errorJejakTumbuh(403, { message: 'Field role hanya bisa diubah admin.' }).message, 'Field role hanya bisa diubah admin.');
  assert.equal(errorJejakTumbuh(403, { message: 'Only superusers can perform this action.' }).message, PESAN.dilarang);
  assert.equal(errorJejakTumbuh(403, { message: 'Ditolak (kode 403).' }).message, PESAN.dilarang);
  assert.equal(errorJejakTumbuh(404, { message: "The requested resource wasn't found." }).message, PESAN.tidakDitemukan);
  assert.equal(errorJejakTumbuh(409, { message: 'Konsultasi ini baru saja ditangani dokter lain.' }).message, PESAN.bentrok);
  assert.equal(errorJejakTumbuh(429, { message: 'x' }).message, PESAN.terlaluBanyak);
  assert.equal(errorJejakTumbuh(418, {}).message, PESAN.lain);
  assert.equal(errorJejakTumbuh(500, {}).message, PESAN.serverMati);
});

test('400: pesan validasi server dipakai, error field PocketBase diterjemahkan', () => {
  assert.equal(errorJejakTumbuh(400, { message: 'Berat badan harus antara 1 dan 150 kg.', data: {} }).message,
    'Berat badan harus antara 1 dan 150 kg.');
  assert.equal(errorJejakTumbuh(400, { message: 'Failed to authenticate.', data: {} }).message, PESAN.loginGagal);
  const lama = errorJejakTumbuh(400, {
    message: 'Failed to update record.',
    data: { oldPassword: { code: 'validation_invalid_old_password', message: 'Missing or invalid old password.' } },
  });
  assert.equal(lama.message, 'Password lama salah.');
  assert.deepEqual(lama.fields, { oldPassword: 'Password lama salah.' });
  const tel = errorJejakTumbuh(400, { data: { phone: { code: 'validation_invalid_format', message: 'Invalid value format.' } } });
  assert.equal(tel.fields.phone, 'Format nomor telepon belum benar.');
  const pw = errorJejakTumbuh(400, { data: { password: { code: 'validation_min_text_constraint', message: 'Must be at least 8 character(s).' } } });
  assert.equal(pw.message, 'Password minimal 8 karakter.');
  const email = errorJejakTumbuh(400, { data: { email: { code: 'validation_not_unique', message: 'Value must be unique.' } } });
  assert.match(email.message, /Email sudah terdaftar/);
  assert.equal(errorJejakTumbuh(400, { message: 'Failed to create record.', data: {} }).message, PESAN.isianSalah);
  assert.equal(errorJejakTumbuh(422, { message: 'Unprocessable' }).message, PESAN.isianSalah);
});

test('pesanServerLayak menolak bahasa Inggris, kode, dan HTML', () => {
  assert.equal(pesanServerLayak('Anak ini bukan milik akun Anda.'), true);
  assert.equal(pesanServerLayak('Status tidak bisa diubah dari "menunggu" menjadi "selesai" oleh akun petugas.'), true);
  assert.equal(pesanServerLayak('Failed to update record.'), false);
  assert.equal(pesanServerLayak('Terjadi kesalahan (kode 500).'), false);
  assert.equal(pesanServerLayak(HTML_CLOUDFLARE), false);
  assert.equal(pesanServerLayak(''), false);
  assert.equal(pesanServerLayak(undefined), false);
});

test('timeout dan tidak ada koneksi', () => {
  const abort = Object.assign(new Error('The operation was aborted'), { name: 'AbortError' });
  assert.equal(errorJaringan(abort).message, PESAN.timeout);
  assert.equal(errorJaringan(new TypeError('Network request failed')).message, PESAN.offline);
  assert.equal(errorJaringan(new TypeError('fetch failed')).message, PESAN.offline);
  assert.match(errorJaringan(abort, 'cekjajan').message, /Cek Jajanan \(dari kelompok MandaBita\) terlalu lama/);
});

test('API mitra menyebut nama layanannya', () => {
  assert.equal(errorMitra('cekjajan', 530, null).message,
    'Layanan Cek Jajanan (dari kelompok MandaBita) sedang tidak bisa dihubungi. Fitur lain tetap bisa dipakai.');
  assert.equal(errorMitra('aiko', 503, {}).message,
    'Layanan Kuis Gizi (dari kelompok Aiko) sedang tidak bisa dihubungi. Fitur lain tetap bisa dipakai.');
  assert.equal(errorMitra('aiko', 401, { error: { message: 'Invalid API key' } }).message,
    'Kuis Gizi sedang tidak bisa dipakai karena akses ke layanan mitra ditolak.');
  assert.equal(errorMitra('aiko', 429, {}).message, PESAN.terlaluBanyak);
  assert.match(errorMitra('cekjajan', 400, { error: { message: 'Takaran saji harus lebih dari 0.' } }).message,
    /Takaran saji harus lebih dari 0/);
  assert.equal(errorMitra('cekjajan', 422, { detail: [{ loc: ['query', 'gula_g'], msg: 'Input should be greater than or equal to 0' }] }).message,
    'Data label gizi belum benar. Periksa lagi angkanya.');
});

test('semua pesan bebas kode, nama error, dan HTML', () => {
  const contoh = [
    errorJejakTumbuh(530, null), errorJejakTumbuh(401, {}), errorJejakTumbuh(403, { message: 'Forbidden 403' }),
    errorJejakTumbuh(404, {}), errorJejakTumbuh(409, {}), errorJejakTumbuh(429, {}), errorJejakTumbuh(400, { message: HTML_CLOUDFLARE }),
    errorJejakTumbuh(599, {}), errorMitra('cekjajan', 502, null), errorMitra('aiko', 403, {}), errorMitra('aiko', 404, {}),
    errorJaringan(Object.assign(new Error('x'), { name: 'AbortError' })), errorJaringan(new TypeError('Network request failed')),
  ];
  for (const e of contoh) bersih(e.message);
  bersih(pesanUntukPengguna(new TypeError("Cannot read properties of undefined (reading 'id')")));
});

// ---------- Lewat ApiService dengan fetch tiruan ----------
const fetchAsli = globalThis.fetch;
let sesiHabis = [];
const balas = (status, isi, jenis = 'application/json') => async () => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => (typeof isi === 'string' ? isi : JSON.stringify(isi)),
  headers: { get: () => jenis },
});

beforeEach(() => {
  sesiHabis = [];
  Api.aturSaatSesiHabis((token) => sesiHabis.push(token));
});
afterEach(() => {
  globalThis.fetch = fetchAsli;
  Api.aturSaatSesiHabis(null);
});

test('401 dari API JejakTumbuh (bertoken) memicu logout', async () => {
  globalThis.fetch = balas(401, { status: 401, message: 'The request requires valid record authorization token.' });
  await assert.rejects(Api.getChildren('token-lama'), { message: PESAN.sesiHabis });
  assert.deepEqual(sesiHabis, ['token-lama']);
});

test('400 login gagal tidak memicu logout', async () => {
  globalThis.fetch = balas(400, { status: 400, message: 'Failed to authenticate.', data: {} });
  await assert.rejects(Api.login('a@b.id', 'salah'), { message: PESAN.loginGagal });
  assert.deepEqual(sesiHabis, []);
});

test('401 dari LiterasiGizi tidak memicu logout', async () => {
  const m = Api.MITRA.find((x) => x.key === 'mitra2');
  const simpan = { baseUrl: m.baseUrl, apiKey: m.apiKey };
  Object.assign(m, { baseUrl: 'https://aiko.contoh', apiKey: 'kunci-uji' });
  try {
    globalThis.fetch = balas(401, { error: { message: 'Invalid API key' } });
    await assert.rejects(Api.getTopikAiko(), { message: 'Kuis Gizi sedang tidak bisa dipakai karena akses ke layanan mitra ditolak.' });
    assert.deepEqual(sesiHabis, []);
  } finally {
    Object.assign(m, simpan);
  }
});

test('401 dari CekJajan tidak memicu logout', async () => {
  globalThis.fetch = balas(401, { detail: 'Not authenticated' });
  await assert.rejects(Api.cekJajanCepat({ takaranSaji: 30, satuan: 'g', gula: 1, natrium: 1, lemak: 1 }),
    { message: 'Cek Jajanan sedang tidak bisa dipakai karena akses ke layanan mitra ditolak.' });
  assert.deepEqual(sesiHabis, []);
});

test('halaman HTML Cloudflare dari API JejakTumbuh menjadi pesan server tidak terhubung', async () => {
  globalThis.fetch = balas(530, HTML_CLOUDFLARE, 'text/html');
  await assert.rejects(Api.getArticles(''), { message: PESAN.serverMati });
  globalThis.fetch = balas(200, HTML_CLOUDFLARE, 'text/html');
  await assert.rejects(Api.getArticles(''), { message: PESAN.serverMati });
});

test('timeout dan tidak ada koneksi lewat ApiService', async () => {
  globalThis.fetch = async () => { throw Object.assign(new Error('Aborted'), { name: 'AbortError' }); };
  await assert.rejects(Api.getArticles(''), { message: PESAN.timeout });
  globalThis.fetch = async () => { throw new TypeError('Network request failed'); };
  await assert.rejects(Api.getArticles(''), { message: PESAN.offline });
  globalThis.fetch = async () => { throw Object.assign(new Error('Aborted'), { name: 'AbortError' }); };
  await assert.rejects(Api.cekJajanCepat({ takaranSaji: 30, satuan: 'g', gula: 1, natrium: 1, lemak: 1 }),
    { message: /Cek Jajanan \(dari kelompok MandaBita\) terlalu lama merespons/ });
});

test('respons 204 (hapus) berhasil tanpa isi', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 204, text: async () => '' });
  assert.equal(await Api.deleteChild('t', 'x'), null);
});

// ---------- Kontrak backend 1.4.0 ----------
test('konsultasi atau home service tanpa dokter: pesan ramah, bukan nama kolom teknis', () => {
  for (const m of ['Pilih dokter (doctor) untuk konsultasi.', 'Pilih dokter (assigned_doctor) untuk home service.']) {
    const e = errorJejakTumbuh(400, { status: 400, message: m, data: {} });
    assert.equal(e.message, PESAN.perluPilihDokter);
    assert.equal(e.kode, 'perlu_dokter');
    assert.doesNotMatch(e.message, /\(|doctor|\d{3}/);
  }
});

test('nama kolom dalam kurung dibuang dari pesan server', () => {
  assert.equal(rapikanPesanServer('Pilih layanan (service) untuk jadwal pemeriksaan.'), 'Pilih layanan untuk jadwal pemeriksaan.');
  assert.equal(rapikanPesanServer('Isi alamat kasar (area), misalnya kelurahan.'), 'Isi alamat kasar, misalnya kelurahan.');
  assert.equal(rapikanPesanServer('Batas 10% (WHO) tetap.'), 'Batas 10% (WHO) tetap.');
  const e = errorJejakTumbuh(400, { message: 'Pilih layanan (service) untuk jadwal pemeriksaan.' });
  assert.equal(e.message, 'Pilih layanan untuk jadwal pemeriksaan.');
});

test('filter konsultasi dokter cocok untuk kontrak lama dan 1.4.0', () => {
  const saya = 'd1';
  assert.ok(konsulBelumDibalas({ status: 'terbuka', doctor: '' }, saya)); // kontrak lama
  assert.ok(konsulBelumDibalas({ status: 'terbuka', doctor: 'd1' }, saya)); // 1.4.0: dipilih orang tua
  assert.ok(!konsulBelumDibalas({ status: 'terbuka', doctor: 'd2' }, saya));
  assert.ok(konsulSudahDibalas({ status: 'ditangani', doctor: 'd1' }, saya));
  assert.ok(konsulSudahDibalas({ status: 'ditutup', doctor: 'd1' }, saya));
  assert.ok(!konsulSudahDibalas({ status: 'terbuka', doctor: 'd1' }, saya));
});

test('403 akun dokter atau petugas yang belum diverifikasi tampil apa adanya (kontrak 1.4.2)', () => {
  const e = errorJejakTumbuh(403, { status: 403, message: 'Akunmu masih menunggu verifikasi admin.', data: {} });
  assert.equal(pesanUntukPengguna(e), 'Akunmu masih menunggu verifikasi admin.');
  const t = errorJejakTumbuh(403, { status: 403, message: 'Isi alasan penolakan di field alasan.', data: {} });
  assert.equal(pesanUntukPengguna(t), 'Isi alasan penolakan di field alasan.');
});
