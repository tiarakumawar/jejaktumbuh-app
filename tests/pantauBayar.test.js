import test from 'node:test';
import assert from 'node:assert/strict';
import {
  badgeBayarKonsul, BIAYA_BELUM_DICANTUMKAN, bisaBatalKonsul, bisaBayarKonsul, hitungMenungguBayar, langkahKonsul, perluBayar, teksBiayaKonsul,
} from '../src/utils/konsulBayar.js';
import { bisaBalasKonsul, bisaTutupKonsul } from '../src/utils/status.js';
import {
  adaHalamanLagi, gabungHalaman, gridDua, kartuFaskes, kartuPantau, kotakFaskes, labelStatusPantau, pathPantau, ringkasFaskes, saringanJenis,
  stripBayar, teksJamLayanan,
} from '../src/utils/pantau.js';

// Contoh respons kontrak 1.5.1 (POST /consultations)
const BERBIAYA = { id: 'k1', status: 'menunggu_bayar', fee: 50000, payment_status: 'belum_bayar', payment_method: '', paid_at: '', doctor: 'd1' };
const LUNAS = { ...BERBIAYA, status: 'terbuka', payment_status: 'lunas', payment_method: 'e_wallet', paid_at: '2026-12-11 10:00:00.000Z' };
const GRATIS = { id: 'k2', status: 'terbuka', fee: 0, payment_status: '', doctor: 'd2' };

test('langkah pembayaran konsultasi menurut fee dan status', () => {
  assert.equal(langkahKonsul(BERBIAYA), 'bayar');
  assert.equal(langkahKonsul(LUNAS), 'terkirim');
  assert.equal(langkahKonsul(GRATIS), 'terkirim');
  assert.equal(langkahKonsul({ ...LUNAS, status: 'ditangani' }), 'terkirim');
  assert.equal(langkahKonsul({ ...BERBIAYA, status: 'dibatalkan' }), 'dibatalkan');
  assert.equal(langkahKonsul(null), 'memuat');
  // Ringkasan sebelum mengirim: biaya dari profil dokter
  assert.equal(perluBayar({ biaya_konsultasi: 50000 }), true);
  assert.equal(perluBayar({ biaya_konsultasi: 0 }), false);
  assert.equal(perluBayar(null), false);
  assert.equal(teksBiayaKonsul(0), BIAYA_BELUM_DICANTUMKAN);
  assert.equal(teksBiayaKonsul('abc'), 'Biaya belum dicantumkan dokter');
  assert.match(teksBiayaKonsul(50000), /^Rp50.000$/);
});

test('badge pembayaran konsultasi dan aksi orang tua', () => {
  assert.deepEqual(badgeBayarKonsul(BERBIAYA), { label: 'Menunggu bayar', tone: 'orange' });
  assert.deepEqual(badgeBayarKonsul(LUNAS), { label: 'Lunas', tone: 'green' });
  assert.equal(badgeBayarKonsul(GRATIS), null);
  assert.equal(badgeBayarKonsul({ ...BERBIAYA, status: 'dibatalkan' }), null);
  assert.equal(badgeBayarKonsul({ status: 'ditutup' }), null); // data sebelum 1.5.1 tanpa fee
  assert.equal(bisaBayarKonsul(BERBIAYA, 'orang_tua'), true);
  assert.equal(bisaBatalKonsul(BERBIAYA, 'orang_tua'), true);
  assert.equal(bisaBayarKonsul(BERBIAYA, 'dokter'), false);
  assert.equal(bisaBayarKonsul(LUNAS, 'orang_tua'), false);
  assert.equal(hitungMenungguBayar([BERBIAYA, LUNAS, GRATIS, { status: 'menunggu_bayar' }]), 2);
  assert.equal(hitungMenungguBayar(null), 0);
  // Menunggu bayar dan dibatalkan tidak bisa dibalas atau ditutup
  assert.equal(bisaBalasKonsul(BERBIAYA, 'orang_tua', 'p'), false);
  assert.equal(bisaTutupKonsul(BERBIAYA, 'orang_tua', 'p'), false);
  assert.equal(bisaBalasKonsul({ ...BERBIAYA, status: 'dibatalkan' }, 'orang_tua', 'p'), false);
  assert.equal(bisaBalasKonsul(LUNAS, 'orang_tua', 'p'), true);
});

test('saringan pantau: status per jenis, rentang tanggal, halaman', () => {
  assert.equal(pathPantau('konsultasi').path, '/admin/pantau/konsultasi?page=1&perPage=30');
  assert.equal(pathPantau('konsultasi', { status: 'menunggu_bayar', dari: '2026-12-01', sampai: '2026-12-31' }, 2).path,
    '/admin/pantau/konsultasi?page=2&perPage=30&status=menunggu_bayar&dari=2026-12-01&sampai=2026-12-31');
  // Pengukuran memakai kunci sumber
  assert.equal(pathPantau('pengukuran', { status: 'mandiri' }).path, '/admin/pantau/pengukuran?page=1&perPage=30&sumber=mandiri');
  // Status yang bukan milik jenis itu dibuang
  assert.equal(pathPantau('kunjungan', { status: 'ditangani' }).path, '/admin/pantau/kunjungan?page=1&perPage=30');
  // perPage maksimal 100, halaman minimal 1
  assert.equal(pathPantau('jadwal', {}, 0, 500).path, '/admin/pantau/jadwal?page=1&perPage=100');
  assert.match(pathPantau('jadwal', { dari: '2026-12-31', sampai: '2026-12-01' }).galat, /sebelum/);
  assert.match(pathPantau('jadwal', { dari: '31/12/2026' }).galat, /tidak valid/);
  assert.equal(pathPantau('jadwal', { dari: '2026-12-05', sampai: '2026-12-05' }).galat, '');
  assert.equal(pathPantau('faskes', { status: 'x', dari: '2026-12-01' }).path, '/admin/faskes?page=1&perPage=30');
  assert.ok(pathPantau('lain').galat);
  const sj = saringanJenis('jadwal');
  assert.equal(sj.kunci, 'status');
  assert.deepEqual(sj.pilihan.map(([k]) => k), ['', 'menunggu', 'dikonfirmasi', 'ditolak', 'selesai', 'selesai_mandiri', 'dibatalkan']);
  assert.equal(saringanJenis('pengukuran').judul, 'Sumber');
  assert.equal(saringanJenis('faskes'), null);
  // Halaman berikutnya
  assert.deepEqual(gabungHalaman([{ id: 'a' }], [{ id: 'a' }, { id: 'b' }], 2).map((x) => x.id), ['a', 'b']);
  assert.deepEqual(gabungHalaman([{ id: 'a' }], [{ id: 'c' }], 1).map((x) => x.id), ['c']);
  assert.equal(adaHalamanLagi({ page: 1, totalPages: 3 }), true);
  assert.equal(adaHalamanLagi({ page: 3, totalPages: 3 }), false);
});

test('label status pantau', () => {
  assert.deepEqual(labelStatusPantau('konsultasi', 'menunggu_bayar'), { label: 'Menunggu bayar', tone: 'orange' });
  assert.equal(labelStatusPantau('konsultasi', 'terbuka').label, 'Menunggu dokter');
  assert.equal(labelStatusPantau('kunjungan', 'diterima').label, 'Diterima dokter');
  assert.equal(labelStatusPantau('jadwal', 'selesai_mandiri').label, 'Selesai (ukur mandiri)');
  assert.equal(labelStatusPantau('pengukuran', 'catatan_orang_tua').label, 'Catatan orang tua');
  assert.equal(labelStatusPantau('jadwal', 'status_baru').label, 'status baru');
});

test('kartu pantau hanya memakai field kontrak, tanpa data kesehatan', () => {
  // Respons staging; field asing (misalnya berat) tidak boleh muncul di kartu
  const k = kartuPantau('konsultasi', {
    id: 'x', dibuat: '2026-12-10 17:08:41.301Z', status: 'ditutup', payment_status: null, nama_dokter: 'dr. Demo JejakTumbuh',
    nama_orang_tua: 'Tiara', nama_anak: 'S***i', umur_anak_tahun: 8, jumlah_pesan: 2, waktu_balasan_terakhir: '2026-12-10 17:08:41.533Z', berat: 20,
  });
  assert.equal(k.judul, 'S***i · 8 tahun');
  assert.deepEqual(k.baris.map((b) => b.teks), ['Orang tua: Tiara', 'Dokter: dr. Demo JejakTumbuh', '2 pesan']);
  assert.deepEqual(k.strip, { nada: 'kosong', teks: 'Biaya belum dicantumkan', metode: '', waktu: '' });
  assert.ok(!JSON.stringify(k).includes('20'.concat(' kg')) && !JSON.stringify(k).includes('berat'));
  const u = kartuPantau('pengukuran', { id: 'u', tanggal_ukur: '2026-11-01 00:00:00.000Z', sumber: 'catatan_orang_tua', facility_id: null, nama_faskes: null, nama_anak: 'R**a', umur_anak_tahun: 2 });
  assert.equal(u.judul, 'R**a · umur 2 tahun saat diukur');
  assert.equal(u.waktuJenis, 'tanggal');
  assert.equal(u.baris[0].teks, 'Tidak lewat faskes');
  const j = kartuPantau('jadwal', { id: 'j', waktu: '2026-12-12 00:30:00.000Z', jenis: 'wajib', status: 'dikonfirmasi', konfirmasi_hadir: 'belum', nama_faskes: 'UPTD Puskesmas Dago', nama_layanan: 'Penimbangan', nama_anak: 'R**a' });
  assert.equal(j.judul, 'R**a · jadwal wajib');
  assert.equal(j.baris[2].teks, 'Orang tua belum konfirmasi hadir');
  const v = kartuPantau('kunjungan', { id: 'v', status: 'diterima', payment_status: 'lunas', nama_anak: 'R**a', area: 'Coblong' });
  assert.deepEqual(v.strip, { nada: 'lunas', teks: 'Lunas', metode: '', waktu: '' });
  assert.equal(u.strip, null);
  assert.equal(j.strip, null);
  assert.equal(kartuPantau('kunjungan', null), null);
});

test('faskes: ringkasan dashboard, kartu, dan jam layanan', () => {
  const dago = { id: 'f1', nama: 'UPTD Puskesmas Dago', jenis: 'puskesmas', kota: 'Bandung', layanan_aktif: [{ id: 'l1' }], jumlah_petugas_aktif: 1, jumlah_anak_terhubung: 2, jadwal_bulan_ini: { jumlah: 5 } };
  assert.deepEqual(ringkasFaskes([{ totalItems: 12, items: [dago, { layanan_aktif: [] }] }, { totalItems: 12, items: [{ layanan_aktif: [{}, {}] }] }]), { faskes: 12, layanan: 3 });
  assert.deepEqual(ringkasFaskes(null), { faskes: 0, layanan: 0 });
  const k = kartuFaskes(dago);
  assert.equal(k.sub, 'Puskesmas · Bandung');
  assert.deepEqual(k.kotak.map((x) => [x.label, x.nilai]), [['Layanan aktif', 1], ['Petugas aktif', 1], ['Anak terhubung', 2], ['Jadwal bulan ini', 5]]);
  assert.equal(kartuFaskes({ jenis: 'klinik_tumbuh_kembang' }).sub, 'Klinik tumbuh kembang');
  assert.equal(teksJamLayanan({ hari: 1, nama_hari: 'Senin', jam_mulai: '07:30', jam_selesai: '11:00', durasi_slot_menit: 30, kuota: 5 }),
    'Senin, 07.30–11.00 WIB · slot 30 menit · kuota 5');
  assert.equal(teksJamLayanan({ hari: 6, jam_mulai: '08:00', jam_selesai: '10:00' }), 'Sabtu, 08.00–10.00 WIB');
});

test('strip pembayaran kunjungan dan konsultasi', () => {
  assert.deepEqual(stripBayar({ payment_status: 'lunas', payment_method: 'e_wallet', paid_at: '2026-12-11 10:00:00.000Z' }),
    { nada: 'lunas', teks: 'Lunas', metode: 'e-wallet', waktu: '2026-12-11 10:00:00.000Z' });
  // Kontrak 1.6.0 hanya mengirim payment_status: tanpa metode dan waktu
  assert.deepEqual(stripBayar({ payment_status: 'lunas' }), { nada: 'lunas', teks: 'Lunas', metode: '', waktu: '' });
  assert.equal(stripBayar({ payment_status: 'belum_bayar', payment_method: 'tunai' }).teks, 'Belum bayar');
  assert.equal(stripBayar({ payment_status: 'belum_bayar' }).metode, '');
  assert.equal(stripBayar({ payment_status: null }).nada, 'kosong');
  assert.equal(stripBayar({ payment_status: '' }).teks, 'Biaya belum dicantumkan');
  assert.equal(stripBayar(null), null);
});

test('kotak faskes seragam: 4 di daftar, 6 di rincian, grid dua kolom', () => {
  const f = {
    layanan_aktif: [{ jam_per_hari: [{ hari: 1 }, { hari: 2 }] }, { jam_per_hari: [{ hari: 1 }, { hari: 6 }] }],
    jumlah_layanan_tanpa_jam: 2, jumlah_petugas_aktif: 1, jumlah_anak_terhubung: 2, jadwal_bulan_ini: { jumlah: 5 },
  };
  assert.equal(kotakFaskes(f).length, 4);
  const r = kotakFaskes(f, { rinci: true });
  assert.deepEqual(r.map((x) => [x.kunci, x.nilai]), [['layanan', 2], ['jam', '3 hari'], ['tanpa_jam', 2], ['petugas', 1], ['anak', 2], ['jadwal', 5]]);
  assert.ok(r.every((x) => x.icon && x.label));
  assert.deepEqual(kotakFaskes({}, { rinci: true }).map((x) => x.nilai), [0, '0 hari', 0, 0, 0, 0]);
  assert.deepEqual(gridDua([1, 2, 3]), [[1, 2], [3, null]]);
  assert.deepEqual(gridDua([]), []);
});
