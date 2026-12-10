// Tes pencarian toleran salah ketik. Jalankan: npm test
// Data fasilitas di bawah disalin dari data fasilitas JejakTumbuh (recommendation-service).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { batasSalah, buatIndeks, cari, jarak, kataKata, normalisasi } from '../src/utils/fuzzySearch.js';

const JENIS = {
  posyandu: 'Posyandu',
  puskesmas: 'Puskesmas',
  klinik_tumbuh_kembang: 'Klinik Tumbuh Kembang',
  dokter_gigi_anak: 'Dokter Gigi Anak',
  rumah_sakit: 'Rumah Sakit',
};

const FASILITAS = [
  { type: 'puskesmas', name: 'UPTD Puskesmas Dago', address: 'Jl. Ir. H. Juanda No.360, Dago, Kec. Coblong' },
  { type: 'puskesmas', name: 'UPTD Puskesmas Sekeloa', address: 'Jl. TB. Ismail Bawah No.4, Kec. Coblong' },
  { type: 'puskesmas', name: 'UPTD Puskesmas Cikutra Lama', address: 'Jl. Cikutra Barat No.118, Sadang Serang, Kec. Coblong' },
  { type: 'puskesmas', name: 'UPTD Puskesmas Tamansari', address: 'Jl. Kebon Bibit Utara II No.182/58, Tamansari, Kec. Bandung Wetan' },
  { type: 'puskesmas', name: 'Puskesmas Ciumbuleuit', address: 'Jl. Bukit Resik No.1, Hegarmanah, Kec. Cidadap' },
  { type: 'puskesmas', name: 'UPT Puskesmas Ibrahim Adjie', address: 'Jl. Ibrahim Adjie No.88, Kebonwaru, Kec. Batununggal' },
  { type: 'dokter_gigi_anak', name: 'Rumah Sakit Gigi dan Mulut Universitas Padjadjaran (RSGM Unpad)', address: 'Jl. Sekeloa Selatan I No.1, Lebakgede, Kec. Coblong' },
  { type: 'rumah_sakit', name: 'Rumah Sakit Santo Borromeus', address: 'Jl. Ir. H. Juanda No.100, Lebakgede, Kec. Coblong' },
  { type: 'rumah_sakit', name: 'RSUP Dr. Hasan Sadikin', address: 'Jl. Pasteur No.38, Pasteur, Kec. Sukajadi' },
  { type: 'rumah_sakit', name: 'RSIA Limijati', address: 'Jl. L.L.R.E. Martadinata No.39, Citarum, Kec. Bandung Wetan' },
  { type: 'klinik_tumbuh_kembang', name: 'Klinik Tumbuh Kembang Anak Mayapada Hospital Bandung', address: 'Jl. Terusan Buah Batu No.5, Batununggal, Kec. Bandung Kidul' },
];

const indeks = buatIndeks(FASILITAS, (f) => [f.name, JENIS[f.type], f.address]);
const nama = (kueri) => cari(indeks, kueri).hasil.map((f) => f.name);
const semuaPuskesmas = FASILITAS.filter((f) => f.type === 'puskesmas').map((f) => f.name);

test('normalisasi: huruf kecil, tanpa tanda baca, spasi rapi', () => {
  assert.equal(normalisasi('  RSUP   Dr. Hasan-Sadikin!! '), 'rsup dr hasan sadikin');
  assert.equal(normalisasi(''), '');
  assert.equal(normalisasi(null), '');
});

test('singkatan diganti kepanjangannya', () => {
  assert.deepEqual(kataKata('pkm'), ['puskesmas']);
  assert.deepEqual(kataKata('RS Hasan'), ['rumah', 'sakit', 'hasan']);
  assert.deepEqual(kataKata('rsia'), ['rumah', 'sakit', 'ibu', 'dan', 'anak']);
  assert.deepEqual(kataKata('rsgm'), ['rumah', 'sakit', 'gigi', 'dan', 'mulut']);
});

test('batas salah huruf menurut panjang kata', () => {
  assert.equal(batasSalah(3), 0);
  assert.equal(batasSalah(4), 1);
  assert.equal(batasSalah(5), 1);
  assert.equal(batasSalah(6), 2);
});

test('jarak Damerau-Levenshtein', () => {
  assert.equal(jarak('puskesmas', 'puskesmas'), 0);
  assert.equal(jarak('pukesmas', 'puskesmas'), 1);
  assert.equal(jarak('puskesmaz', 'puskesmas'), 1);
  assert.equal(jarak('pusekmsas', 'puskesmas'), 2);
  assert.equal(jarak('pusksemas', 'puskesmas'), 1); // tukar dua huruf bersebelahan
  assert.ok(jarak('abcdef', 'uvwxyz', 2) > 2);
});

test('"pukesmas" (kurang satu huruf) menampilkan semua puskesmas', () => {
  const r = cari(indeks, 'pukesmas');
  assert.deepEqual([...r.hasil.map((f) => f.name)].sort(), [...semuaPuskesmas].sort());
  assert.equal(r.koreksi, 'puskesmas');
});

test('"puskesmaz" (salah satu huruf) menampilkan semua puskesmas', () => {
  const r = cari(indeks, 'puskesmaz');
  assert.deepEqual([...r.hasil.map((f) => f.name)].sort(), [...semuaPuskesmas].sort());
  assert.equal(r.koreksi, 'puskesmas');
});

test('"PUSKESMAS dago" menampilkan Puskesmas Dago tanpa koreksi', () => {
  const r = cari(indeks, 'PUSKESMAS dago');
  assert.deepEqual(r.hasil.map((f) => f.name), ['UPTD Puskesmas Dago']);
  assert.equal(r.koreksi, null);
});

test('"boromeus" menampilkan RS Santo Borromeus', () => {
  const r = cari(indeks, 'boromeus');
  assert.deepEqual(r.hasil.map((f) => f.name), ['Rumah Sakit Santo Borromeus']);
  assert.equal(r.koreksi, 'borromeus');
});

test('"rs hasan" menampilkan RSUP Dr. Hasan Sadikin', () => {
  assert.deepEqual(nama('rs hasan'), ['RSUP Dr. Hasan Sadikin']);
});

test('"pkm sekeloa" menampilkan Puskesmas Sekeloa, bukan RSGM di Jl. Sekeloa', () => {
  assert.deepEqual(nama('pkm sekeloa'), ['UPTD Puskesmas Sekeloa']);
});

test('"limijati" menampilkan RSIA Limijati', () => {
  assert.deepEqual(nama('limijati'), ['RSIA Limijati']);
});

test('awalan kata tetap cocok saat masih mengetik', () => {
  assert.ok(nama('borro').includes('Rumah Sakit Santo Borromeus'));
});

test('cocok persis di nama didahulukan', () => {
  // "dago" persis ada di nama Puskesmas Dago; fasilitas lain tidak memuatnya
  assert.equal(nama('dago')[0], 'UPTD Puskesmas Dago');
  // Nama yang memuat kata persis di atas yang hanya mirip
  assert.equal(nama('sekeloa')[0], 'UPTD Puskesmas Sekeloa');
});

test('kata kosong mengembalikan semua data dengan urutan asli', () => {
  const r = cari(indeks, '   ');
  assert.equal(r.hasil.length, FASILITAS.length);
  assert.deepEqual(r.hasil, FASILITAS);
  assert.equal(r.koreksi, null);
});

test('kata acak tidak cocok dengan apa pun', () => {
  for (const k of ['qwrtzx', 'zzzz', 'xyz', 'kucingterbang']) {
    const r = cari(indeks, k);
    assert.deepEqual(r.hasil, [], `"${k}" seharusnya tidak cocok`);
    assert.equal(r.koreksi, null);
  }
});

test('kata pendek (1-3 huruf) tidak dikoreksi', () => {
  // "dgo" tidak boleh dianggap "dago" karena kata 3 huruf harus persis atau awalan
  assert.deepEqual(nama('dgo'), []);
});

test('buatIndeks menerima daftar nama kolom selain fungsi (tidak crash)', () => {
  const data = [{ name: 'dr. Demo' }, { name: 'dr. Contoh Kedua' }];
  assert.doesNotThrow(() => buatIndeks(data, ['name']));
  assert.deepEqual(cari(buatIndeks(data, ['name']), 'kedua').hasil.map((x) => x.name), ['dr. Contoh Kedua']);
  assert.deepEqual(cari(buatIndeks(data, (d) => [d.name]), 'demo').hasil.map((x) => x.name), ['dr. Demo']);
});
