// Tes perhitungan riwayat jajan, konversi waktu, dan aturan status. Jalankan: npm test
process.env.TZ = 'Asia/Jakarta'; // waktu lokal HP pengguna (WIB)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cekRentang, daftarSumber, jumlahZat, kelompokkanBatang, persenTampil, rentangPreset, totalPerHari,
} from '../src/utils/jajan.js';
import {
  dariServer, formatTanggalJam, gabungTanggalJam, jumlahHari, keServer, teksWaktuServer, ymdKeDate, ymdLokal,
} from '../src/utils/waktu.js';
import {
  aksiDokterHome, aksiPetugasJadwal, bisaBalasKonsul, bisaBatalHome, bisaBatalJadwal, bisaBayarHome, bisaTutupKonsul,
} from '../src/utils/status.js';

test('waktu lokal WIB disimpan sebagai UTC dan ditampilkan kembali dalam WIB', () => {
  const waktu = gabungTanggalJam(new Date(2026, 11, 15), new Date(2000, 0, 1, 9, 0));
  assert.equal(keServer(waktu), '2026-12-15 02:00:00.000Z');
  assert.equal(formatTanggalJam(waktu), 'Selasa, 15 Desember 2026, 09.00');
  assert.equal(teksWaktuServer('2026-12-15 02:00:00.000Z'), 'Selasa, 15 Desember 2026, 09.00');
  assert.equal(dariServer(''), null);
  assert.equal(dariServer('bukan tanggal'), null);
});

test('tanggal kalender tidak bergeser karena zona waktu', () => {
  assert.equal(ymdLokal(ymdKeDate('2018-08-15 00:00:00.000Z')), '2018-08-15');
  // 06.30 WIB tanggal 11 masih 10 Desember di UTC; tanggal lokal harus 11
  assert.equal(ymdLokal(new Date('2026-12-10T23:30:00Z')), '2026-12-11');
  assert.equal(jumlahHari('2026-12-04', '2026-12-10'), 7);
});

test('rentang 7 dan 30 hari, serta validasi pilih tanggal', () => {
  assert.deepEqual(rentangPreset(7, '2026-12-10'), { from: '2026-12-04', to: '2026-12-10' });
  assert.deepEqual(rentangPreset(30, '2026-12-10'), { from: '2026-11-11', to: '2026-12-10' });
  assert.equal(cekRentang('2026-12-01', '2026-12-10', '2026-12-10'), null);
  assert.match(cekRentang('2026-12-10', '2026-12-01', '2026-12-10'), /awal tidak boleh setelah/);
  assert.match(cekRentang('2026-12-01', '2026-12-11', '2026-12-10'), /setelah hari ini/);
  assert.match(cekRentang('2025-01-01', '2026-12-10', '2026-12-10'), /366 hari/);
  assert.match(cekRentang('', '2026-12-10', '2026-12-10'), /Pilih tanggal/);
});

const LOGS = [
  { eaten_at: '2026-12-08 00:00:00.000Z', portions: 2, gula_g: 10, natrium_mg: 50, lemak_g: 3 },
  { eaten_at: '2026-12-08 00:00:00.000Z', portions: 0.5, gula_g: 6, natrium_mg: 300, lemak_g: 8 },
  { eaten_at: '2026-12-10 00:00:00.000Z', portions: 1, gula_g: 4, natrium_mg: 0, lemak_g: 1.5 },
  { eaten_at: '2026-11-01 00:00:00.000Z', portions: 1, gula_g: 99, natrium_mg: 99, lemak_g: 99 }, // di luar rentang
];

test('jumlah per hari = nilai per sajian x porsi, hari kosong bernilai 0', () => {
  assert.equal(jumlahZat(LOGS[0], 'gula'), 20);
  const gula = totalPerHari(LOGS, '2026-12-04', '2026-12-10', 'gula');
  assert.equal(gula.length, 7);
  assert.deepEqual(gula.map((x) => x.nilai), [0, 0, 0, 0, 23, 0, 4]);
  assert.equal(gula[4].tanggal, '2026-12-08');
  const natrium = totalPerHari(LOGS, '2026-12-04', '2026-12-10', 'natrium');
  assert.equal(natrium[4].nilai, 250);
});

test('rentang panjang dikelompokkan per 7 hari', () => {
  const perHari = totalPerHari(LOGS, '2026-10-01', '2026-12-10', 'gula');
  const { satuanWaktu, batang } = kelompokkanBatang(perHari);
  assert.equal(satuanWaktu, 'minggu');
  assert.equal(batang.reduce((a, b) => a + b.nilai, 0), 99 + 23 + 4);
  assert.equal(kelompokkanBatang(perHari.slice(0, 7)).satuanWaktu, 'hari');
});

test('persen batas hanya kalau batas anjuran ada', () => {
  assert.equal(persenTampil({ batas_harian: { nilai: 35 }, persen_batas: 10.6 }), 10.6);
  assert.equal(persenTampil({ batas_harian: { nilai: null }, persen_batas: null }), null);
  assert.equal(persenTampil({ batas_harian: { nilai: null }, persen_batas: 5 }), null);
  assert.equal(persenTampil(undefined), null);
});

test('daftar sumber batas anjuran tanpa duplikat', () => {
  const r = { zat: {
    gula: { batas_harian: { sumber: { kode: 'WHO2015', judul: 'WHO Guideline', tahun: 2015 } } },
    natrium: { batas_harian: { sumber: { kode: 'AKG2019', judul: 'Permenkes 28/2019' } } },
    lemak: { batas_harian: { sumber: { kode: 'AKG2019' } } },
  } };
  assert.deepEqual(daftarSumber(r).map((x) => x.kode), ['WHO2015', 'AKG2019']);
  assert.equal(daftarSumber({ zat: { gula: { batas_harian: { nilai: null, sumber: null } } } }).length, 0);
});

test('aturan status jadwal, home service, dan konsultasi', () => {
  assert.equal(bisaBatalJadwal({ status: 'menunggu' }), true);
  assert.equal(bisaBatalJadwal({ status: 'dikonfirmasi' }), true);
  assert.equal(bisaBatalJadwal({ status: 'selesai' }), false);
  assert.deepEqual(aksiPetugasJadwal({ status: 'menunggu' }), ['dikonfirmasi', 'ditolak', 'pindah']);
  assert.deepEqual(aksiPetugasJadwal({ status: 'dikonfirmasi' }), ['ukur', 'selesai', 'ditolak', 'pindah']);
  // Kontrak 1.4.2: jadwal wajib dibatalkan petugas, bukan ditolak
  assert.deepEqual(aksiPetugasJadwal({ status: 'menunggu', jenis: 'wajib' }), ['dikonfirmasi', 'dibatalkan', 'pindah']);
  assert.deepEqual(aksiPetugasJadwal({ status: 'dikonfirmasi', jenis: 'wajib' }), ['ukur', 'selesai', 'dibatalkan', 'pindah']);
  assert.deepEqual(aksiPetugasJadwal({ status: 'selesai_mandiri', jenis: 'wajib' }), []);
  assert.deepEqual(aksiPetugasJadwal({ status: 'ditolak' }), []);

  assert.equal(bisaBatalHome({ status: 'menunggu', payment_status: 'belum_bayar' }), true);
  assert.equal(bisaBatalHome({ status: 'diterima' }), false);
  assert.equal(bisaBayarHome({ status: 'menunggu', payment_status: 'belum_bayar' }), false);
  assert.equal(bisaBayarHome({ status: 'diterima', payment_status: 'belum_bayar' }), true);
  assert.equal(bisaBayarHome({ status: 'selesai', payment_status: 'lunas' }), false);
  assert.deepEqual(aksiDokterHome({ status: 'menunggu', doctor: '' }, 'dok1'), ['diterima', 'ditolak']);
  assert.deepEqual(aksiDokterHome({ status: 'menunggu', doctor: '', rejected_by: 'dok1' }, 'dok1'), []);
  assert.deepEqual(aksiDokterHome({ status: 'diterima', doctor: 'dok1' }, 'dok1'), ['selesai']);
  assert.deepEqual(aksiDokterHome({ status: 'diterima', doctor: 'dok2' }, 'dok1'), []);

  assert.equal(bisaBalasKonsul({ status: 'terbuka', doctor: '' }, 'dokter', 'dok1'), true);
  assert.equal(bisaBalasKonsul({ status: 'ditangani', doctor: 'dok2' }, 'dokter', 'dok1'), false);
  assert.equal(bisaBalasKonsul({ status: 'ditutup' }, 'orang_tua', 'u1'), false);
  assert.equal(bisaBalasKonsul({ status: 'terbuka' }, 'petugas', 'p1'), false);
  assert.equal(bisaTutupKonsul({ status: 'ditangani', doctor: 'dok1' }, 'dokter', 'dok1'), true);
  assert.equal(bisaTutupKonsul({ status: 'terbuka', doctor: '' }, 'dokter', 'dok1'), false);
});
