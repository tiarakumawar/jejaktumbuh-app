// Tes menu tamu dan Beranda, ajakan masuk, isi bagian Agenda, dan validasi form jadwal (layanan wajib).
// Jalankan: npm test
process.env.TZ = 'Asia/Jakarta';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FITUR_BUTUH_AKUN, LAYAR_TAMU, MENU_ANAK, MENU_BERANDA, MENU_TAMU, keAgenda, teksAjakMasuk, tujuanMenu,
} from '../src/utils/menu.js';
import { BAGIAN_AGENDA, validasiJadwal } from '../src/utils/jadwal.js';

const label = (menu) => menu.map((m) => m.label);

const ILUSTRASI = ['jajan', 'konsultasi', 'dokter', 'kuis', 'fasilitas', 'artikel', 'jadwal'];

test('menu Beranda orang tua berisi 4 menu dalam satu baris', () => {
  assert.deepEqual(label(MENU_BERANDA), ['Cek Jajan', 'Konsultasi', 'Dokter', 'Kuis']);
  for (const lama of ['Ukur', 'Jadwal Periksa', 'Fasilitas', 'Artikel', 'Home Service', 'Cek Jajanan', 'Kuis Gizi']) {
    assert.ok(!label(MENU_BERANDA).includes(lama), lama);
  }
  assert.ok(MENU_BERANDA.every((m) => ILUSTRASI.includes(m.ilustrasi) && m.tone && m.tujuan?.layar));
});

test('stiker Baru hanya di Konsultasi dan Dokter', () => {
  assert.deepEqual(MENU_BERANDA.filter((m) => m.baru).map((m) => m.label), ['Konsultasi', 'Dokter']);
  assert.ok(!MENU_TAMU.some((m) => m.baru));
});

test('setiap menu punya warna, kemiringan, dan bentuk latar berbeda serta label pendek', () => {
  for (const menu of [MENU_BERANDA, MENU_TAMU]) {
    assert.equal(menu.length, 4);
    assert.equal(new Set(menu.map((m) => m.tone)).size, menu.length);
    assert.equal(new Set(menu.map((m) => m.rotasi)).size, menu.length);
    assert.equal(new Set(menu.map((m) => m.varian)).size, menu.length);
    assert.ok(menu.every((m) => Math.abs(m.rotasi) <= 10 && m.rotasi !== 0));
    assert.ok(menu.every((m) => m.label.split(' ').length <= 2 && m.label.length <= 10), label(menu).join(', '));
    assert.ok(menu.every((m) => ILUSTRASI.includes(m.ilustrasi)));
  }
});

test('menu Konsultasi dan Dokter membuka bagian yang sesuai di tab Agenda', () => {
  const bagian = (l) => MENU_BERANDA.find((m) => m.label === l).tujuan.params;
  assert.deepEqual(bagian('Konsultasi'), { screen: 'Agenda', params: { bagian: 'konsul', dari: 'Beranda' } });
  assert.deepEqual(bagian('Dokter'), { screen: 'Agenda', params: { bagian: 'home', dari: 'Beranda' } });
  // Navigasi ke tab di dalam navigator lain lewat layar 'Tabs' dengan screen + params lengkap
  for (const l of ['Konsultasi', 'Dokter']) assert.equal(MENU_BERANDA.find((m) => m.label === l).tujuan.layar, 'Tabs');
});

test('menekan menu berulang mengirim objek params BARU setiap kali (penyebab gagal tekan kedua)', () => {
  // React Navigation 7 mengabaikan params bersarang yang identitas objeknya sama dengan yang sudah dipakai
  const konsul = MENU_BERANDA.find((m) => m.label === 'Konsultasi');
  const dokter = MENU_BERANDA.find((m) => m.label === 'Dokter');
  const urutan = [konsul, konsul, dokter, konsul, dokter, dokter];
  const hasil = urutan.map((m) => tujuanMenu(m));
  const semuaParams = hasil.map(([, p]) => p);
  const semuaBersarang = hasil.map(([, p]) => p.params);
  assert.equal(new Set(semuaParams).size, urutan.length);
  assert.equal(new Set(semuaBersarang).size, urutan.length);
  assert.equal(new Set(semuaBersarang.map((p) => p.kunci)).size, urutan.length);
  // dan tetap sampai ke bagian yang benar
  assert.deepEqual(hasil.map(([layar, p]) => [layar, p.screen, p.params.bagian, p.params.dari]), [
    ['Tabs', 'Agenda', 'konsul', 'Beranda'], ['Tabs', 'Agenda', 'konsul', 'Beranda'], ['Tabs', 'Agenda', 'home', 'Beranda'],
    ['Tabs', 'Agenda', 'konsul', 'Beranda'], ['Tabs', 'Agenda', 'home', 'Beranda'], ['Tabs', 'Agenda', 'home', 'Beranda'],
  ]);
  // konstanta menu tidak ikut berubah
  assert.equal(konsul.tujuan.params.params.kunci, undefined);
  for (const b of Object.keys(BAGIAN_AGENDA)) assert.equal(keAgenda(b).params.params.bagian, b);
});

test('menu Profil Anak: 4 menu satu kata, anak otomatis terisi', () => {
  assert.deepEqual(label(MENU_ANAK), ['Jadwal', 'Dokter', 'Konsultasi', 'Kuis']);
  const child = { id: 'a1', name: 'Raka' };
  for (const m of MENU_ANAK) {
    const [layar, p] = tujuanMenu(m, child);
    assert.ok(['BuatJadwal', 'PesanHomeService', 'BukaKonsultasi', 'KuisGizi'].includes(layar), layar);
    assert.equal(p.child, child);
  }
  assert.equal(new Set(MENU_ANAK.map((m) => m.tone)).size, 4);
});

test('menu tamu hanya membuka layar yang terdaftar untuk tamu', () => {
  assert.deepEqual(label(MENU_TAMU), ['Cek Jajan', 'Kuis', 'Fasilitas', 'Artikel']);
  for (const m of MENU_TAMU) assert.ok(LAYAR_TAMU.includes(m.tujuan.layar), m.tujuan.layar);
  assert.ok(LAYAR_TAMU.includes('Login') && LAYAR_TAMU.includes('Register'));
});

test('fitur yang butuh akun tidak bisa dibuka tamu dan diganti ajakan masuk', () => {
  for (const layar of Object.keys(FITUR_BUTUH_AKUN)) {
    assert.ok(!LAYAR_TAMU.includes(layar), layar);
    assert.match(teksAjakMasuk(layar), /^Masuk atau daftar gratis untuk .+\.$/);
  }
  assert.equal(teksAjakMasuk('BuatJadwal'), 'Masuk atau daftar gratis untuk membuat jadwal pemeriksaan di fasilitas kesehatan.');
  assert.equal(teksAjakMasuk('LayarLain'), 'Masuk atau daftar gratis untuk memakai fitur ini.');
});

test('setiap bagian Agenda punya tombol berlabel, layar tujuan, dan teks kosong', () => {
  assert.deepEqual(Object.keys(BAGIAN_AGENDA), ['jadwal', 'home', 'konsul']);
  assert.equal(BAGIAN_AGENDA.jadwal.tombol, 'Buat jadwal tambahan');
  assert.equal(BAGIAN_AGENDA.home.tombol, 'Pesan home service');
  assert.equal(BAGIAN_AGENDA.konsul.tombol, 'Mulai konsultasi');
  for (const b of Object.values(BAGIAN_AGENDA)) {
    assert.ok(b.layar && b.keterangan.length > 20 && b.kosong.includes(`"${b.tombol}"`), b.judul);
    assert.ok(['halo', 'senang', 'berpikir', 'membaca', 'ukur'].includes(b.pose), b.judul);
  }
});

const SEKARANG = new Date(2026, 11, 11, 10, 0);
const LAYANAN = [{ id: 'imun', name: 'Imunisasi' }, { id: 'timbang', name: 'Penimbangan' }];
// Slot dari GET /service-slots: `mulai` dalam UTC (12 Des 2026 09.00 WIB)
const BESOK = '2026-12-12 02:00:00.000Z';
const lengkap = {
  childId: 'anak1', fasilitasId: 'fs1', serviceId: 'imun', layanan: LAYANAN, slot: BESOK, sekarang: new Date('2026-12-11T03:00:00Z'),
};

test('form jadwal lengkap lolos validasi', () => {
  assert.deepEqual(validasiJadwal(lengkap), {});
});

test('layanan wajib dipilih', () => {
  assert.equal(validasiJadwal({ ...lengkap, serviceId: '' }).layanan, 'Pilih layanan.');
  // Daftar layanan belum selesai dimuat: tetap wajib memilih
  assert.equal(validasiJadwal({ ...lengkap, serviceId: '', layanan: null }).layanan, 'Pilih layanan.');
});

test('fasilitas tanpa layanan dan layanan yang sudah dihapus ditolak', () => {
  assert.match(validasiJadwal({ ...lengkap, serviceId: '', layanan: [] }).layanan, /belum punya layanan/);
  assert.match(validasiJadwal({ ...lengkap, serviceId: 'hilang' }).layanan, /tidak tersedia lagi/);
});

test('anak, fasilitas, dan slot wajib; slot yang sudah lewat ditolak', () => {
  const e = validasiJadwal({ sekarang: SEKARANG });
  assert.deepEqual(Object.keys(e).sort(), ['child', 'fasilitas', 'slot']);
  assert.match(e.slot, /Pilih layanan dulu/);
  assert.equal(validasiJadwal({ ...lengkap, slot: null }).slot, 'Pilih tanggal dan jam.');
  assert.match(validasiJadwal({ ...lengkap, slot: '2026-12-11 01:00:00.000Z' }).slot, /sudah lewat/);
});
