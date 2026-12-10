// Tes pilih dokter dan slot home service: UTC ke WIB, kelompok slot per tanggal, biaya. Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idDokter, kelompokSlot, labelTanggal, teksBiayaDokter, utcKeWib } from '../src/utils/dokter.js';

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
  assert.equal(teksBiayaDokter({ biaya_home_service: 0 }), 'Biaya belum dicantumkan');
  assert.equal(teksBiayaDokter({}), 'Biaya belum dicantumkan');
});

test('parameter dokter dari layar lain boleh objek atau id', () => {
  assert.equal(idDokter({ id: 'd1', name: 'dr. A' }), 'd1');
  assert.equal(idDokter('d2'), 'd2');
  assert.equal(idDokter(undefined), null);
});
