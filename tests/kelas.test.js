// Tes rekomendasi kelas Kuis Gizi dan anak terpilih. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rekomendasiKelas, usiaTahun } from '../src/utils/kelas.js';
import { kunciAnakTerpilih, tentukanAnakTerpilih } from '../src/utils/anakTerpilih.js';

const HARI_INI = new Date(2026, 11, 10); // 10 Desember 2026
const anak = (birth, name = 'Budi') => ({ name, birth_date: `${birth} 00:00:00.000Z` });

test('usia dihitung menurut kalender, termasuk sehari sebelum ulang tahun', () => {
  assert.equal(usiaTahun('2018-12-10 00:00:00.000Z', HARI_INI), 8);
  assert.equal(usiaTahun('2018-12-11 00:00:00.000Z', HARI_INI), 7);
  assert.equal(usiaTahun('', HARI_INI), null);
  assert.equal(usiaTahun('2027-01-01', HARI_INI), null);
});

test('di bawah 6 tahun tidak ada saran', () => {
  assert.equal(rekomendasiKelas(anak('2021-01-01'), HARI_INI), null); // 5 tahun
  assert.equal(rekomendasiKelas(anak('2020-12-11'), HARI_INI), null); // 5 tahun, besok 6
  assert.equal(rekomendasiKelas(null, HARI_INI), null);
});

test('6 sampai 12 tahun: 6-7 kelas 1, lalu naik satu kelas per tahun', () => {
  const harapan = { 6: 1, 7: 1, 8: 2, 9: 3, 10: 4, 11: 5, 12: 6 };
  for (const [usia, kelas] of Object.entries(harapan)) {
    const r = rekomendasiKelas(anak(`${2026 - Number(usia)}-06-01`), HARI_INI);
    assert.equal(r.kelas, kelas, `usia ${usia}`);
    assert.equal(r.usia, Number(usia));
  }
});

test('alasan menyebut nama dan usia', () => {
  assert.equal(rekomendasiKelas(anak('2018-01-20', 'Budi'), HARI_INI).alasan, 'Disarankan kelas 2 sesuai usia Budi (8 tahun)');
  assert.equal(rekomendasiKelas(anak('2019-03-01', 'Salsa'), HARI_INI).alasan, 'Disarankan kelas 1 sesuai usia Salsa (7 tahun)');
});

test('13 tahun ke atas: kelas 6 dengan keterangan kuis untuk anak SD', () => {
  for (const birth of ['2013-12-10', '2010-01-01']) {
    const r = rekomendasiKelas(anak(birth), HARI_INI);
    assert.equal(r.kelas, 6);
    assert.equal(r.alasan, 'Kuis ditujukan untuk anak SD. Disarankan kelas 6 (tertinggi yang tersedia).');
  }
});

test('anak terpilih: yang tersimpan, atau anak pertama kalau sudah dihapus', () => {
  const daftar = [{ id: 'a' }, { id: 'b' }];
  assert.equal(tentukanAnakTerpilih(daftar, 'b').id, 'b');
  assert.equal(tentukanAnakTerpilih(daftar, 'terhapus').id, 'a');
  assert.equal(tentukanAnakTerpilih(daftar, null).id, 'a');
  assert.equal(tentukanAnakTerpilih([], 'a'), null);
  assert.equal(tentukanAnakTerpilih(null, 'a'), null);
  assert.equal(kunciAnakTerpilih('u1'), 'jejaktumbuh_anak_terpilih_u1');
});
