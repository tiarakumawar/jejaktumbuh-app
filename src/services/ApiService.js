// ApiService: semua pemanggilan API dari aplikasi JejakTumbuh.
// 1. Microservice JejakTumbuh sendiri (growth-service + recommendation-service lewat gateway)
// 2. API kelompok lain (lihat src/config/mitra.js)
// Semua pesan error dibuat di src/utils/pesanError.js (tanpa kode HTTP atau isi HTML).

import { MITRA } from '../config/mitra.js';
import { catat, errorJaringan, errorJejakTumbuh, errorMitra, ErrorRamah, PESAN } from '../utils/pesanError.js';
import { tanggalKeServer } from '../utils/waktu.js';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://jejaktumbuh.stei.fun/api';
const TIMEOUT = 15000;

// Dipanggil AuthContext: respons 401 dari API JejakTumbuh untuk request bertoken berarti sesi habis.
// API mitra tidak pernah memanggil ini.
let saatSesiHabis = null;
export function aturSaatSesiHabis(fn) {
  saatSesiHabis = fn;
}

// Isi respons sebagai JSON; null kalau kosong atau bukan JSON (misalnya halaman HTML Cloudflare)
function bacaJson(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}

// fetch dengan batas waktu 15 detik. Error jaringan diubah menjadi pesan ramah sesuai sumbernya.
async function ambil(url, init, sumber) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    return { res, text };
  } catch (e) {
    const err = errorJaringan(e, sumber);
    catat(`${sumber} gagal tersambung`, err);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function request(baseUrl, path, { method = 'GET', body, token } = {}) {
  const { res, text } = await ambil(baseUrl + path, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }, 'jejaktumbuh');
  const data = bacaJson(text);
  if (res.ok) {
    if (res.status === 204 || !text) return null;
    // 200 tetapi bukan JSON: halaman dari proxy, bukan dari server JejakTumbuh
    if (data === null) {
      const err = new ErrorRamah(PESAN.serverMati, { status: res.status, kode: 'bukan JSON' });
      catat(`${method} ${path}`, err);
      throw err;
    }
    return data;
  }
  const err = errorJejakTumbuh(res.status, data);
  catat(`${method} ${path}`, err);
  if (res.status === 401 && token && saatSesiHabis) saatSesiHabis(token);
  throw err;
}

const own = (path, opts) => request(API_URL, path, opts);
const q = (s) => encodeURIComponent(s);
// Nilai di dalam filter PocketBase: buang tanda kutip supaya filter tidak rusak
const aman = (v) => String(v ?? '').replace(/['"\\]/g, '');
const daftar = async (path, opts) => (await own(path, opts))?.items || [];

// ---------- Akun (growth-service) ----------
// body dari bodyDaftar (utils/akunPeran.js): role dan field profil peran. Dokter dan petugas
// berstatus menunggu_verifikasi sampai admin menyetujui.
export function register(body) {
  return own('/auth/records', { method: 'POST', body });
}

export function login(email, password) {
  return own('/auth/auth-with-password', {
    method: 'POST',
    body: { identity: email, password },
  }); // -> { token, record }
}

// Token baru dan data akun terbaru (termasuk role)
export function refreshAuth(token) {
  return own('/auth/auth-refresh', { method: 'POST', token });
}

// Hanya nama, telepon, dan alamat. role dan facility_id tidak bisa diubah dari aplikasi.
export function updateProfile(token, id, { name, phone, address }) {
  return own(`/auth/records/${id}`, { method: 'PATCH', token, body: { name, phone, address } });
}

// Setelah berhasil, token lama tidak berlaku (AuthContext langsung login ulang)
export function changePassword(token, id, { oldPassword, password }) {
  return own(`/auth/records/${id}`, {
    method: 'PATCH', token, body: { oldPassword, password, passwordConfirm: password },
  });
}

// ---------- Profil anak (growth-service, wajib login) ----------
// Orang tua: anaknya. Petugas: anak berjadwal di fasilitasnya (data dasar). Dokter: anak terkait pesanan/konsultasi.
export function getChildren(token) {
  return daftar('/children?sort=-created&perPage=100', { token });
}

export function getChild(token, id) {
  return own(`/children/${id}`, { token });
}

// Kontrak 1.4.2: facility_id anak TIDAK boleh dikirim lewat /children (403). Faskes diajukan lewat
// /facility-links (ajukanHubungFaskes) dan diisi server setelah petugas menerima.
export function createChild(token, { name, birthDate, sex }) {
  return own('/children', {
    method: 'POST',
    token,
    body: { name, birth_date: tanggalKeServer(birthDate), sex },
  });
}

// facility_id "" mengosongkan puskesmas (sudah diuji di staging; field ini belum tertulis di kontrak PATCH)
export function updateChild(token, id, { name, birthDate, sex }) {
  return own(`/children/${id}`, {
    method: 'PATCH',
    token,
    body: { name, birth_date: tanggalKeServer(birthDate), sex },
  });
}

export function deleteChild(token, id) {
  return own(`/children/${id}`, { method: 'DELETE', token });
}

// Dokter: profil dokter (tempat praktik, biaya, area, layanan yang dibuka). Akun lain dibalas 403.
// Jam konsultasi dan jam dokter ke rumah diubah lewat /service-hours.
export function updateDoctorProfile(token, id, { spesialisasi, tempatPraktik, biayaKonsultasi, biayaHomeService, areaLayanan, terimaKonsultasi, terimaHomeService }) {
  return own(`/auth/records/${id}`, {
    method: 'PATCH',
    token,
    body: {
      spesialisasi,
      tempat_praktik: tempatPraktik,
      biaya_konsultasi: biayaKonsultasi,
      biaya_home_service: biayaHomeService,
      area_layanan: areaLayanan,
      terima_konsultasi: terimaKonsultasi,
      terima_home_service: terimaHomeService,
    },
  });
}

// ---------- Jam layanan faskes dan jam praktik dokter (kontrak 1.4.2, /service-hours) ----------
// Baca tanpa login. serviceId: jam satu layanan faskes. doctorId (+ keperluan): jam praktik dokter.
export function getServiceHours({ serviceId, doctorId, keperluan } = {}) {
  const syarat = [
    serviceId ? `service='${aman(serviceId)}'` : '',
    doctorId ? `doctor='${aman(doctorId)}'` : '',
    keperluan ? `keperluan='${aman(keperluan)}'` : '',
  ].filter(Boolean).join(' && ');
  return daftar(`/service-hours?perPage=200${syarat ? `&filter=${q(syarat)}` : ''}`);
}
// body dari bodyJam (utils/jamLayanan.js)
export function createServiceHour(token, body) {
  return own('/service-hours', { method: 'POST', token, body });
}
export function updateServiceHour(token, id, body) {
  return own(`/service-hours/${id}`, { method: 'PATCH', token, body });
}
export function deleteServiceHour(token, id) {
  return own(`/service-hours/${id}`, { method: 'DELETE', token });
}

// ---------- Penghubungan anak ke faskes (kontrak 1.4.2) ----------
// Orang tua: semua pengajuan anaknya. Petugas: pengajuan ke fasilitasnya (menunggu / diterima).
export function getFacilityLinks(token, { status, childId } = {}) {
  const syarat = [status ? `status='${aman(status)}'` : '', childId ? `child='${aman(childId)}'` : ''].filter(Boolean).join(' && ');
  const filter = syarat ? `&filter=${q(syarat)}` : '';
  return daftar(`/facility-links?sort=-created&perPage=200${filter}`, { token });
}
// Pengajuan menunggu sebelumnya untuk anak itu otomatis dibatalkan server; hubungan lama tetap berlaku
// sampai yang baru diterima.
export function ajukanHubungFaskes(token, { childId, facilityId }) {
  return own('/facility-links', { method: 'POST', token, body: { child: childId, facility_id: facilityId } });
}
// Petugas: diterima / ditolak (alasan wajib). Orang tua: dibatalkan (menunggu) / dilepas (diterima).
export function ubahHubungFaskes(token, id, { status, alasan }) {
  return own(`/facility-links/${id}`, { method: 'PATCH', token, body: { status, ...(alasan ? { alasan } : {}) } });
}

// ---------- Pengukuran + status gizi (growth-service, wajib login) ----------
export async function getMeasurements(token, childId) {
  const filter = q(`child='${aman(childId)}'`);
  const items = await daftar(`/measurements?filter=${filter}&sort=-measured_at,-created&perPage=100`, { token });
  // Pastikan urutan terbaru di atas: tanggal ukur dulu, lalu waktu input kalau tanggalnya sama
  return [...items].sort((a, b) =>
    String(b.measured_at).localeCompare(String(a.measured_at)) || String(b.created).localeCompare(String(a.created)));
}

// Pengukuran terbaru satu anak, atau null
export async function getLatestMeasurement(token, childId) {
  const filter = q(`child='${aman(childId)}'`);
  const items = await daftar(`/measurements?filter=${filter}&sort=-measured_at,-created&perPage=1`, { token });
  return items[0] || null;
}

// Jumlah seluruh pengukuran milik akun ini (PocketBase mengirim totalItems)
export async function countMeasurements(token) {
  const data = await own('/measurements?perPage=1&fields=id', { token });
  return data?.totalItems ?? 0;
}

// Kontrak 1.4.1: appointmentId opsional (hanya jadwal wajib anak itu, menandai jadwal selesai_mandiri);
// posisiUkur opsional ('berbaring' / 'berdiri'), server mengisi koreksi_posisi_cm dan tinggi_terkoreksi_cm.
export function createMeasurement(token, { childId, measuredAt, weightKg, heightCm, posisiUkur, appointmentId }) {
  return own('/measurements', {
    method: 'POST',
    token,
    body: {
      child: childId, measured_at: tanggalKeServer(measuredAt), weight_kg: weightKg, height_cm: heightCm,
      ...(posisiUkur ? { posisi_ukur: posisiUkur } : {}),
      ...(appointmentId ? { appointment: appointmentId } : {}),
    },
  });
}

// Ubah pengukuran yang salah input. Server menghitung ulang usia, z-score, dan status gizi.
export function updateMeasurement(token, id, { measuredAt, weightKg, heightCm, posisiUkur }) {
  return own(`/measurements/${id}`, {
    method: 'PATCH',
    token,
    body: {
      measured_at: tanggalKeServer(measuredAt), weight_kg: weightKg, height_cm: heightCm,
      ...(posisiUkur ? { posisi_ukur: posisiUkur } : {}),
    },
  });
}

export function deleteMeasurement(token, id) {
  return own(`/measurements/${id}`, { method: 'DELETE', token });
}

// ---------- Artikel & fasilitas (recommendation-service, publik) ----------
export function getArticles(category) {
  const filter = category ? `&filter=${q(`category='${aman(category)}'`)}` : '';
  return daftar(`/articles?sort=-created&perPage=50${filter}`);
}

export function getArticle(id) {
  return own(`/articles/${id}`);
}

export function getFacilities(type) {
  const filter = type ? `&filter=${q(`type='${aman(type)}'`)}` : '';
  return daftar(`/facilities?sort=name&perPage=200${filter}`);
}

export function getFacility(id) {
  return own(`/facilities/${id}`);
}

// ---------- Layanan fasilitas (dikelola petugas, dibaca tanpa login) ----------
export function getFacilityServices(facilityId) {
  return daftar(`/facility-services?filter=${q(`facility_id='${aman(facilityId)}'`)}&sort=name&perPage=200`);
}

// facility_id diisi server dari akun petugas
export function createFacilityService(token, { name, schedule, fee }) {
  return own('/facility-services', { method: 'POST', token, body: { name, schedule, fee } });
}

export function updateFacilityService(token, id, { name, schedule, fee }) {
  return own(`/facility-services/${id}`, { method: 'PATCH', token, body: { name, schedule, fee } });
}

export function deleteFacilityService(token, id) {
  return own(`/facility-services/${id}`, { method: 'DELETE', token });
}

// ---------- Jadwal pemeriksaan ----------
// Orang tua: jadwal anaknya. Petugas: semua jadwal di fasilitasnya.
export function getAppointments(token, { childId } = {}) {
  const filter = childId ? `&filter=${q(`child='${aman(childId)}'`)}` : '';
  return daftar(`/appointments?sort=-scheduled_at&perPage=200${filter}`, { token });
}

// Jadwal pemeriksaan wajib berikutnya seorang anak (kontrak 1.4.0, GET /next-checkup?child=...).
// Respons { child, fasilitas_terhubung, jadwal | null, aksi, slot_pindah, catatan }.
// Daftar dokter aktif (tanpa login). jenis: 'konsultasi' atau 'home_service' untuk menyaring.
export function getDoctors(jenis) {
  const saring = jenis === 'konsultasi' ? '&konsultasi=1' : jenis === 'home_service' ? '&home_service=1' : '';
  return daftar(`/doctors?perPage=100${saring}`);
}

// Profil publik satu dokter (tanpa login): jadwal_konsultasi, tersedia_sekarang, tersedia_berikutnya (UTC)
export function getDoctor(doctorId) {
  return own(`/doctors/${encodeURIComponent(doctorId)}`);
}

// Slot home service tersedia seorang dokter (tanpa login). Respons { doctor, from, to, zona_waktu, items }.
export function getDoctorSlots(doctorId) {
  return own(`/doctors/${encodeURIComponent(doctorId)}/slots`);
}

// Panduan menimbang dan mengukur anak (tanpa login, kontrak 1.4.1). usiaBulan 0-228.
export function getPanduanUkur(usiaBulan) {
  return own(`/panduan-ukur?usia_bulan=${encodeURIComponent(usiaBulan)}`);
}

export function getNextCheckup(token, childId) {
  return own(`/next-checkup?child=${encodeURIComponent(childId)}`, { token });
}

export function getAppointment(token, id) {
  return own(`/appointments/${id}`, { token });
}

// Kontrak 1.4.2: service wajib; scheduled_at = `mulai` slot dari GET /service-slots (UTC) apa adanya.
export function createAppointment(token, { childId, facilityId, serviceId, scheduledAt, notes }) {
  return own('/appointments', {
    method: 'POST',
    token,
    body: {
      child: childId,
      facility_id: facilityId,
      service: serviceId,
      scheduled_at: scheduledAt,
      ...(notes ? { notes } : {}),
    },
  });
}

// Slot tersedia satu layanan faskes (tanpa login). Respons { service, items: [{ mulai (UTC), tanggal, hari, jam (WIB) }] }.
// Kirim `mulai` apa adanya sebagai scheduled_at.
export function getServiceSlots(serviceId) {
  return own(`/service-slots?service=${q(serviceId)}`);
}

// Pindah jadwal (orang tua atau petugas) ke slot lain layanan yang sama. Tidak bersamaan dengan ubah status.
export function pindahJadwal(token, id, scheduledAt) {
  return own(`/appointments/${id}`, { method: 'PATCH', token, body: { scheduled_at: scheduledAt } });
}

// Orang tua, jadwal wajib yang sudah dikonfirmasi: konfirmasi hadir (tidak bisa ditarik)
export function konfirmasiHadir(token, id) {
  return own(`/appointments/${id}`, { method: 'PATCH', token, body: { konfirmasi_orang_tua: 'hadir' } });
}

// Petugas: dikonfirmasi / ditolak (alasan wajib) / selesai / dibatalkan (jadwal wajib). Orang tua: dibatalkan.
export function updateAppointmentStatus(token, id, { status, statusNote }) {
  return own(`/appointments/${id}`, {
    method: 'PATCH', token, body: { status, ...(statusNote ? { status_note: statusNote } : {}) },
  });
}

// ---------- Home service ----------
export function getHomeVisits(token) {
  return daftar('/home-visits?sort=-created&perPage=200', { token });
}

export function getHomeVisit(token, id) {
  return own(`/home-visits/${id}`, { token });
}

// Kontrak 1.4.0: assigned_doctor wajib; scheduled_at = `mulai` slot dokter (UTC) apa adanya.
// Biaya diambil server dari profil dokter, jadi tidak dikirim.
export function createHomeVisit(token, { childId, doctorId, area, address, scheduledAt, complaint }) {
  return own('/home-visits', {
    method: 'POST',
    token,
    body: { child: childId, assigned_doctor: doctorId, area, ...(address ? { address } : {}), scheduled_at: scheduledAt, complaint },
  });
}

function patchHomeVisit(token, id, body) {
  return own(`/home-visits/${id}`, { method: 'PATCH', token, body });
}

// Orang tua
export const cancelHomeVisit = (token, id) => patchHomeVisit(token, id, { status: 'dibatalkan' });
// Pembayaran SIMULASI: hanya metode dan status lunas, tanpa nomor kartu atau rekening
export const payHomeVisit = (token, id, method) => patchHomeVisit(token, id, { payment_method: method, payment_status: 'lunas' });
// Dokter
// Kontrak 1.4.0: fee diambil dari profil dokter dan tidak boleh dikirim (dokter yang mengirim fee dibalas 403)
export const acceptHomeVisit = (token, id) => patchHomeVisit(token, id, { status: 'diterima' });
export const rejectHomeVisit = (token, id, note) => patchHomeVisit(token, id, { status: 'ditolak', ...(note ? { status_note: note } : {}) });
export const finishHomeVisit = (token, id, note) => patchHomeVisit(token, id, { status: 'selesai', ...(note ? { status_note: note } : {}) });

// ---------- Ringkasan dan tanda sudah dibaca (kontrak 1.5.0) ----------
// Angka badge dan dashboard sesuai peran yang login: { peran, waktu, angka }. Akun belum aktif dibalas 403.
export function getRingkasanSaya(token) {
  return own('/ringkasan-saya', { token });
}
// Hanya orang tua pemilik atau dokter yang dipilih; selain itu 404
export function tandaiKonsulDibaca(token, id) {
  return own(`/consultations/${id}/dibaca`, { method: 'POST', token });
}
// Orang tua pemilik: pengajuan faskes yang ditolak sudah dilihat
export function tandaiPengajuanDilihat(token, id) {
  return own(`/facility-links/${id}/dibaca`, { method: 'POST', token });
}

// ---------- Admin (kontrak 1.5.0, hanya role admin) ----------
// Akun dokter dan petugas (semua status). Field: id, name, email, role, status_akun, alasan_penolakan,
// tanggal_daftar, facility_id/facility_name (petugas), spesialisasi/tempat_praktik (dokter).
export function getAkunAdmin(token) {
  return daftar('/admin/akun?perPage=100', { token });
}
// status: 'aktif' atau 'ditolak' (alasan wajib, maksimal 300 karakter)
export function verifikasiAkun(token, id, { status, alasan }) {
  return own(`/admin/akun/${id}`, {
    method: 'PATCH', token, body: status === 'ditolak' ? { status_akun: 'ditolak', alasan_penolakan: alasan } : { status_akun: 'aktif' },
  });
}

// ---------- Konsultasi ----------
// ---------- Pemantauan admin (kontrak 1.6.0, hanya baca, tanpa data kesehatan) ----------
// path dan query dari utils/pantau.js (pathPantau). Respons utuh: { page, perPage, totalItems, totalPages, items }.
export function getPantau(token, pathDanQuery) {
  return own(pathDanQuery, { token });
}
export function getAdminFaskes(token, page = 1) {
  return own(`/admin/faskes?page=${page}&perPage=100`, { token });
}
export function getAdminFaskesDetail(token, id) {
  return own(`/admin/faskes/${q(id)}`, { token });
}

export function getConsultations(token) {
  return daftar('/consultations?sort=-updated&perPage=200', { token });
}

export function getConsultation(token, id) {
  return own(`/consultations/${id}`, { token });
}

// Kontrak 1.4.0: doctor wajib (dokter aktif yang menerima konsultasi)
export function createConsultation(token, { childId, doctorId, topic, question }) {
  return own('/consultations', { method: 'POST', token, body: { child: childId, doctor: doctorId, topic, question } });
}

export function closeConsultation(token, id) {
  return own(`/consultations/${id}`, { method: 'PATCH', token, body: { status: 'ditutup' } });
}

// Kontrak 1.5.1: bayar (simulasi) dan batalkan, hanya orang tua pemilik selama status menunggu_bayar.
// fee dan paid_at diisi server; jangan dikirim.
export function payConsultation(token, id, method) {
  return own(`/consultations/${id}`, { method: 'PATCH', token, body: { payment_method: method, payment_status: 'lunas' } });
}
export function cancelConsultation(token, id) {
  return own(`/consultations/${id}`, { method: 'PATCH', token, body: { status: 'dibatalkan' } });
}

export function getConsultationMessages(token, consultationId) {
  return daftar(`/consultation-messages?filter=${q(`consultation='${aman(consultationId)}'`)}&sort=created&perPage=500`, { token });
}

// Balasan pertama dokter membuat konsultasi menjadi miliknya ("ambil")
export function sendConsultationMessage(token, consultationId, body) {
  return own('/consultation-messages', { method: 'POST', token, body: { consultation: consultationId, body } });
}

// ---------- Riwayat jajan (hasil CekJajan per anak) ----------
// from, to: "YYYY-MM-DD" (kalender lokal), inklusif
export function getSnackLogs(token, childId, { from, to } = {}) {
  const syarat = [`child='${aman(childId)}'`];
  if (from) syarat.push(`eaten_at >= '${aman(from)} 00:00:00'`);
  if (to) syarat.push(`eaten_at <= '${aman(to)} 23:59:59'`);
  return daftar(`/snack-logs?filter=${q(syarat.join(' && '))}&sort=-eaten_at,-created&perPage=500`, { token });
}

// Angka label gizi per takaran saji yang sama dengan yang dikirim ke CekJajan, plus respons CekJajan apa adanya
export function createSnackLog(token, { childId, eatenAt, name, servingSize, servingUnit, portions, gula, natrium, lemak, hasil }) {
  return own('/snack-logs', {
    method: 'POST',
    token,
    body: {
      child: childId,
      eaten_at: `${eatenAt} 00:00:00`,
      name,
      serving_size: servingSize,
      serving_unit: servingUnit,
      portions,
      gula_g: gula,
      natrium_mg: natrium,
      lemak_g: lemak,
      cekjajan_result: hasil,
    },
  });
}

export function deleteSnackLog(token, id) {
  return own(`/snack-logs/${id}`, { method: 'DELETE', token });
}

export function getSnackSummary(token, childId, { from, to } = {}) {
  const params = [`child=${q(childId)}`];
  if (from) params.push(`from=${q(from)}`);
  if (to) params.push(`to=${q(to)}`);
  return own(`/snack-summary?${params.join('&')}`, { token });
}

// ---------- API kelompok lain ----------
// Respons 401 dari API mitra TIDAK membuat logout (saatSesiHabis tidak dipanggil).
export { MITRA };

// ---------- LiterasiGizi (Kelompok Aiko) ----------
// Semua endpoint /open memakai header X-API-Key dan dibatasi 60 request per menit per key.
// Fungsi di bawah hanya dipanggil saat dibutuhkan (buka layar, mulai kuis, cek jawaban).
const aiko = () => MITRA.find((x) => x.key === 'mitra2');

// URL dan key sudah diisi di .env
export function aikoSiap() {
  const m = aiko();
  return Boolean(m?.baseUrl && m?.apiKey);
}

async function requestAiko(path, body) {
  const m = aiko();
  if (!aikoSiap()) throw new ErrorRamah('Kuis Gizi belum disiapkan di aplikasi ini.', { kode: 'aiko belum diatur' });
  const headers = { Accept: 'application/json', 'X-API-Key': m.apiKey };
  if (body) headers['Content-Type'] = 'application/json';
  const { res, text } = await ambil(m.baseUrl + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  }, 'aiko');
  const data = bacaJson(text);
  if (res.ok && data !== null) return data;
  const err = errorMitra('aiko', res.ok ? 502 : res.status, data);
  catat(`aiko ${path}`, err);
  throw err;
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
export async function cekJajanCepat({ takaranSaji, satuan, gula, natrium, lemak }) {
  const m = MITRA.find((x) => x.key === 'mitra1');
  const params =
    `takaran_saji=${q(takaranSaji)}&satuan_takaran=${q(satuan)}` +
    `&gula_g=${q(gula)}&natrium_mg=${q(natrium)}&lemak_g=${q(lemak)}`;
  const { res, text } = await ambil(`${m.baseUrl}${m.path}?${params}`, { headers: { Accept: 'application/json' } }, 'cekjajan');
  const data = bacaJson(text);
  if (res.ok && data) return data;
  const err = errorMitra('cekjajan', res.ok ? 502 : res.status, data);
  catat('cekjajan', err);
  throw err;
}
