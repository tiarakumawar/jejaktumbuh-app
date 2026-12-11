// Daftar akun per peran dan status verifikasi (kontrak 1.4.2, POST /auth/records).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const PERAN_DAFTAR = [
  { kode: 'orang_tua', judul: 'Orang tua', teks: 'Pantau tumbuh kembang anak', icon: 'baby' },
  { kode: 'dokter', judul: 'Dokter', teks: 'Jawab konsultasi dan layani kunjungan rumah', icon: 'heart' },
  { kode: 'petugas', judul: 'Petugas faskes', teks: 'Kelola jadwal dan data anak di faskes', icon: 'puskesmas' },
];

// Orang tua langsung aktif. Dokter dan petugas menunggu verifikasi admin.
// Data lama tanpa status_akun dianggap aktif (akun dibuat sebelum kontrak 1.4.2).
export function statusAkun(user) {
  if (!user || user.role === 'orang_tua' || !user.role) return 'aktif';
  if (user.status_akun === 'menunggu_verifikasi') return 'menunggu';
  if (user.status_akun === 'ditolak') return 'ditolak';
  return 'aktif';
}

// "150.000" atau "Rp150000" menjadi 150000; kosong menjadi 0
export function angkaRupiah(teks) {
  const angka = String(teks ?? '').replace(/\D/g, '');
  return angka ? Number(angka) : 0;
}

// ---------- Spesialisasi dokter (kontrak 1.5.0: wajib, teks bebas, minimal 3 huruf) ----------
// Dipilih lewat chip; "Lainnya" membuka isian teks.
export const PILIHAN_SPESIALISASI = ['Dokter umum', 'Spesialis anak', 'Spesialis gizi klinik', 'Dokter gigi anak', 'Lainnya'];
export const LAINNYA = 'Lainnya';

// Hanya huruf yang dihitung (angka, spasi, dan tanda baca tidak), sama dengan aturan server
export const hitungHuruf = (teks) => (String(teks || '').match(/\p{L}/gu) || []).length;

// Teks spesialisasi yang dikirim. isian: { spesialisasiPilihan, spesialisasiLain } (atau spesialisasi teks lama)
export function spesialisasiDari(isian = {}) {
  if (isian.spesialisasiPilihan === LAINNYA) return String(isian.spesialisasiLain || '').trim();
  return String(isian.spesialisasiPilihan || isian.spesialisasi || '').trim();
}

// Pesan galat spesialisasi atau ''
export function validasiSpesialisasi(isian = {}) {
  if (isian.spesialisasiPilihan === LAINNYA) {
    return hitungHuruf(isian.spesialisasiLain) >= 3 ? '' : 'Tulis spesialisasimu, minimal 3 huruf.';
  }
  if (!spesialisasiDari(isian)) return 'Pilih spesialisasi.';
  return hitungHuruf(spesialisasiDari(isian)) >= 3 ? '' : 'Spesialisasi minimal 3 huruf.';
}

// Isian khusus peran. isian: { fasilitas, spesialisasiPilihan, spesialisasiLain, tempatPraktik, terimaKonsultasi, biayaKonsultasi,
// terimaHomeService, areaLayanan, biayaHomeService }. Hasil: { namaKolom: pesan }.
export function validasiPeran(peran, isian = {}) {
  const e = {};
  if (peran === 'petugas' && !isian.fasilitas?.id) e.fasilitas = 'Pilih faskes tempat kamu bertugas.';
  if (peran === 'dokter') {
    const galat = validasiSpesialisasi(isian);
    if (galat) e.spesialisasi = galat;
    if (!isian.terimaKonsultasi && !isian.terimaHomeService) e.layanan = 'Pilih minimal satu layanan.';
    if (isian.terimaHomeService) {
      if (String(isian.areaLayanan || '').trim().length < 3) e.areaLayanan = 'Isi kecamatan atau kota tempat kamu bisa berkunjung.';
      if (angkaRupiah(isian.biayaHomeService) <= 0) e.biayaHomeService = 'Isi biaya kunjungan rumah.';
    }
  }
  return e;
}

// Body POST /auth/records. Hanya field peran yang dipilih yang dikirim.
export function bodyDaftar(peran, { name, email, password }, isian = {}) {
  const body = { name, email, password, passwordConfirm: password, role: peran };
  if (peran === 'petugas') body.facility_id = isian.fasilitas?.id;
  if (peran === 'dokter') {
    Object.assign(body, {
      spesialisasi: spesialisasiDari(isian),
      tempat_praktik: String(isian.tempatPraktik || '').trim(),
      terima_konsultasi: Boolean(isian.terimaKonsultasi),
      terima_home_service: Boolean(isian.terimaHomeService),
      biaya_konsultasi: isian.terimaKonsultasi ? angkaRupiah(isian.biayaKonsultasi) : 0,
    });
    if (isian.terimaHomeService) {
      body.area_layanan = String(isian.areaLayanan || '').trim();
      body.biaya_home_service = angkaRupiah(isian.biayaHomeService);
    }
  }
  return body;
}

// Teks layar status untuk dokter dan petugas yang belum aktif
export function teksStatusAkun(user) {
  const st = statusAkun(user);
  if (st === 'menunggu') {
    return {
      judul: 'Akun sedang diverifikasi',
      teks: 'Admin JejakTumbuh sedang memeriksa data akunmu. Fitur untuk peranmu terbuka setelah akun disetujui.',
      pose: 'berpikir',
    };
  }
  if (st === 'ditolak') {
    return {
      judul: 'Akun ditolak',
      teks: user?.alasan_penolakan ? `Alasan: ${user.alasan_penolakan}` : 'Admin tidak mencantumkan alasan.',
      pose: 'khawatir',
    };
  }
  return null;
}
