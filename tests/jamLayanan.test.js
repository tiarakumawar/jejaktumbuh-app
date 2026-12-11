// Tes jam layanan faskes dan jam praktik dokter (/service-hours), serta daftar menu dokter. Jalankan: npm test
import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyJam, dateDariJam, jamDariDate, menitDari, teksJam, urutJam, validasiJam } from '../src/utils/jamLayanan.js';
import { bisaBalasKonsul, cocokHomeDokter } from '../src/utils/status.js';
import * as Api from '../src/services/ApiService.js';

test('validasi jam mengikuti aturan server: urutan jam, habis dibagi durasi, kuota, dan tabrakan', () => {
  const dasar = { hari: 1, jamMulai: '07:30', jamSelesai: '11:00', durasi: 30, kuota: 5 };
  assert.deepEqual(validasiJam(dasar), {});
  assert.ok(validasiJam({ ...dasar, hari: 0 }).hari);
  assert.ok(validasiJam({ ...dasar, jamSelesai: '07:00' }).jamSelesai);
  assert.match(validasiJam({ ...dasar, durasi: 60 }).jamSelesai, /habis dibagi 60 menit/);
  assert.ok(validasiJam({ ...dasar, kuota: 0 }).kuota);
  assert.ok(validasiJam({ ...dasar, kuota: 501 }).kuota);
  const lain = [{ id: 'j1', hari: 1, jam_mulai: '10:00', jam_selesai: '12:00' }];
  assert.match(validasiJam(dasar, lain).jamMulai, /Bertabrakan dengan jam 10.00 sampai 12.00/);
  assert.deepEqual(validasiJam(dasar, lain, 'j1'), {}, 'mengubah baris itu sendiri bukan tabrakan');
  assert.deepEqual(validasiJam({ ...dasar, hari: 2 }, lain), {});
  assert.deepEqual(validasiJam({ ...dasar, jamMulai: '11:00', jamSelesai: '11:30' }, [{ id: 'x', hari: 1, jam_mulai: '07:30', jam_selesai: '11:00' }]), {},
    'jam yang bersambung tidak bertabrakan');
  // Jam konsultasi dokter: tanpa durasi dan kuota
  assert.deepEqual(validasiJam({ hari: 6, jamMulai: '19:00', jamSelesai: '21:00', konsultasi: true }), {});
});

test('body jam: petugas mengirim service, dokter mengirim keperluan hanya saat membuat', () => {
  const isi = { hari: 1, jamMulai: '13:00', jamSelesai: '14:00', durasi: 30, kuota: 3 };
  assert.deepEqual(bodyJam(isi, { serviceId: 'lydagorutin0001' }),
    { hari: 1, jam_mulai: '13:00', jam_selesai: '14:00', durasi_slot_menit: 30, kuota: 3, service: 'lydagorutin0001' });
  assert.deepEqual(bodyJam(isi, { serviceId: 'lydagorutin0001', baru: false }),
    { hari: 1, jam_mulai: '13:00', jam_selesai: '14:00', durasi_slot_menit: 30, kuota: 3 });
  assert.deepEqual(bodyJam({ hari: 6, jamMulai: '19:00', jamSelesai: '21:00' }, { keperluan: 'konsultasi' }),
    { hari: 6, jam_mulai: '19:00', jam_selesai: '21:00', keperluan: 'konsultasi' });
  assert.deepEqual(bodyJam({ hari: 6, jamMulai: '19:00', jamSelesai: '21:00' }, { keperluan: 'konsultasi', baru: false }),
    { hari: 6, jam_mulai: '19:00', jam_selesai: '21:00' });
  assert.equal(bodyJam(isi, { keperluan: 'home_service' }).keperluan, 'home_service');
});

test('jam dari pemilih jam, urutan per hari, dan teks jam', () => {
  assert.equal(jamDariDate(new Date(2026, 11, 14, 7, 5)), '07:05');
  assert.equal(jamDariDate(dateDariJam('15:30')), '15:30');
  assert.equal(menitDari('07.30'), 450);
  assert.deepEqual(urutJam([{ hari: 2, jam_mulai: '07:00' }, { hari: 1, jam_mulai: '13:00' }, { hari: 1, jam_mulai: '07:30' }])
    .map((x) => `${x.hari} ${x.jam_mulai}`), ['1 07:30', '1 13:00', '2 07:00']);
  assert.equal(teksJam({ jam_mulai: '07:30', jam_selesai: '11:00', durasi_slot_menit: 30, kuota: 5 }), '07.30 sampai 11.00 · slot 30 menit · 5 orang per slot');
  assert.equal(teksJam({ keperluan: 'konsultasi', jam_mulai: '19:00', jam_selesai: '21:00', durasi_slot_menit: 0 }), '19.00 sampai 21.00');
});

const fetchAsli = globalThis.fetch;
afterEach(() => { globalThis.fetch = fetchAsli; });
test('jam praktik dokter dibaca dengan filter doctor dan keperluan', async () => {
  let url = '';
  globalThis.fetch = async (u) => { url = u; return new Response(JSON.stringify({ items: [] }), { status: 200 }); };
  await Api.getServiceHours({ doctorId: 'qam14ihkjyqq7z0', keperluan: 'konsultasi' });
  assert.match(decodeURIComponent(url), /doctor='qam14ihkjyqq7z0' && keperluan='konsultasi'/);
});

test('dokter yang dipilih bisa membalas konsultasi terbuka (kontrak 1.4.0+, doctor terisi sejak awal)', () => {
  assert.equal(bisaBalasKonsul({ status: 'terbuka', doctor: 'dok1' }, 'dokter', 'dok1'), true);
  assert.equal(bisaBalasKonsul({ status: 'terbuka', doctor: 'dok2' }, 'dokter', 'dok1'), false);
  assert.equal(bisaBalasKonsul({ status: 'ditangani', doctor: 'dok1' }, 'dokter', 'dok1'), true);
});

test('bagian pesanan dokter ke rumah: menunggu, diterima, selesai, ditolak', () => {
  const saya = 'dok1';
  const data = [
    { id: 'a', status: 'menunggu', doctor: '', assigned_doctor: saya },
    { id: 'b', status: 'diterima', doctor: saya, assigned_doctor: saya },
    { id: 'c', status: 'selesai', doctor: saya, assigned_doctor: saya },
    { id: 'd', status: 'ditolak', doctor: '', assigned_doctor: saya, rejected_by: saya },
    { id: 'e', status: 'dibatalkan', doctor: '', assigned_doctor: saya },
  ];
  const ambil = (b) => data.filter((h) => cocokHomeDokter(b, h, saya)).map((h) => h.id);
  assert.deepEqual(ambil('menunggu'), ['a']);
  assert.deepEqual(ambil('diterima'), ['b']);
  assert.deepEqual(ambil('selesai'), ['c']);
  assert.deepEqual(ambil('ditolak'), ['d']);
});
