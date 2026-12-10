// Sapaan di atas Beranda sesuai jam lokal HP.
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

// pagi 04.00-10.59, siang 11.00-14.59, sore 15.00-17.59, malam 18.00-03.59
export function sapaanWaktu(tanggal = new Date()) {
  const jam = tanggal.getHours();
  let waktu = 'malam';
  if (jam >= 4 && jam < 11) waktu = 'pagi';
  else if (jam >= 11 && jam < 15) waktu = 'siang';
  else if (jam >= 15 && jam < 18) waktu = 'sore';
  return { waktu, salam: `Selamat ${waktu}`, ilustrasi: waktu === 'malam' ? 'bulan' : 'matahari' };
}

// "Selamat pagi, Tiara" (nama depan saja supaya pendek); tanpa nama: "Selamat pagi!"
export function teksSapaan(tanggal, nama) {
  const { salam } = sapaanWaktu(tanggal);
  const depan = String(nama || '').trim().split(/\s+/)[0];
  return depan ? `${salam}, ${depan}` : `${salam}!`;
}
