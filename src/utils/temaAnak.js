// Warna tema kartu per anak. Pilihan disimpan di HP (AsyncStorage) per akun, tidak dikirim ke backend.
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

// 6 warna pastel. Teks di kartu memakai warna gelap supaya kontrasnya cukup (dites minimal 4,5:1).
// bulatan: lingkaran hiasan; kotak: latar kotak berat/tinggi; cincin: warna cincin hitung mundur.
export const TEMA = [
  { kode: 'mint', nama: 'Hijau mint', bg: '#BDEBD2', bulatan: '#FFFFFF', kotak: 'rgba(255,255,255,0.6)', cincin: '#2FA56B' },
  { kode: 'langit', nama: 'Biru langit', bg: '#C8E1FF', bulatan: '#FFFFFF', kotak: 'rgba(255,255,255,0.6)', cincin: '#3B82E0' },
  { kode: 'jeruk', nama: 'Jeruk', bg: '#FFD9BD', bulatan: '#FFFFFF', kotak: 'rgba(255,255,255,0.6)', cincin: '#C9650F' },
  { kode: 'stroberi', nama: 'Stroberi', bg: '#FFD3DD', bulatan: '#FFFFFF', kotak: 'rgba(255,255,255,0.6)', cincin: '#D9506A' },
  { kode: 'lavender', nama: 'Lavender', bg: '#E4D9FF', bulatan: '#FFFFFF', kotak: 'rgba(255,255,255,0.6)', cincin: '#7559D9' },
  { kode: 'pisang', nama: 'Pisang', bg: '#FFEAA6', bulatan: '#FFFFFF', kotak: 'rgba(255,255,255,0.6)', cincin: '#C26A00' },
];
export const TEKS_TEMA = '#2B2A35';       // judul dan angka di kartu
export const TEKS_TEMA_LEMBUT = '#4A4656'; // keterangan kecil di kartu

export const kunciTema = (userId) => `jejaktumbuh_tema_${userId}`;
export const temaDariKode = (kode) => TEMA.find((t) => t.kode === kode) || TEMA[0];

// Urutan anak yang stabil: dari yang paling dulu ditambahkan. Daftar dari API diurutkan terbaru dulu,
// jadi anak baru tidak menggeser warna otomatis kakaknya.
function urutTetap(anak) {
  return [...anak].sort((a, b) => String(a.created || '').localeCompare(String(b.created || ''))
    || String(a.id).localeCompare(String(b.id)));
}

// Peta id anak -> kode tema. Anak yang sudah memilih memakai pilihannya. Anak yang belum memilih
// mendapat warna pertama yang belum dipakai saudaranya (menurut urutan anak); kalau semua sudah
// terpakai (lebih dari 6 anak), warna diulang dari awal sesuai urutan.
export function tentukanTema(anak, pilihan = {}) {
  const hasil = {};
  if (!Array.isArray(anak)) return hasil;
  const urut = urutTetap(anak);
  const dipakai = new Set();
  for (const a of urut) {
    const k = pilihan[a.id];
    if (k && TEMA.some((t) => t.kode === k)) { hasil[a.id] = k; dipakai.add(k); }
  }
  urut.forEach((a, i) => {
    if (hasil[a.id]) return;
    const bebas = TEMA.find((t) => !dipakai.has(t.kode));
    const kode = bebas ? bebas.kode : TEMA[i % TEMA.length].kode;
    hasil[a.id] = kode;
    dipakai.add(kode);
  });
  return hasil;
}

// Kontras warna menurut WCAG 2.1 (warna hex #RRGGBB)
function luminans(hex) {
  const n = parseInt(hex.slice(1), 16);
  const kanal = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * kanal[0] + 0.7152 * kanal[1] + 0.0722 * kanal[2];
}
export function rasioKontras(a, b) {
  const [t, g] = [luminans(a), luminans(b)].sort((x, y) => y - x);
  return (t + 0.05) / (g + 0.05);
}
