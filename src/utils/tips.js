// "Tips" di Beranda. Setiap tips diringkas dari artikel yang sudah ada di JejakTumbuh
// (recommendation-service, ID artikel tetap dari migrasi backend), dan sumbernya disalin dari
// field `source` artikel itu. Jangan menambah tips tanpa artikel dan sumber yang jelas.
// Tips dipilih sesuai kelompok umur anak yang sedang tampil; kalau kelompok itu belum punya tips,
// dipakai tips umum. File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

const SUMBER = {
  antropometri: { lengkap: 'Permenkes RI No. 2 Tahun 2020 tentang Standar Antropometri Anak', singkat: 'Permenkes 2/2020' },
  pgs: { lengkap: 'Permenkes RI No. 41 Tahun 2014 tentang Pedoman Gizi Seimbang', singkat: 'Permenkes 41/2014' },
  whoStunting: { lengkap: 'WHO, Stunting in a nutshell (2015)', singkat: 'WHO' },
  whoIycf: { lengkap: 'WHO, Infant and young child feeding (fact sheet)', singkat: 'WHO' },
  whoDiet: { lengkap: 'WHO, Healthy diet (fact sheet)', singkat: 'WHO' },
  whoGula: { lengkap: 'WHO, Guideline: sugars intake for adults and children (2015)', singkat: 'WHO' },
  aapdFluoride: { lengkap: 'American Academy of Pediatric Dentistry, Best Practices: Fluoride Therapy (revisi 2023)', singkat: 'AAPD' },
  aapdDentalHome: { lengkap: 'American Academy of Pediatric Dentistry, Policy on the Dental Home', singkat: 'AAPD' },
};

const ARTIKEL = {
  ukur: { artikelId: 'dytuh2u82au3in5', judulArtikel: 'Kenapa Anak Perlu Ditimbang dan Diukur Secara Rutin' },
  stunting: { artikelId: 'bujzt3uxymsqmkl', judulArtikel: 'Mengenal Stunting dan Cara Mencegahnya' },
  asi: { artikelId: 'mz8jw4loqs3kafi', judulArtikel: 'ASI Eksklusif dan Waktu Mulai MPASI' },
  protein: { artikelId: 'cugcfrysw6mskhd', judulArtikel: 'Protein Hewani untuk Anak: Kenapa Penting' },
  gigiSusu: { artikelId: 'c165sdkkybx7s6p', judulArtikel: 'Merawat Gigi Susu Sejak Gigi Pertama Tumbuh' },
  dokterGigi: { artikelId: 'pasyrx91j90y4vg', judulArtikel: 'Kapan Anak Pertama Kali ke Dokter Gigi' },
  sekolah: { artikelId: 'osa6oacsa8dt0ik', judulArtikel: 'Gizi Seimbang untuk Anak Usia Sekolah' },
  gula: { artikelId: 'i7vpwk95d2io1f0', judulArtikel: 'Jajanan dan Gula: Kenali dan Batasi' },
};

// Teks paling banyak 72 huruf supaya muat 2 baris di banner ringkas pada layar lebar 360.
// Kelompok umur: '0-2', '2-5', '5-12', '12-18' tahun, atau 'umum' (berlaku untuk semua umur)
const buat = (kelompok, teks, artikel, ...sumber) => ({
  kelompok, teks, ...ARTIKEL[artikel],
  sumber: sumber.map((k) => SUMBER[k].lengkap).join('; '),
  sumberSingkat: [...new Set(sumber.map((k) => SUMBER[k].singkat))].join(', '),
});

export const TIPS = [
  // umum
  buat(['umum'], 'Satu kali ukur belum cukup, pantau arah grafiknya dari waktu ke waktu.', 'ukur', 'antropometri'),
  buat(['umum'], 'Timbang dan ukur anak secara berkala di posyandu atau puskesmas.', 'ukur', 'antropometri'),
  buat(['umum'], 'Sikat gigi minimal 2 kali sehari, setelah sarapan dan sebelum tidur.', 'gigiSusu', 'pgs'),
  buat(['umum'], 'Sajikan ikan, telur, atau daging bersama tempe dan tahu agar beragam.', 'protein', 'pgs'),
  buat(['umum'], 'Batasi gula bebas di bawah 10% energi sehari, termasuk sirup dan jus.', 'gula', 'whoGula'),
  // 0 sampai 2 tahun
  buat(['0-2'], 'ASI saja sampai 6 bulan, lalu MPASI dan tetap menyusui hingga 2 tahun.', 'asi', 'whoIycf'),
  buat(['0-2'], 'Masa hamil sampai anak 2 tahun paling penting untuk mencegah stunting.', 'stunting', 'whoStunting'),
  buat(['0-2'], 'Ajak si kecil ke dokter gigi paling lambat saat berusia 12 bulan.', 'dokterGigi', 'aapdDentalHome'),
  buat(['0-2', '2-5'], 'Di bawah 3 tahun, pasta gigi berfluoride cukup seukuran butir beras.', 'gigiSusu', 'aapdFluoride'),
  // 2 sampai 5 tahun
  buat(['2-5'], 'Usia 3 sampai 6 tahun, pasta gigi cukup seukuran biji kacang polong.', 'gigiSusu', 'aapdFluoride'),
  buat(['2-5'], 'Dampingi anak saat menyikat gigi supaya manfaat fluoride maksimal.', 'gigiSusu', 'aapdFluoride'),
  // 5 sampai 12 tahun
  buat(['5-12'], 'Sarapan sebelum pukul 07.00 membantu konsentrasi anak saat belajar.', 'sekolah', 'pgs'),
  buat(['5-12', '12-18'], 'Bawakan bekal dan air putih supaya anak tidak bergantung pada jajanan.', 'sekolah', 'pgs'),
  buat(['5-12'], 'Anak 6 sampai 9 tahun butuh sayur dan buah minimal 350 gram sehari.', 'sekolah', 'whoDiet'),
  buat(['5-12', '12-18'], 'Batasi jajanan manis, asin, dan berlemak. Biasakan baca label kemasan.', 'gula', 'pgs'),
  // 12 sampai 18 tahun
  buat(['12-18'], 'Di atas 10 tahun, makan sayur dan buah minimal 400 gram sehari.', 'sekolah', 'whoDiet'),
];

// Umur dalam bulan penuh dari tanggal lahir server ("2018-08-15 00:00:00.000Z"), null kalau tidak valid
export function usiaBulan(tanggalLahir, sekarang = new Date()) {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(tanggalLahir || ''));
  if (!cocok) return null;
  const [, y, m, d] = cocok.map(Number);
  let bulan = (sekarang.getFullYear() - y) * 12 + (sekarang.getMonth() + 1 - m);
  if (sekarang.getDate() < d) bulan -= 1;
  return bulan < 0 ? null : bulan;
}

export function kelompokUsia(bulan) {
  if (bulan === null || bulan === undefined || bulan < 0) return 'umum';
  if (bulan < 24) return '0-2';
  if (bulan < 60) return '2-5';
  if (bulan < 144) return '5-12';
  if (bulan <= 228) return '12-18';
  return 'umum';
}

export const tipsKelompok = (kelompok) => TIPS.filter((t) => t.kelompok.includes(kelompok));

// Tips berganti tiap hari kalender lokal; hari dan anak yang sama selalu memberi tips yang sama.
// tanggalLahir boleh kosong (tamu atau belum ada anak): pakai tips umum.
export function tipsHariIni(tanggal = new Date(), tanggalLahir = null) {
  const kelompok = kelompokUsia(tanggalLahir ? usiaBulan(tanggalLahir, tanggal) : null);
  let daftar = tipsKelompok(kelompok);
  if (!daftar.length) daftar = tipsKelompok('umum');
  const hari = Math.floor(Date.UTC(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate()) / 86400000);
  return daftar[((hari % daftar.length) + daftar.length) % daftar.length];
}
