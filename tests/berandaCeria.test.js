// Tes warna tema anak, sapaan waktu, jadwal berikutnya (/next-checkup), chip, tips per umur, dan kartu profil.
// Jalankan: npm test
process.env.TZ = 'Asia/Jakarta';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TEKS_TEMA, TEKS_TEMA_LEMBUT, TEMA, kunciTema, rasioKontras, temaDariKode, tentukanTema,
} from '../src/utils/temaAnak.js';
import { sapaanWaktu, teksSapaan } from '../src/utils/sapaan.js';
import { ringkasJadwalBerikutnya } from '../src/utils/jadwal.js';
import { TIPS, kelompokUsia, tipsHariIni, tipsKelompok, usiaBulan } from '../src/utils/tips.js';
import { kontakSatuBaris, perkiraanLebarTeks } from '../src/utils/profil.js';

// ---------- Warna tema ----------
test('ada 6 warna pastel dan teks di atasnya cukup kontras (WCAG AA 4,5:1)', () => {
  assert.equal(TEMA.length, 6);
  assert.equal(new Set(TEMA.map((t) => t.kode)).size, 6);
  assert.equal(new Set(TEMA.map((t) => t.bg)).size, 6);
  for (const t of TEMA) {
    assert.ok(rasioKontras(TEKS_TEMA, t.bg) >= 4.5, `${t.kode} teks utama`);
    assert.ok(rasioKontras(TEKS_TEMA_LEMBUT, t.bg) >= 4.5, `${t.kode} teks lembut`);
    // cincin hitung mundur harus terlihat di atas latar (non-teks, minimal 3:1 terhadap putih chip)
    assert.ok(rasioKontras(t.cincin, '#FFFFFF') >= 3, `${t.kode} cincin`);
  }
});

test('rasio kontras dihitung benar', () => {
  assert.equal(Math.round(rasioKontras('#000000', '#FFFFFF')), 21);
  assert.equal(rasioKontras('#777777', '#777777'), 1);
});

test('kunci penyimpanan per akun', () => {
  assert.equal(kunciTema('u1'), 'jejaktumbuh_tema_u1');
  assert.notEqual(kunciTema('u1'), kunciTema('u2'));
});

const anak = (id, created) => ({ id, created });

test('anak tanpa pilihan mendapat warna berbeda dari saudaranya sesuai urutan', () => {
  const daftar = [anak('c', '2026-03-01'), anak('a', '2026-01-01'), anak('b', '2026-02-01')];
  const peta = tentukanTema(daftar);
  assert.deepEqual([peta.a, peta.b, peta.c], [TEMA[0].kode, TEMA[1].kode, TEMA[2].kode]);
  // urutan array tidak berpengaruh
  assert.deepEqual(tentukanTema([...daftar].reverse()), peta);
});

test('pilihan orang tua dipertahankan dan anak lain menghindari warna itu', () => {
  const daftar = [anak('a', '2026-01-01'), anak('b', '2026-02-01')];
  const peta = tentukanTema(daftar, { b: TEMA[0].kode });
  assert.equal(peta.b, TEMA[0].kode);
  assert.equal(peta.a, TEMA[1].kode);
});

test('pilihan dengan kode tidak dikenal diabaikan', () => {
  const peta = tentukanTema([anak('a', '2026-01-01')], { a: 'tidak-ada' });
  assert.equal(peta.a, TEMA[0].kode);
});

test('lebih dari 6 anak tetap mendapat warna', () => {
  const daftar = Array.from({ length: 8 }, (_, i) => anak(`k${i}`, `2026-01-0${i + 1}`));
  const peta = tentukanTema(daftar);
  assert.equal(new Set(Object.values(peta).slice(0, 6)).size, 6);
  assert.ok(daftar.every((a) => TEMA.some((t) => t.kode === peta[a.id])));
});

test('temaDariKode memberi warna pertama kalau kode kosong', () => {
  assert.equal(temaDariKode(undefined), TEMA[0]);
  assert.equal(temaDariKode(TEMA[3].kode), TEMA[3]);
});

// ---------- Sapaan waktu ----------
const jam = (h, m = 0) => new Date(2026, 11, 11, h, m);

test('sapaan sesuai jam lokal', () => {
  const kasus = [
    [4, 'pagi'], [10, 'pagi'], [11, 'siang'], [14, 'siang'], [15, 'sore'], [17, 'sore'],
    [18, 'malam'], [23, 'malam'], [0, 'malam'], [3, 'malam'],
  ];
  for (const [h, w] of kasus) assert.equal(sapaanWaktu(jam(h, 30)).waktu, w, `jam ${h}`);
});

test('ilustrasi bulan hanya untuk malam', () => {
  assert.equal(sapaanWaktu(jam(20)).ilustrasi, 'bulan');
  assert.equal(sapaanWaktu(jam(8)).ilustrasi, 'matahari');
  assert.equal(sapaanWaktu(jam(16)).ilustrasi, 'matahari');
});

test('teks sapaan memakai nama depan', () => {
  assert.equal(teksSapaan(jam(8), 'Tiara Kumala'), 'Selamat pagi, Tiara');
  assert.equal(teksSapaan(jam(19), ''), 'Selamat malam!');
  assert.equal(teksSapaan(jam(12)), 'Selamat siang!');
});

// ---------- Jadwal berikutnya (/next-checkup): hitung mundur di kartu Pemeriksaan ----------
const SEKARANG = new Date(2026, 11, 11, 10, 0); // 11 Des 2026 10.00 WIB
// Server menyimpan UTC
const utc = (y, mo, d, h, mi = 0) => new Date(y, mo, d, h, mi).toISOString().replace('T', ' ');
const next = (scheduled, extra = {}) => ({
  child: { id: 'a', name: 'Salsa' },
  jadwal: { id: 'j1', jenis: 'wajib', status: 'dikonfirmasi', scheduled_at: scheduled, sudah_lewat: false, ...extra },
  aksi: ['konfirmasi_hadir', 'pindah', 'ukur_mandiri'],
});

test('tidak ada jadwal: kartu Pemeriksaan disembunyikan (null)', () => {
  assert.equal(ringkasJadwalBerikutnya(null, SEKARANG), null);
  assert.equal(ringkasJadwalBerikutnya(undefined, SEKARANG), null);
  assert.equal(ringkasJadwalBerikutnya({ child: { id: 'a' }, jadwal: null, catatan: 'Anak belum terhubung ke faskes.' }, SEKARANG), null);
  assert.equal(ringkasJadwalBerikutnya({ jadwal: { scheduled_at: '' } }, SEKARANG), null);
});

test('besok: contoh data staging 12 Des 07.30 WIB dilihat 11 Des', () => {
  const r = ringkasJadwalBerikutnya(next('2026-12-12 00:30:00.000Z'), SEKARANG);
  assert.equal(r.hari, 1);
  assert.equal(r.teks, 'Periksa besok');
  assert.equal(r.pendek, 'Besok');
  assert.equal(r.lewat, false);
  assert.equal(r.jadwal.id, 'j1');
});

test('hari ini, termasuk jam 23.30 WIB (tanggal UTC sudah sama tapi tetap dihitung lokal)', () => {
  assert.equal(ringkasJadwalBerikutnya(next(utc(2026, 11, 11, 15)), SEKARANG).teks, 'Periksa hari ini');
  const malam = ringkasJadwalBerikutnya(next(utc(2026, 11, 11, 23, 30)), SEKARANG);
  assert.equal(malam.hari, 0);
  assert.equal(malam.pendek, 'Hari ini');
});

test('n hari lagi', () => {
  const r = ringkasJadwalBerikutnya(next(utc(2026, 11, 14, 9)), SEKARANG);
  assert.equal(r.teks, 'Periksa 3 hari lagi');
  assert.equal(r.pendek, '3 hari');
});

test('sudah lewat: dari flag server atau waktunya sudah lewat', () => {
  const dariServer = ringkasJadwalBerikutnya(next(utc(2026, 11, 14, 9), { sudah_lewat: true }), SEKARANG);
  assert.equal(dariServer.lewat, true);
  assert.equal(dariServer.teks, 'Jadwal sudah lewat');
  assert.equal(dariServer.pendek, 'Lewat');
  const tadiPagi = ringkasJadwalBerikutnya(next(utc(2026, 11, 11, 7, 30)), SEKARANG);
  assert.equal(tadiPagi.lewat, true);
  assert.equal(tadiPagi.progres, 1);
});

test('progres cincin makin penuh mendekati hari periksa, dalam 0..1', () => {
  const jauh = ringkasJadwalBerikutnya(next(utc(2027, 1, 1, 7, 30)), SEKARANG);
  const dekat = ringkasJadwalBerikutnya(next(utc(2026, 11, 12, 7, 30)), SEKARANG);
  assert.equal(jauh.progres, 0);
  assert.ok(dekat.progres > 0.9 && dekat.progres <= 1);
});

// ---------- Tips ----------
test('setiap tips punya teks pendek (muat 2 baris), artikel, judul, dan sumber', () => {
  assert.ok(TIPS.length >= 10);
  for (const t of TIPS) {
    assert.ok(t.teks.length > 20 && t.teks.length <= 72, `${t.teks.length}: ${t.teks}`);
    assert.match(t.artikelId, /^[a-z0-9]{15}$/);
    assert.ok(t.judulArtikel && t.sumber.length > 10 && t.sumberSingkat, t.teks);
    assert.ok(t.kelompok.every((k) => ['umum', '0-2', '2-5', '5-12', '12-18'].includes(k)), t.teks);
  }
});

test('umur anak dalam bulan dan kelompoknya', () => {
  const kini = new Date(2026, 11, 11);
  assert.equal(usiaBulan('2024-11-01 00:00:00.000Z', kini), 25); // Raka
  assert.equal(usiaBulan('2018-08-15 00:00:00.000Z', kini), 99); // Salsa
  assert.equal(usiaBulan('2026-12-12', kini), null);
  assert.equal(usiaBulan('', kini), null);
  assert.equal(kelompokUsia(0), '0-2');
  assert.equal(kelompokUsia(23), '0-2');
  assert.equal(kelompokUsia(24), '2-5');
  assert.equal(kelompokUsia(59), '2-5');
  assert.equal(kelompokUsia(60), '5-12');
  assert.equal(kelompokUsia(143), '5-12');
  assert.equal(kelompokUsia(144), '12-18');
  assert.equal(kelompokUsia(228), '12-18');
  assert.equal(kelompokUsia(null), 'umum');
});

test('setiap kelompok umur punya tips bersumber', () => {
  for (const k of ['umum', '0-2', '2-5', '5-12', '12-18']) assert.ok(tipsKelompok(k).length >= 1, k);
});

test('tips mengikuti umur anak dan berganti saat anak lain tampil', () => {
  const hari = new Date(2026, 11, 11, 9);
  const raka = tipsHariIni(hari, '2024-11-01 00:00:00.000Z'); // 2 tahun
  const salsa = tipsHariIni(hari, '2018-08-15 00:00:00.000Z'); // 8 tahun
  assert.ok(raka.kelompok.includes('2-5'));
  assert.ok(salsa.kelompok.includes('5-12'));
  assert.ok(tipsHariIni(hari).kelompok.includes('umum'));
});

test('tips sama sepanjang satu hari dan berganti esok harinya', () => {
  const pagi = tipsHariIni(new Date(2026, 11, 11, 0, 5));
  const malam = tipsHariIni(new Date(2026, 11, 11, 23, 55));
  const besok = tipsHariIni(new Date(2026, 11, 12, 0, 5));
  assert.equal(pagi, malam);
  assert.notEqual(pagi, besok);
});

test('semua tips satu kelompok muncul bergiliran', () => {
  for (const k of ['umum', '5-12']) {
    const daftar = tipsKelompok(k);
    const muncul = new Set();
    const lahir = k === 'umum' ? null : '2018-08-15';
    for (let i = 0; i < daftar.length; i += 1) muncul.add(tipsHariIni(new Date(2026, 11, 1 + i), lahir));
    assert.equal(muncul.size, daftar.length, k);
  }
});

// ---------- Kartu profil Akun ----------
test('email dan telepon satu baris kalau muat, kalau tidak telepon turun', () => {
  assert.equal(kontakSatuBaris('demo@jejaktumbuh.id', '', 100), true);
  assert.equal(kontakSatuBaris('a@b.id', '0812', 280), true);
  assert.equal(kontakSatuBaris('nama.orangtua.yang.sangat.panjang@contoh-domain.co.id', '081234567890', 288), false);
  assert.ok(perkiraanLebarTeks('abcd') > 0);
});
