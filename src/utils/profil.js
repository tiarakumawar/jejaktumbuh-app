// Kartu profil Akun: warna inisial anak. Tidak meng-import modul React Native supaya bisa dites dengan node --test.

// Rasio kontras WCAG 2.1 antara dua warna hex
function luminans(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function kontras(a, b) {
  const [x, y] = [luminans(a), luminans(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

// Warna inisial di lingkaran anak berlatar warna penuh: putih atau gelap, mana yang kontrasnya lebih tinggi.
// Inisial ditulis 20 px tebal (teks besar menurut WCAG, syarat kontras 3:1).
export const GELAP = '#2B2A35';
export const warnaInisial = (bg) => (kontras(bg, '#FFFFFF') >= kontras(bg, GELAP) ? '#FFFFFF' : GELAP);
