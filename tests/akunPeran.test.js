// Tes daftar akun per peran dan status verifikasi (kontrak 1.4.2). Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angkaRupiah, bodyDaftar, statusAkun, teksStatusAkun, validasiPeran } from '../src/utils/akunPeran.js';

const AKUN = { name: 'Uji', email: 'uji@contoh.id', password: 'rahasia123' };

test('status akun: orang tua selalu aktif, dokter dan petugas mengikuti status_akun', () => {
  assert.equal(statusAkun({ role: 'orang_tua', status_akun: 'menunggu_verifikasi' }), 'aktif');
  assert.equal(statusAkun({ role: 'dokter', status_akun: 'menunggu_verifikasi' }), 'menunggu');
  assert.equal(statusAkun({ role: 'petugas', status_akun: 'ditolak' }), 'ditolak');
  assert.equal(statusAkun({ role: 'petugas', status_akun: 'aktif' }), 'aktif');
  assert.equal(statusAkun({ role: 'dokter' }), 'aktif'); // akun lama tanpa status
  assert.equal(statusAkun(null), 'aktif');
});

test('teks layar status menampilkan alasan penolakan', () => {
  assert.equal(teksStatusAkun({ role: 'dokter', status_akun: 'menunggu_verifikasi' }).judul, 'Akun sedang diverifikasi');
  const t = teksStatusAkun({ role: 'petugas', status_akun: 'ditolak', alasan_penolakan: 'Surat tugas tidak terbaca' });
  assert.equal(t.judul, 'Akun ditolak');
  assert.match(t.teks, /Surat tugas tidak terbaca/);
  assert.equal(teksStatusAkun({ role: 'dokter', status_akun: 'aktif' }), null);
});

test('validasi isian peran sesuai aturan kontrak', () => {
  assert.deepEqual(validasiPeran('orang_tua', {}), {});
  assert.ok(validasiPeran('petugas', {}).fasilitas);
  assert.deepEqual(validasiPeran('petugas', { fasilitas: { id: 'f1' } }), {});
  const d = validasiPeran('dokter', { spesialisasi: 'dr', terimaHomeService: true, biayaHomeService: '0' });
  assert.ok(d.spesialisasi && d.areaLayanan && d.biayaHomeService);
  assert.ok(validasiPeran('dokter', { spesialisasi: 'Dokter umum' }).layanan);
  assert.deepEqual(validasiPeran('dokter', { spesialisasi: 'Dokter umum', terimaKonsultasi: true }), {});
});

test('body daftar hanya berisi field peran yang dipilih', () => {
  assert.deepEqual(bodyDaftar('orang_tua', AKUN, { fasilitas: { id: 'f1' } }),
    { ...AKUN, passwordConfirm: 'rahasia123', role: 'orang_tua' });
  assert.equal(bodyDaftar('petugas', AKUN, { fasilitas: { id: 'fspkmdago000001' } }).facility_id, 'fspkmdago000001');
  const dok = bodyDaftar('dokter', AKUN, {
    spesialisasi: ' Dokter umum ', terimaKonsultasi: true, biayaKonsultasi: 'Rp50.000',
    terimaHomeService: true, areaLayanan: 'Coblong', biayaHomeService: '150.000',
  });
  assert.equal(dok.spesialisasi, 'Dokter umum');
  assert.equal(dok.biaya_konsultasi, 50000);
  assert.equal(dok.biaya_home_service, 150000);
  assert.equal(dok.area_layanan, 'Coblong');
  assert.equal('facility_id' in dok, false);
  const tanpaHome = bodyDaftar('dokter', AKUN, { spesialisasi: 'Dokter umum', terimaKonsultasi: true });
  assert.equal('biaya_home_service' in tanpaHome, false);
  assert.equal(tanpaHome.biaya_konsultasi, 0); // kosong = biaya belum dicantumkan
  assert.equal(angkaRupiah(''), 0);
});
