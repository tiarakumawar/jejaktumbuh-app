// Tes pilih dokter dan slot home service: UTC ke WIB, kelompok slot per tanggal, biaya. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  catatanTidakTersedia, idDokter, indeksDokter, kelompokSlot, ketersediaan, labelTanggal, teksBiayaDokter, urutkanDokter, utcKeWib,
} from '../src/utils/dokter.js';
import { cari } from '../src/utils/fuzzySearch.js';

test('UTC ke WIB (UTC+7), termasuk pergantian tanggal', () => {
  assert.deepEqual(utcKeWib('2026-12-14 08:00:00.000Z'), { tanggal: '2026-12-14', jam: '15.00', hari: 'Senin' });
  assert.deepEqual(utcKeWib('2026-12-14 00:30:00.000Z'), { tanggal: '2026-12-14', jam: '07.30', hari: 'Senin' });
  assert.equal(utcKeWib('2026-12-14 17:00:00.000Z').tanggal, '2026-12-15'); // 00.00 WIB esoknya
  assert.equal(utcKeWib('2026-12-14 16:59:00.000Z').jam, '23.59');
  assert.equal(utcKeWib(''), null);
  assert.equal(utcKeWib('bukan tanggal'), null);
});

test('hasil WIB sama dengan tanggal dan jam yang ditulis server (contoh dari staging)', () => {
  const slot = { mulai: '2026-12-11 08:00:00.000Z', tanggal: '2026-12-11', hari: 'Jumat', jam: '15:00' };
  const w = utcKeWib(slot.mulai);
  assert.equal(w.tanggal, slot.tanggal);
  assert.equal(w.hari, slot.hari);
  assert.equal(w.jam, slot.jam.replace(':', '.'));
});

test('label chip tanggal', () => {
  assert.deepEqual(labelTanggal('2026-12-14'), { hari: 'Sen', tanggal: '14 Des', panjang: 'Senin, 14 Des 2026' });
});

const s = (mulai, sisa = 1) => ({ mulai, sisa_kuota: sisa, kuota: 1 });
const sekarang = new Date('2026-12-11T05:00:00Z'); // 12.00 WIB

test('slot dikelompokkan per tanggal WIB dan diurutkan', () => {
  const g = kelompokSlot([
    s('2026-12-14 09:00:00.000Z'),
    s('2026-12-11 09:00:00.000Z'),
    s('2026-12-14 08:00:00.000Z'),
    s('2026-12-11 08:00:00.000Z'),
    s('2026-12-14 17:30:00.000Z'), // 00.30 WIB tanggal 15
  ], sekarang);
  assert.deepEqual(g.map((x) => x.tanggal), ['2026-12-11', '2026-12-14', '2026-12-15']);
  assert.deepEqual(g[0].slot.map((x) => x.jam), ['15.00', '16.00']);
  assert.deepEqual(g[1].slot.map((x) => x.jam), ['15.00', '16.00']);
  assert.equal(g[2].slot[0].jam, '00.30');
  assert.equal(g[1].label.tanggal, '14 Des');
});

test('waktu yang dikirim adalah mulai (UTC) apa adanya', () => {
  const g = kelompokSlot([s('2026-12-14 08:00:00.000Z')], sekarang);
  assert.equal(g[0].slot[0].mulai, '2026-12-14 08:00:00.000Z');
});

test('slot lewat, kuota habis, dan data rusak dibuang; tanggal kosong tidak ikut', () => {
  const g = kelompokSlot([
    s('2026-12-11 04:00:00.000Z'), // 11.00 WIB, sudah lewat
    s('2026-12-12 08:00:00.000Z', 0), // penuh
    { mulai: '' },
    s('2026-12-13 08:00:00.000Z'),
  ], sekarang);
  assert.deepEqual(g.map((x) => x.tanggal), ['2026-12-13']);
  assert.deepEqual(kelompokSlot([], sekarang), []);
  assert.deepEqual(kelompokSlot(undefined, sekarang), []);
});

test('biaya dari profil dokter; 0 berarti belum dicantumkan', () => {
  assert.equal(teksBiayaDokter({ biaya_home_service: 150000 }), 'Rp150.000');
  const d = { biaya_home_service: 150000, biaya_konsultasi: 50000 };
  assert.equal(teksBiayaDokter(d, 'konsultasi'), 'Rp50.000');
  assert.equal(teksBiayaDokter(d, 'home_service'), 'Rp150.000');
  assert.equal(teksBiayaDokter({ biaya_home_service: 150000, biaya_konsultasi: 0 }, 'konsultasi'), 'Biaya belum dicantumkan');
  assert.equal(teksBiayaDokter({ biaya_home_service: 0 }), 'Biaya belum dicantumkan');
  assert.equal(teksBiayaDokter({}), 'Biaya belum dicantumkan');
});

test('parameter dokter dari layar lain boleh objek atau id', () => {
  assert.equal(idDokter({ id: 'd1', name: 'dr. A' }), 'd1');
  assert.equal(idDokter('d2'), 'd2');
  assert.equal(idDokter(undefined), null);
});

// ---------- Ketersediaan konsultasi (kontrak 1.4.2) ----------
// Sekarang: Jumat 11 Desember 2026 05.00 WIB (Kamis 10 Des 22.00 UTC)
const kini = new Date('2026-12-10T22:00:00Z');
const dr = (nama, tersedia, berikut) => ({ id: nama, name: nama, tersedia_sekarang: tersedia, tersedia_berikutnya: berikut });

test('teks ketersediaan dalam WIB: hari ini, besok, atau nama hari', () => {
  assert.deepEqual(ketersediaan(dr('a', true, ''), kini), { nada: 'tersedia', teks: 'Tersedia sekarang' });
  assert.equal(ketersediaan(dr('b', false, '2026-12-11 00:00:00.000Z'), kini).teks, 'Membalas lagi hari ini, 07.00');
  assert.equal(ketersediaan(dr('c', false, '2026-12-11 12:00:00.000Z'), kini).teks, 'Membalas lagi hari ini, 19.00');
  assert.equal(ketersediaan(dr('d', false, '2026-12-12 00:00:00.000Z'), kini).teks, 'Membalas lagi besok, 07.00');
  assert.equal(ketersediaan(dr('e', false, '2026-12-14 12:00:00.000Z'), kini).teks, 'Membalas lagi Senin, 19.00');
  assert.deepEqual(ketersediaan(dr('f', false, ''), kini), { nada: 'kosong', teks: 'Jadwal belum dicantumkan' });
  assert.equal(ketersediaan({}, kini).nada, 'kosong');
});

test('catatan di form hanya kalau dokter terpilih sedang tidak tersedia', () => {
  assert.equal(catatanTidakTersedia(dr('a', true, ''), kini), null);
  assert.equal(catatanTidakTersedia(null, kini), null);
  assert.equal(catatanTidakTersedia(dr('b', false, '2026-12-14 12:00:00.000Z'), kini),
    'Dokter ini akan membalas mulai Senin, 19.00. Untuk keadaan darurat, segera ke fasilitas kesehatan terdekat.');
  assert.match(catatanTidakTersedia(dr('c', false, ''), kini), /belum dicantumkan\. Untuk keadaan darurat/);
});

test('urutan konsultasi: tersedia sekarang di atas, lalu yang paling cepat membalas, lalu tanpa jadwal', () => {
  const daftar = [
    dr('Zaki', false, ''),
    dr('Budi', false, '2026-12-14 12:00:00.000Z'),
    dr('Ani', false, '2026-12-11 00:00:00.000Z'),
    dr('Yuni', true, ''),
    dr('Citra', true, ''),
  ];
  assert.deepEqual(urutkanDokter(daftar, 'konsultasi').map((d) => d.name), ['Citra', 'Yuni', 'Ani', 'Budi', 'Zaki']);
  assert.equal(daftar[0].name, 'Zaki'); // daftar asli tidak berubah
  assert.equal(urutkanDokter(daftar, 'konsultasi').length, 5); // semua dokter tetap bisa dipilih
});

test('urutan Dokter ke Rumah: menurut nama', () => {
  assert.deepEqual(urutkanDokter([dr('dr. Demo', false, ''), dr('dr. Contoh', true, '')], 'home_service').map((d) => d.name),
    ['dr. Contoh', 'dr. Demo']);
  assert.deepEqual(urutkanDokter(undefined, 'konsultasi'), []);
});

// ---------- Pencarian di lembar pilih dokter (persis seperti LembarDokter di pilihDokter.js) ----------
const STAGING = [
  { id: 'd1', name: 'dr. Demo JejakTumbuh', spesialisasi: 'Dokter umum (data contoh)', tempat_praktik: 'Praktik dokter demo, Coblong, Kota Bandung (data contoh)', area_layanan: 'Coblong, Kota Bandung', tersedia_sekarang: false, tersedia_berikutnya: '2026-12-11 12:00:00.000Z' },
  { id: 'd2', name: 'dr. Contoh Kedua', spesialisasi: 'Dokter umum (data contoh)', tempat_praktik: 'Klinik contoh JejakTumbuh, Kota Bandung (data contoh)', area_layanan: '', tersedia_sekarang: false, tersedia_berikutnya: '2026-12-11 00:00:00.000Z' },
];
const cariDokter = (list, kata, jenis = 'konsultasi') => cari(indeksDokter(urutkanDokter(list, jenis)), kata).hasil;

test('lembar pilih dokter: membuat indeks tidak crash dan kata kosong menampilkan semua dokter', () => {
  assert.doesNotThrow(() => indeksDokter(STAGING));
  assert.deepEqual(cariDokter(STAGING, '').map((d) => d.id), ['d2', 'd1']);
  assert.deepEqual(indeksDokter(undefined), []);
  assert.doesNotThrow(() => indeksDokter([{ id: 'x', name: 'dr. Tanpa Data' }])); // field kosong
});

test('lembar pilih dokter: cari nama, toleran salah ketik, dan tempat praktik', () => {
  assert.deepEqual(cariDokter(STAGING, 'kedua').map((d) => d.id), ['d2']);
  assert.deepEqual(cariDokter(STAGING, 'kedau').map((d) => d.id), ['d2']);
  assert.deepEqual(cariDokter(STAGING, 'coblong').map((d) => d.id), ['d1']);
  assert.deepEqual(cariDokter(STAGING, 'zzzz'), []);
});
