// Semua pesan error yang dilihat pengguna dibuat di sini.
// Aturan: tidak ada angka kode HTTP, nama error teknis, atau isi HTML di layar. Kode asli hanya
// dicatat di console untuk debugging (lihat catat()).
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const PESAN = {
  serverMati: 'Server JejakTumbuh sedang tidak bisa dihubungi. Coba lagi beberapa saat lagi.',
  offline: 'Tidak ada koneksi internet. Periksa sambungan HP-mu, lalu coba lagi.',
  timeout: 'Server terlalu lama merespons. Coba lagi beberapa saat lagi.',
  sesiHabis: 'Sesi login kamu sudah habis. Silakan masuk lagi.',
  dilarang: 'Kamu tidak punya akses untuk melakukan ini.',
  tidakDitemukan: 'Data tidak ditemukan atau kamu tidak punya akses.',
  bentrok: 'Data ini baru saja diubah orang lain. Muat ulang lalu coba lagi.',
  slotPenuh: 'Jam ini baru saja dipesan orang lain. Pilih jam lain.',
  terlaluBanyak: 'Terlalu banyak permintaan. Tunggu sebentar, lalu coba lagi.',
  isianSalah: 'Ada isian yang belum benar. Periksa lagi formnya.',
  lain: 'Terjadi kesalahan. Coba lagi beberapa saat lagi.',
  loginGagal: 'Email atau password salah.',
  // Kontrak backend 1.4.0: konsultasi dan dokter ke rumah wajib memilih dokter, tapi pilihan dokter
  // belum ada di aplikasi (dikerjakan bersama penyesuaian kontrak baru).
  perluPilihDokter: 'Sekarang kamu perlu memilih dokter dulu. Pilihan dokter sedang disiapkan di aplikasi, coba lagi nanti.',
};

// Pesan server yang menandakan dokter wajib dipilih (kontrak 1.4.0)
const PERLU_DOKTER = /^Pilih dokter\b/i;

// Buang nama kolom teknis dalam kurung, misalnya "Pilih layanan (service) untuk ..." -> "Pilih layanan untuk ..."
export function rapikanPesanServer(teks) {
  return String(teks || '').replace(/\s*\((?:[a-z]+_)*[a-z]+\)/g, '').replace(/\s{2,}/g, ' ').trim();
}

// Layanan mitra: nama yang ditampilkan ke pengguna
export const MITRA_INFO = {
  cekjajan: { nama: 'Cek Jajanan', kelompok: 'MandaBita' },
  aiko: { nama: 'Kuis Gizi', kelompok: 'Aiko' },
};

export const pesanMitraMati = (sumber) => {
  const m = MITRA_INFO[sumber];
  return `Layanan ${m.nama} (dari kelompok ${m.kelompok}) sedang tidak bisa dihubungi. Fitur lain tetap bisa dipakai.`;
};
export const pesanMitraLambat = (sumber) => {
  const m = MITRA_INFO[sumber];
  return `Layanan ${m.nama} (dari kelompok ${m.kelompok}) terlalu lama merespons. Coba lagi beberapa saat lagi.`;
};
export const pesanMitraDitolak = (sumber) =>
  `${MITRA_INFO[sumber].nama} sedang tidak bisa dipakai karena akses ke layanan mitra ditolak.`;

// Error yang pesannya aman ditampilkan. status dan kode hanya untuk console dan logika aplikasi.
export class ErrorRamah extends Error {
  constructor(pesan, { status = 0, kode = '', fields = null } = {}) {
    super(pesan);
    this.name = 'ErrorRamah';
    this.ramah = true;
    this.status = status;
    this.kode = kode;
    this.fields = fields; // { namaField: 'pesan' } untuk ditampilkan di dekat kolom
  }
}

// Kode server tidak bisa dihubungi (termasuk 520-530 dari Cloudflare; 530 dipakai untuk error 1033)
export function serverTidakTerhubung(status) {
  return status === 502 || status === 503 || status === 504 || (status >= 520 && status <= 530);
}

const KATA_INDONESIA = /\b(tidak|harus|hanya|wajib|bisa|sudah|belum|boleh|anak|akun|data|isi|dan|atau|yang|untuk|dari|ini|itu|dengan|lebih|antara|dipilih|ditemukan|diubah|dicek|minimal|maksimal|sedang|masih|menunggu)\b/i;
const KATA_INGGRIS = /\b(the|failed|only|requires?|must|value|cannot|invalid|not|is|are|should|missing|error|exception|request|record|found|superusers?)\b/i;
const TANDA_TEKNIS = /(<[a-z!/]|https?:\/\/|\b(kode|code|status|http|error)\s*:?\s*\d{3}\b|\bstack\b|undefined|null\b|\{|\})/i;

// Pesan dari server boleh ditampilkan kalau berbahasa Indonesia, pendek, dan tanpa kode atau HTML
export function pesanServerLayak(teks) {
  if (typeof teks !== 'string') return false;
  const t = teks.trim();
  if (t.length < 5 || t.length > 300) return false;
  if (TANDA_TEKNIS.test(t)) return false;
  if (KATA_INGGRIS.test(t)) return false;
  return KATA_INDONESIA.test(t);
}

// Nama kolom PocketBase dalam bahasa sehari-hari
const NAMA_FIELD = {
  email: 'Email',
  password: 'Password',
  passwordConfirm: 'Konfirmasi password',
  oldPassword: 'Password lama',
  name: 'Nama',
  phone: 'Nomor telepon',
  address: 'Alamat',
  birth_date: 'Tanggal lahir',
  sex: 'Jenis kelamin',
  facility_id: 'Fasilitas',
  weight_kg: 'Berat badan',
  height_cm: 'Tinggi badan',
  measured_at: 'Tanggal pengukuran',
  scheduled_at: 'Waktu',
  notes: 'Catatan',
  area: 'Alamat kasar',
  complaint: 'Keluhan',
  topic: 'Topik',
  question: 'Pertanyaan',
  body: 'Pesan',
  schedule: 'Jadwal',
  fee: 'Biaya',
  portions: 'Jumlah porsi',
  eaten_at: 'Tanggal makan',
  serving_size: 'Takaran saji',
  posisi_ukur: 'Posisi ukur',
  appointment: 'Jadwal',
};

// Ubah satu error field PocketBase ({ code, message }) menjadi kalimat Indonesia
function pesanSatuField(field, info) {
  const nama = NAMA_FIELD[field] || 'Isian ini';
  const kode = info?.code || '';
  if (field === 'email' && kode === 'validation_not_unique') return 'Email sudah terdaftar. Pakai email lain atau masuk.';
  if (kode === 'validation_invalid_old_password') return 'Password lama salah.';
  if (kode === 'validation_values_mismatch') return 'Konfirmasi password tidak sama.';
  if (kode === 'validation_required') return `${nama} wajib diisi.`;
  if (kode === 'validation_min_text_constraint') {
    const n = /(\d+)/.exec(info?.message || '');
    return n ? `${nama} minimal ${n[1]} karakter.` : `${nama} terlalu pendek.`;
  }
  if (kode === 'validation_max_text_constraint' || kode === 'validation_length_out_of_range') return `${nama} terlalu panjang.`;
  if (kode === 'validation_invalid_email') return 'Format email belum benar.';
  if (kode === 'validation_invalid_format') return `Format ${nama.toLowerCase()} belum benar.`;
  if (kode === 'validation_not_unique') return `${nama} sudah dipakai.`;
  if (pesanServerLayak(info?.message)) return info.message;
  return `${nama} belum benar.`;
}

export function pesanFields(data) {
  const rincian = data?.data;
  if (!rincian || typeof rincian !== 'object' || Array.isArray(rincian)) return null;
  const hasil = {};
  for (const [field, info] of Object.entries(rincian)) hasil[field] = pesanSatuField(field, info);
  return Object.keys(hasil).length ? hasil : null;
}

// Pesan untuk respons API JejakTumbuh yang tidak berhasil.
// data: isi respons yang sudah di-parse, atau null kalau bukan JSON (misalnya halaman HTML Cloudflare).
export function errorJejakTumbuh(status, data) {
  const opsi = { status, kode: data?.message ? String(data.message).slice(0, 80) : '' };
  // Bukan JSON: hampir pasti halaman error dari Cloudflare atau proxy
  if (data === null || typeof data !== 'object') return new ErrorRamah(PESAN.serverMati, opsi);
  if (serverTidakTerhubung(status)) return new ErrorRamah(PESAN.serverMati, opsi);
  if (status === 400 || status === 422) {
    if (data.message === 'Failed to authenticate.') return new ErrorRamah(PESAN.loginGagal, opsi);
    const fields = pesanFields(data);
    if (fields) return new ErrorRamah(Object.values(fields)[0], { ...opsi, fields });
    if (PERLU_DOKTER.test(String(data.message || ''))) {
      return new ErrorRamah(PESAN.perluPilihDokter, { ...opsi, kode: 'perlu_dokter' });
    }
    if (pesanServerLayak(data.message)) return new ErrorRamah(rapikanPesanServer(data.message), opsi);
    return new ErrorRamah(PESAN.isianSalah, opsi);
  }
  if (status === 401) return new ErrorRamah(PESAN.sesiHabis, opsi);
  if (status === 403) return new ErrorRamah(pesanServerLayak(data.message) ? rapikanPesanServer(data.message) : PESAN.dilarang, opsi);
  if (status === 404) return new ErrorRamah(PESAN.tidakDitemukan, opsi);
  if (status === 409) return new ErrorRamah(PESAN.bentrok, opsi);
  if (status === 429) return new ErrorRamah(PESAN.terlaluBanyak, opsi);
  if (status >= 500) return new ErrorRamah(PESAN.serverMati, opsi);
  return new ErrorRamah(PESAN.lain, opsi);
}

// Isi "detail" dari error 422 (FastAPI) atau { error: { message } } dari CekJajan
function pesanValidasiMitra(data) {
  const m = data?.error?.message;
  if (pesanServerLayak(m)) return m.trim();
  const d = data?.detail;
  if (pesanServerLayak(d)) return d.trim();
  return null;
}

// Pesan untuk respons API mitra (sumber: 'cekjajan' atau 'aiko') yang tidak berhasil
export function errorMitra(sumber, status, data) {
  const opsi = { status, kode: sumber };
  if (data === null || typeof data !== 'object') return new ErrorRamah(pesanMitraMati(sumber), opsi);
  if (serverTidakTerhubung(status) || status >= 500) return new ErrorRamah(pesanMitraMati(sumber), opsi);
  if (status === 401 || status === 403) return new ErrorRamah(pesanMitraDitolak(sumber), opsi);
  if (status === 429) return new ErrorRamah(PESAN.terlaluBanyak, opsi);
  if (status === 400 || status === 422) {
    const v = pesanValidasiMitra(data);
    if (sumber === 'cekjajan') return new ErrorRamah(v ? `Data label gizi belum benar. ${v}` : 'Data label gizi belum benar. Periksa lagi angkanya.', opsi);
    return new ErrorRamah(v || PESAN.isianSalah, opsi);
  }
  if (status === 404) {
    if (sumber === 'aiko') return new ErrorRamah('Soal kuis tidak ditemukan. Coba pilih topik atau kelas lain.', opsi);
    return new ErrorRamah(pesanMitraMati(sumber), opsi);
  }
  return new ErrorRamah(pesanMitraMati(sumber), opsi);
}

// Error dari fetch sebelum ada respons: timeout (AbortError) atau tidak tersambung
export function errorJaringan(e, sumber = 'jejaktumbuh') {
  if (e?.ramah) return e;
  const mitra = sumber !== 'jejaktumbuh';
  if (e?.name === 'AbortError') {
    return new ErrorRamah(mitra ? pesanMitraLambat(sumber) : PESAN.timeout, { kode: 'timeout' });
  }
  // React Native: TypeError "Network request failed"; Node/web: TypeError "fetch failed" / "Failed to fetch"
  if (e?.name === 'TypeError' || /network|fetch/i.test(String(e?.message || ''))) {
    return new ErrorRamah(PESAN.offline, { kode: 'offline' });
  }
  return new ErrorRamah(PESAN.lain, { kode: String(e?.name || 'tidak dikenal') });
}

// Dipakai semua layar: pesan yang aman ditampilkan dari error apa pun
export function pesanUntukPengguna(e) {
  if (e?.ramah && e.message) return e.message;
  catat('error tak dikenal', e);
  return PESAN.lain;
}

// Catat detail teknis di console (tidak tampil di layar)
export function catat(konteks, e) {
  if (typeof console !== 'undefined' && !globalThis.__SENYAP_LOG__) {
    console.log(`[JejakTumbuh] ${konteks}:`, e?.status || '', e?.kode || '', e?.name || '', e?.message || '');
  }
}
