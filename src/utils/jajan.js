// Perhitungan riwayat jajan di HP: rentang tanggal dan jumlah per hari untuk grafik batang.
// Total, rata-rata, persen batas, penyumbang terbesar, dan rekomendasi tetap dari endpoint ringkasan backend.
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.
import { jumlahHari, tambahHari } from './waktu.js';

export const ZAT = {
  gula: { field: 'gula_g', satuan: 'g', label: 'Gula' },
  natrium: { field: 'natrium_mg', satuan: 'mg', label: 'Garam (natrium)' },
  lemak: { field: 'lemak_g', satuan: 'g', label: 'Lemak' },
};

export const RENTANG_MAKS = 366;

// Rentang bawaan: 7 hari atau 30 hari terakhir sampai hari ini (inklusif)
export function rentangPreset(jumlah, hariIniYmd) {
  return { from: tambahHari(hariIniYmd, -(jumlah - 1)), to: hariIniYmd };
}

// Pesan kalau rentang pilihan sendiri tidak valid, atau null kalau valid
export function cekRentang(from, to, hariIniYmd) {
  if (!from || !to) return 'Pilih tanggal awal dan tanggal akhir.';
  if (from > to) return 'Tanggal awal tidak boleh setelah tanggal akhir.';
  if (to > hariIniYmd) return 'Tanggal akhir tidak boleh setelah hari ini.';
  if (jumlahHari(from, to) > RENTANG_MAKS) return `Rentang paling lama ${RENTANG_MAKS} hari.`;
  return null;
}

// Tanggal makan dari server ("2026-12-08 00:00:00.000Z") -> "2026-12-08"
export const tanggalMakan = (log) => String(log?.eaten_at || '').slice(0, 10);

// Jumlah satu zat dari satu catatan: nilai per takaran saji x porsi
export function jumlahZat(log, zat) {
  const nilai = Number(log?.[ZAT[zat].field]) || 0;
  const porsi = Number(log?.portions) || 0;
  return nilai * porsi;
}

// [{ tanggal, nilai }] untuk setiap hari dari from sampai to, termasuk hari tanpa jajanan (nilai 0)
export function totalPerHari(logs, from, to, zat) {
  const peta = new Map();
  for (const log of logs || []) {
    const t = tanggalMakan(log);
    if (t < from || t > to) continue;
    peta.set(t, (peta.get(t) || 0) + jumlahZat(log, zat));
  }
  const hasil = [];
  const n = jumlahHari(from, to);
  for (let i = 0; i < n; i++) {
    const t = tambahHari(from, i);
    hasil.push({ tanggal: t, nilai: bulatkan(peta.get(t) || 0) });
  }
  return hasil;
}

// Lebih dari 31 hari: dijumlah per 7 hari supaya batang tetap terbaca
export function kelompokkanBatang(perHari) {
  if (perHari.length <= 31) return { satuanWaktu: 'hari', batang: perHari };
  const batang = [];
  for (let i = 0; i < perHari.length; i += 7) {
    const potong = perHari.slice(i, i + 7);
    batang.push({ tanggal: potong[0].tanggal, sampai: potong[potong.length - 1].tanggal, nilai: bulatkan(potong.reduce((a, b) => a + b.nilai, 0)) });
  }
  return { satuanWaktu: 'minggu', batang };
}

export const bulatkan = (x) => Math.round(x * 10) / 10;

// Persen terhadap batas anjuran hanya ditampilkan kalau batasnya ada
export function persenTampil(ringkasanZat) {
  const nilai = ringkasanZat?.batas_harian?.nilai;
  const persen = ringkasanZat?.persen_batas;
  if (nilai === null || nilai === undefined || persen === null || persen === undefined) return null;
  return persen;
}

// Sumber batas anjuran yang berbeda-beda dari ketiga zat (tanpa duplikat)
export function daftarSumber(ringkasan) {
  const hasil = new Map();
  for (const k of Object.keys(ZAT)) {
    const sb = ringkasan?.zat?.[k]?.batas_harian?.sumber;
    if (sb?.kode && !hasil.has(sb.kode)) hasil.set(sb.kode, sb);
    else if (sb?.kode && !hasil.get(sb.kode).judul && sb.judul) hasil.set(sb.kode, sb);
  }
  return [...hasil.values()];
}
