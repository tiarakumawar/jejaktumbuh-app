// ApiService: semua pemanggilan API dari aplikasi JejakTumbuh.
// 1. Microservice JejakTumbuh sendiri (growth-service + recommendation-service lewat gateway)
// 2. API kelompok lain (lihat src/config/mitra.js)

import { MITRA } from '../config/mitra';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://jejaktumbuh.stei.fun/api';

async function request(baseUrl, path, { method = 'GET', body, token, timeout = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(baseUrl + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = { message: text };
    }
    if (!res.ok) {
      throw new Error(pesanError(data, res.status));
    }
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Server tidak merespons. Periksa koneksi internet.');
    if (e.message === 'Network request failed') throw new Error('Tidak bisa terhubung ke server.');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

// Pesan dari error validasi per field PocketBase (data.data), atau null kalau tidak ada
function pesanField(data) {
  const rincian = data?.data;
  if (!rincian || typeof rincian !== 'object') return null;
  const first = Object.entries(rincian)[0];
  if (!first) return null;
  const [field, info] = first;
  if (field === 'email' && info?.code === 'validation_not_unique') return 'Email sudah terdaftar.';
  if (info?.message) return `${field}: ${info.message}`;
  return null;
}

// Ubah pesan error PocketBase menjadi kalimat yang mudah dibaca
function pesanError(data, status) {
  const field = pesanField(data);
  if (field) return field;
  if (status === 400 && data?.message === 'Failed to authenticate.') return 'Email atau password salah.';
  if (status === 401) return 'Sesi login habis. Silakan login ulang.';
  if (status === 403) return 'Kamu tidak punya akses ke data ini.';
  // Pesan dari server (misalnya validasi usia, berat, dan tinggi) ditampilkan apa adanya
  return data?.message || `Terjadi kesalahan (kode ${status}).`;
}

const own = (path, opts) => request(API_URL, path, opts);
const q = (s) => encodeURIComponent(s);

// ---------- Akun (growth-service) ----------
export function register({ name, email, password }) {
  return own('/auth/records', {
    method: 'POST',
    body: { name, email, password, passwordConfirm: password },
  });
}

export function login(email, password) {
  return own('/auth/auth-with-password', {
    method: 'POST',
    body: { identity: email, password },
  }); // -> { token, record }
}

// ---------- Profil anak (growth-service, wajib login) ----------
export async function getChildren(token) {
  const data = await own('/children?sort=-created&perPage=50', { token });
  return data.items;
}

export function createChild(token, { name, birthDate, sex }) {
  return own('/children', {
    method: 'POST',
    token,
    body: { name, birth_date: `${birthDate} 00:00:00.000Z`, sex },
  });
}

export function deleteChild(token, id) {
  return own(`/children/${id}`, { method: 'DELETE', token });
}

// ---------- Pengukuran + status gizi (growth-service, wajib login) ----------
export async function getMeasurements(token, childId) {
  const filter = q(`child='${childId}'`);
  const data = await own(`/measurements?filter=${filter}&sort=-measured_at,-created&perPage=100`, { token });
  // Pastikan urutan terbaru di atas: tanggal ukur dulu, lalu waktu input kalau tanggalnya sama
  return [...data.items].sort((a, b) =>
    String(b.measured_at).localeCompare(String(a.measured_at)) || String(b.created).localeCompare(String(a.created)));
}

// Jumlah seluruh pengukuran milik akun ini (PocketBase mengirim totalItems)
export async function countMeasurements(token) {
  const data = await own('/measurements?perPage=1&fields=id', { token });
  return data.totalItems;
}

export function createMeasurement(token, { childId, measuredAt, weightKg, heightCm }) {
  return own('/measurements', {
    method: 'POST',
    token,
    body: {
      child: childId,
      measured_at: `${measuredAt} 00:00:00.000Z`,
      weight_kg: weightKg,
      height_cm: heightCm,
    },
  });
}

// Ubah pengukuran yang salah input. Server menghitung ulang usia, z-score, dan status gizi.
export function updateMeasurement(token, id, { measuredAt, weightKg, heightCm }) {
  return own(`/measurements/${id}`, {
    method: 'PATCH',
    token,
    body: {
      measured_at: `${measuredAt} 00:00:00.000Z`,
      weight_kg: weightKg,
      height_cm: heightCm,
    },
  });
}

export function deleteMeasurement(token, id) {
  return own(`/measurements/${id}`, { method: 'DELETE', token });
}

// ---------- Artikel & fasilitas (recommendation-service, publik) ----------
export async function getArticles(category) {
  const kondisi = q(`category='${category}'`);
  const filter = category ? `&filter=${kondisi}` : '';
  const data = await own(`/articles?sort=-created&perPage=50${filter}`);
  return data.items;
}

export function getArticle(id) {
  return own(`/articles/${id}`);
}

export async function getFacilities(type) {
  const kondisi = q(`type='${type}'`);
  const filter = type ? `&filter=${kondisi}` : '';
  const data = await own(`/facilities?sort=name&perPage=50${filter}`);
  return data.items;
}

// ---------- API kelompok lain ----------
export { MITRA };

// Baca isi respons sebagai JSON; null kalau kosong atau bukan JSON
async function bacaJson(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch (_) {
    return null; // bukan JSON (misalnya halaman error Cloudflare), diperlakukan seperti tanpa isi
  }
}

// Ubah error timeout dan jaringan mati menjadi pesan yang jelas; error lain diteruskan apa adanya
function errorKoneksi(e, nama) {
  if (e.name === 'AbortError') return new Error(`${nama} tidak merespons dalam 15 detik. Periksa koneksi internet lalu coba lagi.`);
  if (e.message === 'Network request failed') return new Error(`Tidak bisa terhubung ke ${nama}. Periksa koneksi internet.`);
  return e;
}

// ---------- LiterasiGizi (Kelompok Aiko) ----------
// Semua endpoint /open memakai header X-API-Key dan dibatasi 60 request per menit per key.
// Fungsi di bawah hanya dipanggil saat dibutuhkan (buka layar, mulai kuis, cek jawaban).
const aiko = () => MITRA.find((x) => x.key === 'mitra2');

// URL dan key sudah diisi di .env
export function aikoSiap() {
  const m = aiko();
  return Boolean(m?.baseUrl && m?.apiKey);
}

function pesanErrorAiko(status, data) {
  const pesanServer = data?.error?.message;
  if (status === 401 || status === 403) return 'Akses ke LiterasiGizi ditolak. API key tidak valid atau belum diizinkan.';
  if (status === 429) return 'Terlalu banyak permintaan ke LiterasiGizi. Tunggu satu menit lalu coba lagi.';
  if (status === 400 || status === 404) return pesanServer || 'Permintaan ke LiterasiGizi tidak valid.';
  if (status >= 500) return 'Layanan LiterasiGizi sedang tidak aktif. Coba lagi nanti.';
  return pesanServer || `LiterasiGizi membalas dengan kesalahan (kode ${status}).`;
}

async function requestAiko(path, body) {
  const m = aiko();
  if (!aikoSiap()) throw new Error('URL atau API key LiterasiGizi belum diisi di file .env.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const headers = { Accept: 'application/json', 'X-API-Key': m.apiKey };
  if (body) headers['Content-Type'] = 'application/json';
  try {
    const res = await fetch(m.baseUrl + path, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await bacaJson(res);
    if (res.ok && data !== null) return data;
    throw new Error(pesanErrorAiko(res.status, data));
  } catch (e) {
    throw errorKoneksi(e, 'LiterasiGizi');
  } finally {
    clearTimeout(timer);
  }
}

// Daftar topik kuis, berupa array teks
export async function getTopikAiko() {
  const data = await requestAiko('/open/topics');
  return Array.isArray(data) ? data : [];
}

// Soal tanpa kunci: [{ id, text, options, difficulty, topic, image_url }]
export async function getKuisAiko({ topic, grade, limit = 5 }) {
  const params = [`limit=${q(limit)}`];
  if (topic) params.push(`topic=${q(topic)}`);
  if (grade) params.push(`grade=${q(grade)}`);
  const data = await requestAiko(`/open/quizzes?${params.join('&')}`);
  return Array.isArray(data) ? data : [];
}

// Cek satu jawaban. chosenIndex dimulai dari 0. Hasil: { isCorrect, correctIndex, explanation }
export function cekJawabanAiko({ questionId, chosenIndex }) {
  return requestAiko('/open/quizzes/check', { questionId, chosenIndex });
}

// ---------- CekJajan (Kelompok MandaBita) ----------
// Endpoint publik tanpa login, dibatasi 60 request per menit per IP.
// Karena itu fungsi ini hanya dipanggil saat tombol "Nilai Jajanan" ditekan.

// Ubah isi "detail" dari error 422 menjadi kalimat yang mudah dibaca
function pesanDetail(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : '';
        return field ? `${field}: ${d.msg}` : d.msg;
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

// Pesan untuk respons CekJajan yang tidak berhasil
function pesanErrorCekJajan(status, data) {
  // Validasi CekJajan: 400 dengan { error: { message } } (sudah berbahasa Indonesia),
  // atau 422 dengan field "detail"
  if (status === 400 || status === 422) {
    const isi = data?.error?.message || pesanDetail(data?.detail);
    const tambahan = isi ? `\n${isi}` : '';
    return `Data label gizi tidak valid.${tambahan}`;
  }
  if (status === 429) return 'Terlalu banyak permintaan ke CekJajan. Tunggu satu menit lalu coba lagi.';
  if (status === 530 || status === 502 || status === 503) {
    return 'Layanan CekJajan sedang tidak aktif. Coba lagi nanti.';
  }
  return `CekJajan membalas dengan kesalahan (kode ${status}).`;
}

export async function cekJajanCepat({ takaranSaji, satuan, gula, natrium, lemak }) {
  const m = MITRA.find((x) => x.key === 'mitra1');
  const params =
    `takaran_saji=${q(takaranSaji)}&satuan_takaran=${q(satuan)}` +
    `&gula_g=${q(gula)}&natrium_mg=${q(natrium)}&lemak_g=${q(lemak)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(`${m.baseUrl}${m.path}?${params}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const data = await bacaJson(res);
    if (res.ok && data) return data;
    throw new Error(pesanErrorCekJajan(res.status, data));
  } catch (e) {
    throw errorKoneksi(e, 'CekJajan');
  } finally {
    clearTimeout(timer);
  }
}
