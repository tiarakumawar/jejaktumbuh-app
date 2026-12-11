// Tes kartu "Jadwal terdekat" di Beranda. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { susunJadwalTerdekat, tingkatJadwal } from '../src/utils/jadwalTerdekat.js';

// Kamis 10 Des 2026 pukul 08.00 WIB
const KINI = new Date('2026-12-10T01:00:00Z');
const anak = [
  { id: 'salsa', name: 'Salsa', facility_id: 'f1', facility_name: 'Puskesmas Dago', created: '1' },
  { id: 'raka', name: 'Raka', facility_id: 'f1', facility_name: 'Puskesmas Dago', created: '2' },
  { id: 'uji', name: 'Uji', created: '3' },
  { id: 'tia', name: 'Tia', created: '4' },
];
const wajib = (id, child, at, extra = {}) => ({ id, child, jenis: 'wajib', status: 'dikonfirmasi', scheduled_at: at, facility_name: 'Puskesmas Dago', ...extra });

test('urut dari jadwal terdekat, maksimal 3 baris, sisanya lewat Lihat semua', () => {
  const hasil = susunJadwalTerdekat({
    anak,
    berikut: {
      salsa: { jadwal: wajib('j1', 'salsa', '2026-12-12 00:30:00.000Z') },
      raka: { jadwal: wajib('j2', 'raka', '2026-12-11 00:30:00.000Z') },
    },
    links: [{ id: 'l1', child: 'tia', status: 'menunggu', facility_id: 'f2', facility_name: 'Puskesmas Sekeloa', created: '9' }],
    sekarang: KINI,
  });
  assert.equal(hasil.total, 4);
  assert.equal(hasil.lebih, true);
  assert.deepEqual(hasil.baris.map((b) => b.child.id), ['raka', 'salsa', 'uji']);
  assert.equal(hasil.baris[0].judul, 'Besok, 07.30');
  assert.equal(hasil.baris[0].tingkat, 'mendesak');
  assert.equal(hasil.baris[1].judul, '2 hari lagi');
  assert.equal(hasil.baris[1].tanggal, 'Sab, 12 Des');
  assert.equal(hasil.baris[2].jenis, 'belum');
});

test('keadaan anak tanpa jadwal: belum terhubung, menunggu persetujuan, belum ada jadwal', () => {
  const { baris } = susunJadwalTerdekat({
    anak: anak.slice(1),
    berikut: { raka: { jadwal: null, fasilitas_terhubung: { facility_id: 'f1', facility_name: 'Puskesmas Dago' } } },
    links: [{ id: 'l1', child: 'tia', status: 'menunggu', facility_id: 'f2', facility_name: 'Puskesmas Sekeloa', created: '9' }],
    sekarang: KINI,
  });
  assert.deepEqual(baris.map((b) => [b.child.id, b.jenis]), [['raka', 'kosong'], ['uji', 'belum'], ['tia', 'menunggu']]);
  assert.equal(baris[0].faskes, 'Puskesmas Dago');
  assert.equal(baris[2].faskes, 'Puskesmas Sekeloa');
});

test('jadwal tambahan yang lebih dekat dipakai; jadwal lewat, selesai, atau dibatalkan diabaikan', () => {
  const { baris } = susunJadwalTerdekat({
    anak: anak.slice(0, 1),
    berikut: { salsa: { jadwal: wajib('j1', 'salsa', '2026-12-30 00:30:00.000Z') } },
    jadwal: [
      { id: 't0', child: 'salsa', jenis: 'tambahan', status: 'menunggu', scheduled_at: '2026-12-09 02:00:00.000Z' },
      { id: 't1', child: 'salsa', jenis: 'tambahan', status: 'dibatalkan', scheduled_at: '2026-12-10 03:00:00.000Z' },
      { id: 't2', child: 'salsa', jenis: 'tambahan', status: 'menunggu', scheduled_at: '2026-12-10 07:00:00.000Z', facility_name: 'Klinik A' },
      wajib('j1', 'salsa', '2026-12-30 00:30:00.000Z'),
    ],
    sekarang: KINI,
  });
  assert.equal(baris[0].jadwal.id, 't2');
  assert.equal(baris[0].judul, 'Hari ini, 14.00');
  assert.equal(baris[0].faskes, 'Klinik A');
  assert.equal(baris[0].wajib, false);
});

test('tingkat tampilan: hari ini dan besok mencolok, 2-7 hari kuning, selebihnya biasa', () => {
  assert.equal(tingkatJadwal(0), 'mendesak');
  assert.equal(tingkatJadwal(1), 'mendesak');
  assert.equal(tingkatJadwal(2), 'dekat');
  assert.equal(tingkatJadwal(7), 'dekat');
  assert.equal(tingkatJadwal(8), 'biasa');
});

import { pindahCatatan, slotTidakTersedia } from '../src/utils/jadwal.js';
test('slot tidak tersedia dikenali dari 409 dan pesan slot 400; catatan akibat pindah jadwal', () => {
  assert.equal(slotTidakTersedia({ status: 409, message: 'x' }), true);
  assert.equal(slotTidakTersedia({ status: 400, message: 'Waktu yang dipilih tidak sesuai slot jam layanan. Pilih dari daftar slot tersedia.' }), true);
  assert.equal(slotTidakTersedia({ status: 400, message: 'Slot yang dipilih sudah lewat.' }), true);
  assert.equal(slotTidakTersedia({ status: 400, message: 'Pilih layanan (service) untuk jadwal pemeriksaan.' }), false);
  assert.equal(slotTidakTersedia({ status: 403, message: 'slot' }), false);
  assert.match(pindahCatatan({ jenis: 'wajib' }, 'petugas'), /Konfirmasi hadir/);
  assert.match(pindahCatatan({ jenis: 'tambahan', status: 'dikonfirmasi' }, 'orang_tua'), /kembali menunggu/);
  assert.equal(pindahCatatan({ jenis: 'tambahan', status: 'menunggu' }, 'orang_tua'), '');
  assert.equal(pindahCatatan({ jenis: 'wajib', status: 'dikonfirmasi' }, 'orang_tua'), '');
});

import { aksiOrangTuaJadwal, catatanJadwalWajib } from '../src/utils/jadwal.js';
test('aksi orang tua: jadwal wajib terdekat mengikuti aksi server, jadwal lain mengikuti aturan kontrak', () => {
  const kini = new Date('2026-12-10T22:00:00Z'); // 11 Des 05.00 WIB
  const wajib = { id: 'w1', jenis: 'wajib', status: 'dikonfirmasi', konfirmasi_orang_tua: 'belum', scheduled_at: '2026-12-12 00:30:00.000Z' };
  const next = { jadwal: { id: 'w1' }, aksi: ['konfirmasi_hadir', 'pindah'] };
  assert.deepEqual(aksiOrangTuaJadwal(wajib, next, kini), ['konfirmasi_hadir', 'pindah']);
  // Server tidak memberi pindah: tombol pindah tidak muncul
  assert.deepEqual(aksiOrangTuaJadwal(wajib, { jadwal: { id: 'w1' }, aksi: ['konfirmasi_hadir'] }, kini), ['konfirmasi_hadir']);
  // Sudah konfirmasi hadir: tombol hilang
  assert.deepEqual(aksiOrangTuaJadwal({ ...wajib, konfirmasi_orang_tua: 'hadir' }, next, kini), ['pindah']);
  // Jadwal wajib bulan depan (bukan jadwal terdekat dari server)
  assert.deepEqual(aksiOrangTuaJadwal({ ...wajib, id: 'w2', scheduled_at: '2027-01-04 00:30:00.000Z' }, next, kini), ['konfirmasi_hadir', 'pindah']);
  // Tambahan: pindah saja; selesai atau lewat: tidak ada aksi
  assert.deepEqual(aksiOrangTuaJadwal({ id: 't1', jenis: 'tambahan', status: 'menunggu', scheduled_at: '2026-12-14 02:00:00.000Z' }, null, kini), ['pindah']);
  assert.deepEqual(aksiOrangTuaJadwal({ ...wajib, status: 'selesai_mandiri' }, next, kini), []);
  assert.deepEqual(aksiOrangTuaJadwal({ ...wajib, scheduled_at: '2026-12-10 00:30:00.000Z' }, null, kini), []);
});

test('catatan jadwal wajib menggantikan "Hubungi puskesmas untuk mengubah jadwal"', () => {
  assert.match(catatanJadwalWajib(['pindah'], null), /bisa dipindah/);
  assert.equal(catatanJadwalWajib([], { catatan: 'Ukur mandiri hanya pada hari pemeriksaan.' }), 'Ukur mandiri hanya pada hari pemeriksaan.');
  assert.doesNotMatch(catatanJadwalWajib(['pindah'], null), /Hubungi puskesmas/);
});

import { aksiLembarStatus, judulTombolStatus } from '../src/utils/jadwal.js';
test('lembar status jadwal petugas: urutan tombol, alasan wajib untuk tolak dan batal', () => {
  const menunggu = ['dikonfirmasi', 'ditolak', 'pindah'];
  assert.deepEqual(aksiLembarStatus(menunggu).map((a) => a.kode), ['dikonfirmasi', 'ditolak']);
  assert.equal(judulTombolStatus(menunggu), 'Konfirmasi atau tolak');
  const wajibDikonfirmasi = ['ukur', 'selesai', 'dibatalkan', 'pindah'];
  assert.deepEqual(aksiLembarStatus(wajibDikonfirmasi).map((a) => [a.kode, Boolean(a.wajibCatatan)]), [['selesai', false], ['dibatalkan', true]]);
  assert.equal(judulTombolStatus(wajibDikonfirmasi), 'Tandai selesai atau batalkan');
  assert.equal(judulTombolStatus(['ukur', 'pindah']), '');
  assert.equal(judulTombolStatus(['ditolak']), 'Tolak');
});
