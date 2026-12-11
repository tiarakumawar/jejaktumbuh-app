// Tes pose maskot per status gizi, aturan Catat Pengukuran (kontrak 1.4.1), dan aturan batal jadwal.
// Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poseUntukStatus } from '../src/utils/poseMaskot.js';
import {
  appointmentUntukUkur, catatanPosisi, infoKoreksi, labelTinggi, posisiBawaan,
} from '../src/utils/pengukuran.js';
import { bisaBatalJadwal, STATUS_JADWAL } from '../src/utils/status.js';

// ---------- Pose maskot ----------
const balita = (bb, tb) => ({ kelompok_usia: 'balita', status_bb_u: bb, status_tb_u: tb, status_imt_u: '' });
const remaja = (imt, tb, bb = '') => ({ kelompok_usia: 'anak_remaja', status_bb_u: bb, status_tb_u: tb, status_imt_u: imt });

test('belum ada pengukuran: maskot memegang meteran', () => {
  assert.equal(poseUntukStatus(null), 'meteran');
  assert.equal(poseUntukStatus(undefined), 'meteran');
  assert.equal(poseUntukStatus({ status_bb_u: '', status_tb_u: '', status_imt_u: '' }), 'meteran');
});

test('gizi baik atau normal: ceria (TB/U tinggi juga normal)', () => {
  assert.equal(poseUntukStatus(balita('berat badan normal', 'normal')), 'ceria');
  assert.equal(poseUntukStatus(remaja('gizi baik', 'normal', 'berat badan normal')), 'ceria');
  assert.equal(poseUntukStatus(remaja('gizi baik', 'tinggi')), 'ceria');
});

test('gizi kurang, sangat kurang, pendek, sangat pendek, gizi buruk: khawatir', () => {
  for (const m of [
    balita('berat badan kurang', 'normal'),
    balita('berat badan sangat kurang', 'normal'),
    balita('berat badan normal', 'pendek'),
    balita('berat badan normal', 'sangat pendek'),
    remaja('gizi kurang', 'normal'),
    remaja('gizi buruk', 'normal'),
  ]) assert.equal(poseUntukStatus(m), 'khawatir', JSON.stringify(m));
});

test('gizi lebih, obesitas, risiko berat badan lebih: wajah khawatir yang sama', () => {
  assert.equal(poseUntukStatus(balita('risiko berat badan lebih', 'normal')), 'khawatir');
  assert.equal(poseUntukStatus(remaja('gizi lebih', 'normal')), 'khawatir');
  assert.equal(poseUntukStatus(remaja('obesitas', 'tinggi')), 'khawatir');
});

test('hanya tiga pose: ceria, khawatir, meteran (pose buah dan pose main bola sudah dihapus)', () => {
  const semua = ['berat badan sangat kurang', 'berat badan kurang', 'berat badan normal', 'risiko berat badan lebih']
    .flatMap((bb) => ['sangat pendek', 'pendek', 'normal', 'tinggi'].map((tb) => poseUntukStatus(balita(bb, tb))));
  assert.deepEqual([...new Set(semua)].sort(), ['ceria', 'khawatir']);
});

// ---------- Catat pengukuran (kontrak 1.4.1) ----------
test('posisi ukur bawaan: di bawah 24 bulan berbaring, 24 bulan ke atas berdiri', () => {
  assert.equal(posisiBawaan(0), 'berbaring');
  assert.equal(posisiBawaan(23), 'berbaring');
  assert.equal(posisiBawaan(24), 'berdiri');
  assert.equal(posisiBawaan(99), 'berdiri');
  assert.equal(labelTinggi('berbaring'), 'Panjang badan (cm)');
  assert.equal(labelTinggi('berdiri'), 'Tinggi badan (cm)');
});

test('catatan koreksi hanya kalau posisi berbeda dari baku umurnya', () => {
  assert.equal(catatanPosisi('berbaring', 10), null);
  assert.equal(catatanPosisi('berdiri', 30), null);
  assert.match(catatanPosisi('berdiri', 23), /\+0,7 cm/);
  assert.match(catatanPosisi('berbaring', 24), /-0,7 cm/);
});

test('appointment hanya dikirim untuk jadwal wajib yang masih aktif', () => {
  assert.equal(appointmentUntukUkur({ id: 'w1', jenis: 'wajib', status: 'dikonfirmasi' }), 'w1');
  assert.equal(appointmentUntukUkur({ id: 'w1', jenis: 'wajib', status: 'menunggu' }), 'w1');
  assert.equal(appointmentUntukUkur({ id: 'w1', jenis: 'wajib', status: 'selesai_mandiri' }), null);
  assert.equal(appointmentUntukUkur({ id: 'w1', jenis: 'wajib', status: 'selesai' }), null);
  assert.equal(appointmentUntukUkur({ id: 't1', jenis: 'tambahan', status: 'dikonfirmasi' }), null);
  assert.equal(appointmentUntukUkur(null), null);
  assert.equal(appointmentUntukUkur(undefined), null);
});

test('hasil menampilkan tinggi terkoreksi kalau ada koreksi', () => {
  const k = infoKoreksi({ height_cm: 85, koreksi_posisi_cm: 0.7, tinggi_terkoreksi_cm: 85.7 });
  assert.equal(k.tinggi, 85.7);
  assert.equal(k.catatan, 'Dikoreksi 0,7 cm karena posisi ukur (Permenkes 2/2020)');
  assert.equal(infoKoreksi({ height_cm: 90, koreksi_posisi_cm: -0.7, tinggi_terkoreksi_cm: 89.3 }).tinggi, 89.3);
  assert.equal(infoKoreksi({ height_cm: 85, koreksi_posisi_cm: 0, tinggi_terkoreksi_cm: 85 }), null);
  assert.equal(infoKoreksi({ height_cm: 85 }), null); // data lama sebelum 1.4.1
});

// ---------- Detail jadwal ----------
test('orang tua hanya bisa membatalkan jadwal tambahan', () => {
  assert.equal(bisaBatalJadwal({ jenis: 'tambahan', status: 'menunggu' }), true);
  assert.equal(bisaBatalJadwal({ jenis: 'tambahan', status: 'dikonfirmasi' }), true);
  assert.equal(bisaBatalJadwal({ jenis: 'wajib', status: 'dikonfirmasi' }), false);
  assert.equal(bisaBatalJadwal({ jenis: 'tambahan', status: 'selesai' }), false);
  assert.equal(bisaBatalJadwal({ status: 'menunggu' }), true); // data lama tanpa jenis
});

test('status selesai_mandiri punya label', () => {
  assert.equal(STATUS_JADWAL.selesai_mandiri.label, 'Selesai (ukur mandiri)');
});

test('petugas mencatat pengukuran lewat jadwal apa pun yang sudah dikonfirmasi', () => {
  assert.equal(appointmentUntukUkur({ id: 't1', jenis: 'tambahan', status: 'dikonfirmasi' }, 'petugas'), 't1');
  assert.equal(appointmentUntukUkur({ id: 'w1', jenis: 'wajib', status: 'dikonfirmasi' }, 'petugas'), 'w1');
  assert.equal(appointmentUntukUkur({ id: 'w1', jenis: 'wajib', status: 'menunggu' }, 'petugas'), null);
  assert.equal(appointmentUntukUkur({ id: 't1', jenis: 'tambahan', status: 'dikonfirmasi' }), null);
});
