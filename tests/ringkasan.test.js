import test from 'node:test';
import assert from 'node:assert/strict';
import { angkaRingkasan, badgeTab, KONSUL_ORANG_TUA, labelBadge } from '../src/utils/ringkasan.js';
import { aksiVerifikasi, grupAngkaAdmin, kartuAngkaAdmin, rincianAngkaAdmin, susunVerifikasi, validasiAlasanTolak } from '../src/utils/admin.js';
import { bodyDaftar, hitungHuruf, spesialisasiDari, validasiPeran, validasiSpesialisasi } from '../src/utils/akunPeran.js';
import { jadwalHariIni, kunjunganHariIni, statusKonsulDokter } from '../src/utils/dashboard.js';
import { ditolakBelumDilihat, keadaanFaskes } from '../src/utils/faskesAnak.js';

test('label badge: kosong untuk 0, angka 1-9, "9+" di atas 9', () => {
  assert.equal(labelBadge(0), '');
  assert.equal(labelBadge(undefined), '');
  assert.equal(labelBadge(-2), '');
  assert.equal(labelBadge(true), '');
  assert.equal(labelBadge('x'), '');
  assert.equal(labelBadge(1), '1');
  assert.equal(labelBadge(9), '9');
  assert.equal(labelBadge(10), '9+');
  assert.equal(labelBadge(250), '9+');
});

// Contoh respons staging /ringkasan-saya
const ORTU = { peran: 'orang_tua', angka: { jadwal_wajib_belum_dikonfirmasi_7_hari: 2, pengajuan_faskes_ditolak_belum_dilihat: 0, home_service_status_berubah_belum_dilihat: 0, konsultasi_belum_dibaca: 3 } };
const DOKTER = { peran: 'dokter', angka: { kunjungan_hari_ini: 0, tersedia_sekarang: true, konsultasi_belum_dibalas: 2, konsultasi_belum_dibaca: 1, home_service_menunggu: 12 } };
const PETUGAS = { peran: 'petugas', angka: { jadwal_hari_ini_belum_diukur: 1, pengajuan_menunggu: 4, jadwal_hari_ini: 5, jadwal_mendatang_belum_dikonfirmasi_orang_tua: 4 } };
const ADMIN = {
  peran: 'admin',
  angka: {
    akun_menunggu_verifikasi: 2,
    pengguna: { orang_tua: { aktif: 3, total: 3 }, dokter: { aktif: 2, menunggu_verifikasi: 1, total: 3 }, petugas: { aktif: 1, total: 2 } },
    anak: 2, pengukuran: 6, jadwal_bulan_ini: { bulan: '2026-12', total: 4, wajib: 2 },
    konsultasi: { terbuka: 2, ditutup: 1, total: 3 }, pesanan_home_service: { menunggu: 0, total: 3 },
  },
};

test('badge tab per peran dari /ringkasan-saya', () => {
  assert.deepEqual(badgeTab('orang_tua', ORTU), { Agenda: 3, Anakku: 0 });
  assert.deepEqual(badgeTab('dokter', DOKTER), { KonsulDokter: 1, HomeDokter: 12 });
  assert.deepEqual(badgeTab('petugas', PETUGAS), { AnakPetugas: 4, JadwalPetugas: 1 });
  assert.deepEqual(badgeTab('admin', ADMIN), { Verifikasi: 2 });
  // Belum dimuat atau peran tanpa badge
  assert.deepEqual(badgeTab('orang_tua', null), { Agenda: 0, Anakku: 0 });
  assert.deepEqual(badgeTab('tamu', null), {});
  // Angka boolean dan objek tidak dihitung sebagai badge
  assert.equal(angkaRingkasan(DOKTER, 'tersedia_sekarang'), 0);
  assert.equal(angkaRingkasan(ADMIN, 'pengguna'), 0);
  assert.equal(angkaRingkasan(ORTU.angka, 'jadwal_wajib_belum_dikonfirmasi_7_hari'), 2);
});

const AKUN = [
  { id: 'p1', role: 'petugas', status_akun: 'aktif', tanggal_daftar: '2026-12-10 16:31:19.220Z' },
  { id: 'd1', role: 'dokter', status_akun: 'menunggu_verifikasi', tanggal_daftar: '2026-12-11 04:05:06.117Z' },
  { id: 'p2', role: 'petugas', status_akun: 'menunggu_verifikasi', tanggal_daftar: '2026-12-11 03:00:00.000Z' },
  { id: 'd2', role: 'dokter', status_akun: 'ditolak', alasan_penolakan: 'STR tidak terbaca', tanggal_daftar: '2026-12-09 01:00:00.000Z' },
  { id: 'd3', role: 'dokter', status_akun: 'aktif', tanggal_daftar: '2026-12-11 05:00:00.000Z' },
  { id: 'o1', role: 'orang_tua', status_akun: 'aktif', tanggal_daftar: '2026-12-11 06:00:00.000Z' },
];

test('daftar verifikasi: bagian, jumlah, dan urutan', () => {
  const m = susunVerifikasi(AKUN, 'menunggu_verifikasi');
  assert.deepEqual(m.daftar.map((a) => a.id), ['p2', 'd1']); // paling lama menunggu di atas
  assert.deepEqual(m.jumlah, { menunggu_verifikasi: 2, ditolak: 1, aktif: 2 }); // akun orang tua tidak ikut
  assert.deepEqual(m.pilihan, [['menunggu_verifikasi', 'Menunggu (2)', 2], ['ditolak', 'Ditolak'], ['aktif', 'Aktif']]);
  assert.deepEqual(susunVerifikasi(AKUN, 'aktif').daftar.map((a) => a.id), ['d3', 'p1']); // terbaru di atas
  assert.deepEqual(susunVerifikasi(AKUN, 'ditolak').daftar.map((a) => a.id), ['d2']);
  assert.deepEqual(susunVerifikasi([], 'menunggu_verifikasi').pilihan[0], ['menunggu_verifikasi', 'Menunggu', 0]);
  assert.deepEqual(aksiVerifikasi(AKUN[1]), ['terima', 'tolak']);
  assert.deepEqual(aksiVerifikasi(AKUN[3]), ['terima']); // akun ditolak bisa diterima ulang
  assert.deepEqual(aksiVerifikasi(AKUN[0]), []);
});

test('alasan penolakan wajib dan maksimal 300 karakter', () => {
  assert.match(validasiAlasanTolak(''), /alasan/);
  assert.match(validasiAlasanTolak('  ab '), /alasan/);
  assert.equal(validasiAlasanTolak('Nomor STR tidak bisa diverifikasi.'), '');
  assert.match(validasiAlasanTolak('a'.repeat(301)), /300/);
  assert.equal(validasiAlasanTolak('a'.repeat(300)), '');
});

test('kartu angka admin dari ringkasan, tanpa keterangan tambahan', () => {
  const k = Object.fromEntries(kartuAngkaAdmin(ADMIN.angka).map((x) => [x.kunci, x]));
  assert.equal(k.orang_tua.angka, 3);
  assert.equal(k.dokter.angka, 2);
  assert.equal(k.jadwal.angka, 4);
  assert.equal(k.konsultasi.angka, 3);
  assert.equal(k.home.angka, 3);
  assert.ok(Object.values(k).every((x) => !('sub' in x)));
  // Anak dan pengukuran pindah ke layar Pantau
  assert.equal(k.anak, undefined);
  assert.equal(k.pengukuran, undefined);
  // Ringkasan kosong: semua 0, tidak error
  assert.ok(kartuAngkaAdmin(null).every((x) => x.angka === 0));
});

test('kartu admin: Pengguna dan Aktivitas masing-masing 3 kartu, dua warna berselang', () => {
  const g = grupAngkaAdmin(ADMIN.angka);
  assert.deepEqual(g.map((x) => [x.judul, x.kartu.map((k) => k.kunci)]), [
    ['Pengguna', ['orang_tua', 'dokter', 'petugas']],
    ['Aktivitas', ['konsultasi', 'home', 'jadwal']],
  ]);
  assert.deepEqual(g[0].kartu.map((k) => k.tone), ['blue', 'green', 'blue']);
  assert.deepEqual(g[1].kartu.map((k) => k.tone), ['yellow', 'orange', 'yellow']);
  // Label muat satu baris di kartu sepertiga lebar layar 360 (sekitar 16 karakter)
  assert.ok(kartuAngkaAdmin(ADMIN.angka).every((k) => k.label.length <= 16));
});

test('rincian kartu admin: angka per status dan layar tujuan', () => {
  const d = rincianAngkaAdmin('dokter', ADMIN.angka);
  assert.equal(d.angka, 2);
  assert.deepEqual(d.baris, [['Aktif', 2], ['Menunggu verifikasi', 1], ['Ditolak', 0], ['Total akun', 3]]);
  assert.equal(d.tujuan.layar, 'Verifikasi');
  assert.equal(rincianAngkaAdmin('orang_tua', ADMIN.angka).tujuan, null);
  const k = rincianAngkaAdmin('konsultasi', { konsultasi: { menunggu_bayar: 1, terbuka: 2, ditangani: 0, ditutup: 1, dibatalkan: 1, total: 5 } });
  assert.equal(k.angka, 5);
  assert.deepEqual(k.baris[0], ['Menunggu bayar', 1]);
  assert.deepEqual(k.tujuan, { layar: 'Pantau', jenis: 'konsultasi', teks: 'Lihat daftar konsultasi' });
  assert.equal(rincianAngkaAdmin('home', ADMIN.angka).tujuan.jenis, 'kunjungan');
  assert.deepEqual(rincianAngkaAdmin('jadwal', ADMIN.angka).baris, [['Jadwal wajib', 2], ['Jadwal tambahan', 2]]);
  assert.equal(rincianAngkaAdmin('lain', ADMIN.angka), null);
  assert.equal(rincianAngkaAdmin('konsultasi', null).angka, 0);
});

test('badge konsultasi orang tua: balasan belum dibaca + menunggu bayar (dihitung aplikasi)', () => {
  const r = { ...ORTU, lokal: { konsultasi_menunggu_bayar: 2 } };
  assert.deepEqual(badgeTab('orang_tua', r), { Agenda: 5, Anakku: 0 });
  assert.equal(angkaRingkasan(r, KONSUL_ORANG_TUA), 5);
  // Angka server tidak tertimpa angka lokal dengan nama sama
  assert.equal(angkaRingkasan({ angka: { x: 1 }, lokal: { x: 9 } }, 'x'), 1);
});

test('spesialisasi dokter: chip, Lainnya minimal 3 huruf (angka dan tanda baca tidak dihitung)', () => {
  assert.equal(hitungHuruf('Sp.A 1'), 3);
  assert.equal(hitungHuruf('12-3.'), 0);
  assert.equal(validasiSpesialisasi({}), 'Pilih spesialisasi.');
  assert.equal(validasiSpesialisasi({ spesialisasiPilihan: 'Spesialis anak' }), '');
  assert.match(validasiSpesialisasi({ spesialisasiPilihan: 'Lainnya', spesialisasiLain: 'Sp' }), /minimal 3 huruf/);
  assert.match(validasiSpesialisasi({ spesialisasiPilihan: 'Lainnya', spesialisasiLain: 'S.1.2.3' }), /minimal 3 huruf/);
  assert.equal(validasiSpesialisasi({ spesialisasiPilihan: 'Lainnya', spesialisasiLain: 'Sp.KFR' }), '');
  assert.equal(spesialisasiDari({ spesialisasiPilihan: 'Lainnya', spesialisasiLain: '  Spesialis THT ' }), 'Spesialis THT');
  assert.equal(spesialisasiDari({ spesialisasiPilihan: 'Dokter gigi anak', spesialisasiLain: 'abaikan' }), 'Dokter gigi anak');
  assert.equal(validasiPeran('dokter', { spesialisasiPilihan: 'Dokter umum', terimaKonsultasi: true }).spesialisasi, undefined);
  const body = bodyDaftar('dokter', { name: 'dr. A', email: 'a@b.id', password: '12345678' },
    { spesialisasiPilihan: 'Lainnya', spesialisasiLain: 'Spesialis kulit', terimaKonsultasi: true });
  assert.equal(body.spesialisasi, 'Spesialis kulit');
  // Admin tidak bisa dipilih saat daftar (tetap 3 peran)
  assert.equal(bodyDaftar('orang_tua', { name: 'A', email: 'a@b.id', password: '12345678' }).role, 'orang_tua');
});

test('dashboard: kunjungan dan jadwal hari ini menurut tanggal WIB', () => {
  const kini = new Date('2026-12-11T04:00:00Z'); // Jumat 11 Des 11.00 WIB
  const home = [
    { id: 'h1', doctor: 'dk', status: 'diterima', scheduled_at: '2026-12-11 09:00:00.000Z' }, // 16.00 WIB
    { id: 'h2', doctor: 'dk', status: 'selesai', scheduled_at: '2026-12-11 01:00:00.000Z' }, // 08.00 WIB
    { id: 'h3', doctor: 'dk', status: 'menunggu', scheduled_at: '2026-12-11 02:00:00.000Z' },
    { id: 'h4', doctor: 'dk', status: 'diterima', scheduled_at: '2026-12-11 17:30:00.000Z' }, // 12 Des 00.30 WIB
    { id: 'h5', doctor: 'lain', status: 'diterima', scheduled_at: '2026-12-11 03:00:00.000Z' },
  ];
  const k = kunjunganHariIni(home, 'dk', kini);
  assert.deepEqual(k.map((h) => h.id), ['h2', 'h1']);
  assert.equal(k[0].jam, '08.00');
  const jadwal = [
    { id: 'a', status: 'dikonfirmasi', scheduled_at: '2026-12-11 02:00:00.000Z' },
    { id: 'b', status: 'menunggu', scheduled_at: '2026-12-11 00:30:00.000Z' },
    { id: 'c', status: 'dibatalkan', scheduled_at: '2026-12-11 01:00:00.000Z' },
    { id: 'd', status: 'selesai', scheduled_at: '2026-12-11 01:30:00.000Z' },
    { id: 'e', status: 'dikonfirmasi', scheduled_at: '2026-12-12 00:30:00.000Z' },
  ];
  const j = jadwalHariIni(jadwal, kini);
  assert.deepEqual(j.map((x) => [x.id, x.jam, x.bisaUkur]), [['b', '07.30', false], ['d', '08.30', false], ['a', '09.00', true]]);
});

test('status jam konsultasi dokter', () => {
  const kini = new Date('2026-12-11T04:00:00Z');
  assert.equal(statusKonsulDokter({ terima_konsultasi: true }, { tersediaSekarang: true, sekarang: kini }).judul, 'Sedang jam konsultasi');
  assert.equal(statusKonsulDokter({ terima_konsultasi: true, tersedia_berikutnya: '2026-12-11 12:00:00.000Z' }, { sekarang: kini }).judul,
    'Jam konsultasi berikutnya Hari ini, 19.00');
  assert.equal(statusKonsulDokter({ terima_konsultasi: true, tersedia_berikutnya: '2026-12-12 12:00:00.000Z' }, { sekarang: kini }).judul,
    'Jam konsultasi berikutnya Besok, 19.00');
  assert.equal(statusKonsulDokter({ terima_konsultasi: true, tersedia_berikutnya: '2026-12-14 12:00:00.000Z' }, { sekarang: kini }).judul,
    'Jam konsultasi berikutnya Senin, 14 Des, 19.00');
  assert.equal(statusKonsulDokter({ terima_konsultasi: true }, { tersediaSekarang: false, sekarang: kini }).nada, 'mati');
  assert.equal(statusKonsulDokter({ terima_konsultasi: false }, { tersediaSekarang: false, sekarang: kini }).judul, 'Konsultasi sedang tidak dibuka');
});

test('pengajuan faskes ditolak yang belum dilihat', () => {
  const links = [
    { id: 'l1', child: 'c1', status: 'ditolak', alasan: 'Di luar wilayah', created: '2026-12-11 01:00:00Z', dilihat_orang_tua_at: '' },
    { id: 'l2', child: 'c2', status: 'ditolak', created: '2026-12-11 01:00:00Z', dilihat_orang_tua_at: '2026-12-11 02:00:00Z' },
    { id: 'l3', child: 'c3', status: 'diterima', created: '2026-12-11 01:00:00Z' },
  ];
  assert.deepEqual(ditolakBelumDilihat(links).map((l) => l.id), ['l1']);
  const k = keadaanFaskes({ id: 'c1' }, links);
  assert.equal(k.ditolak.linkId, 'l1');
  assert.equal(k.ditolak.baru, true);
  assert.equal(keadaanFaskes({ id: 'c2' }, links).ditolak.baru, false);
});
