// Tes badge status gizi (warna dan kontras), kartu Pemeriksaan per kedekatan jadwal,
// ukur sendiri pada hari pemeriksaan, dan panduan ukur. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WARNA_TINGKAT, badgeGizi, tingkatStatus } from '../src/utils/statusGizi.js';
import {
  KUNING_DEKAT, ORANYE_PENUH, panduanTersedia, ringkasJadwalBerikutnya, statusUkurSendiri, tampilanJadwal,
  usiaUntukPanduan, ymdWib,
} from '../src/utils/jadwal.js';

// Rasio kontras WCAG 2.1
function luminans(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const kontras = (a, b) => {
  const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// ---------- Badge status gizi ----------
test('status ke tingkat warna', () => {
  for (const s of ['berat badan normal', 'normal', 'tinggi', 'gizi baik', '']) assert.equal(tingkatStatus(s), 'baik', s);
  for (const s of ['berat badan kurang', 'pendek', 'risiko berat badan lebih', 'gizi kurang', 'gizi lebih']) assert.equal(tingkatStatus(s), 'waspada', s);
  for (const s of ['berat badan sangat kurang', 'sangat pendek', 'gizi buruk', 'obesitas']) assert.equal(tingkatStatus(s), 'bahaya', s);
  assert.equal(tingkatStatus('Gizi Buruk'), 'bahaya');
});

test('badge memakai status terburuk dengan label singkat', () => {
  const balita = (bb, tb) => ({ kelompok_usia: 'balita', status_bb_u: bb, status_tb_u: tb, status_imt_u: '' });
  assert.equal(badgeGizi(null), null);
  assert.deepEqual(
    (({ tingkat, label }) => ({ tingkat, label }))(badgeGizi(balita('berat badan normal', 'normal'))),
    { tingkat: 'baik', label: 'Normal' },
  );
  assert.equal(badgeGizi({ kelompok_usia: 'anak_remaja', status_imt_u: 'gizi baik', status_tb_u: 'tinggi' }).label, 'Gizi baik');
  const b = badgeGizi(balita('berat badan kurang', 'sangat pendek'));
  assert.equal(b.tingkat, 'bahaya');
  assert.equal(b.label, 'Sangat pendek');
  assert.equal(badgeGizi(balita('risiko berat badan lebih', 'normal')).label, 'Risiko berat lebih');
  assert.equal(badgeGizi({ kelompok_usia: 'anak_remaja', status_imt_u: 'obesitas', status_tb_u: 'normal' }).bg, WARNA_TINGKAT.bahaya.bg);
});

test('label badge cukup pendek untuk satu baris di layar 360', () => {
  const semua = ['berat badan sangat kurang', 'berat badan kurang', 'risiko berat badan lebih', 'sangat pendek', 'pendek',
    'gizi buruk', 'gizi kurang', 'gizi lebih', 'obesitas'];
  for (const s of semua) {
    const label = badgeGizi({ kelompok_usia: 'balita', status_bb_u: s }).label;
    assert.ok(label.length <= 19, label);
  }
});

test('kontras teks badge dan kartu Pemeriksaan minimal 4,5', () => {
  for (const [nama, w] of Object.entries(WARNA_TINGKAT)) {
    assert.ok(kontras(w.bg, w.teks) >= 4.5, `${nama}: ${kontras(w.bg, w.teks).toFixed(2)}`);
  }
  assert.ok(kontras(ORANYE_PENUH, '#FFFFFF') >= 4.5);
  assert.ok(kontras(KUNING_DEKAT, '#2B2A35') >= 4.5);
});

// ---------- Kartu Pemeriksaan ----------
const sekarang = new Date(2026, 11, 11, 9, 0);
const jadwalPada = (tgl) => ringkasJadwalBerikutnya({ jadwal: { scheduled_at: tgl.toISOString() } }, sekarang);

test('hari ini atau besok: oranye dengan jam', () => {
  const besok = tampilanJadwal(jadwalPada(new Date(2026, 11, 12, 7, 30)));
  assert.deepEqual(besok, { tingkat: 'mendesak', judul: 'Besok, 07.30' });
  assert.deepEqual(tampilanJadwal(jadwalPada(new Date(2026, 11, 11, 13, 5))), { tingkat: 'mendesak', judul: 'Hari ini, 13.05' });
});

test('2 sampai 7 hari: kuning "n hari lagi"; lebih dari 7 hari atau lewat: biasa', () => {
  assert.deepEqual(tampilanJadwal(jadwalPada(new Date(2026, 11, 14, 8, 0))), { tingkat: 'dekat', judul: '3 hari lagi' });
  assert.equal(tampilanJadwal(jadwalPada(new Date(2026, 11, 13, 8, 0))).tingkat, 'dekat');
  assert.equal(tampilanJadwal(jadwalPada(new Date(2026, 11, 18, 8, 0))).tingkat, 'dekat');
  assert.equal(tampilanJadwal(jadwalPada(new Date(2026, 11, 19, 8, 0))).tingkat, 'biasa');
  assert.equal(tampilanJadwal(jadwalPada(new Date(2026, 11, 11, 7, 0))).tingkat, 'biasa'); // sudah lewat
  assert.equal(tampilanJadwal(null), null);
});

// ---------- Ukur sendiri pada hari pemeriksaan (WIB) ----------
// Jadwal 12 Desember 2026 07.30 WIB = 00:30 UTC
const wajib = { jenis: 'wajib', status: 'dikonfirmasi', scheduled_at: '2026-12-12 00:30:00.000Z' };

test('tanggal WIB tidak bergantung zona waktu HP', () => {
  assert.equal(ymdWib(new Date('2026-12-11T17:00:00Z')), '2026-12-12'); // 00.00 WIB
  assert.equal(ymdWib(new Date('2026-12-11T16:59:59Z')), '2026-12-11'); // 23.59 WIB
});

test('ukur sendiri aktif hanya di hari pemeriksaan', () => {
  assert.equal(statusUkurSendiri(wajib, new Date('2026-12-11T10:00:00Z')), 'nanti');
  assert.equal(statusUkurSendiri(wajib, new Date('2026-12-11T17:00:00Z')), 'aktif'); // 00.00 WIB hari H
  assert.equal(statusUkurSendiri(wajib, new Date('2026-12-12T16:59:00Z')), 'aktif'); // 23.59 WIB hari H
  assert.equal(statusUkurSendiri(wajib, new Date('2026-12-12T17:00:00Z')), 'lewat');
});

test('ukur sendiri tidak ada untuk jadwal tambahan atau jadwal yang sudah selesai', () => {
  const hariH = new Date('2026-12-12T03:00:00Z');
  assert.equal(statusUkurSendiri({ ...wajib, jenis: 'tambahan' }, hariH), null);
  assert.equal(statusUkurSendiri({ ...wajib, status: 'selesai_mandiri' }, hariH), null);
  assert.equal(statusUkurSendiri({ ...wajib, status: 'dibatalkan' }, hariH), null);
  assert.equal(statusUkurSendiri({ ...wajib, status: 'menunggu' }, hariH), 'aktif');
  assert.equal(statusUkurSendiri(null, hariH), null);
});

// ---------- Panduan ukur ----------
test('panduan dianggap tersedia kalau ada langkah selain aturan posisi ukur', () => {
  const posisi = { id: 'posisi_ukur', langkah: ['a'] };
  assert.equal(panduanTersedia({ bagian: [posisi, { id: 'ukur_tinggi_badan', langkah: ['b'] }] }), true);
  assert.equal(panduanTersedia({ bagian: [posisi] }), false); // usia 5-18 tahun di staging
  assert.equal(panduanTersedia({ bagian: [] }), false);
  assert.equal(panduanTersedia(null), false);
});

test('usia panduan dibulatkan dan dibatasi 0-228 bulan', () => {
  assert.equal(usiaUntukPanduan(25.7), 25);
  assert.equal(usiaUntukPanduan(-1), 0);
  assert.equal(usiaUntukPanduan(300), 228);
  assert.equal(usiaUntukPanduan(undefined), 0);
});
