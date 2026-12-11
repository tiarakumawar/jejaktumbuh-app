// Pose maskot Jeje sesuai status gizi terakhir anak (dipilih lewat utils/poseMaskot.js).
// Disusun dari bagian maskot yang sama dengan assets/maskot (badan, kepala, wajah di viewBox 100x100),
// jadi gayanya sama dan mata tetap di (41,40) dan (59,40) supaya animasi kedip di gerak.js tetap pas.
// Tidak ada pose menangis atau murung, dan tidak ada yang menyindir bentuk badan.
import { MASKOT } from './aset';

const KUNING = '#FFC75A';
const TUTUL = '#E8974A';
const KUKU = '#8A5A2B';

const BADAN = `<path d="M40 60L36 100H64L60 60H40Z" fill="${KUNING}"/>`
  + `<circle cx="46" cy="78" r="4" fill="${TUTUL}"/><circle cx="56" cy="90" r="5" fill="${TUTUL}"/><circle cx="44" cy="95" r="3" fill="${TUTUL}"/>`;

const KEPALA = '<path d="M41 26L38 12M59 26L62 12" stroke-width="4" stroke-linecap="round" stroke="#C9772E"/>'
  + '<circle cx="38" cy="11" r="4.5" fill="#C9772E"/><circle cx="62" cy="11" r="4.5" fill="#C9772E"/>'
  + `<path d="M29 36C18 35 13 28 15 25C20 24 27 28 31 32L29 36Z" fill="${KUNING}"/>`
  + `<path d="M71 36C82 35 87 28 85 25C80 24 73 28 69 32L71 36Z" fill="${KUNING}"/>`
  + `<ellipse cx="50" cy="42" rx="23" ry="21" fill="${KUNING}"/>`
  + `<circle cx="63" cy="31" r="4" fill="${TUTUL}"/><circle cx="35" cy="30" r="2.5" fill="${TUTUL}"/>`
  + '<ellipse cx="50" cy="54" rx="15" ry="10" fill="#FFE6B8"/>'
  + '<circle cx="45" cy="51" r="1.5" fill="#B5652A"/><circle cx="55" cy="51" r="1.5" fill="#B5652A"/>'
  + '<circle opacity="0.7" cx="33" cy="49" r="3.5" fill="#FF9AA8"/><circle opacity="0.7" cx="67" cy="49" r="3.5" fill="#FF9AA8"/>';

// Mata terbuka berkilau (sama dengan pose halo)
const MATA = '<circle cx="41" cy="40" r="3.5" fill="#2B2A35"/><circle cx="59" cy="40" r="3.5" fill="#2B2A35"/>'
  + '<circle cx="42.2" cy="38.8" r="1.2" fill="white"/><circle cx="60.2" cy="38.8" r="1.2" fill="white"/>';
const SENYUM_LEBAR = '<path d="M44 56C48 62 52 62 56 56H44Z" fill="#B5652A"/>';
const SENYUM_HANGAT = '<path d="M45 57C48.3333 59.6667 51.6667 59.6667 55 57" stroke-width="2.2" stroke-linecap="round" stroke="#B5652A"/>';

const lengan = (d) => `<path d="${d}" stroke-width="7" stroke-linecap="round" stroke="${KUNING}"/>`;
const kuku = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="${KUKU}"/>`;
const bintang = (x, y, warna) => `<path d="M${x} ${y - 6}L${x + 2} ${y - 2}L${x + 6} ${y}L${x + 2} ${y + 2}L${x} ${y + 6}L${x - 2} ${y + 2}L${x - 6} ${y}L${x - 2} ${y - 2}Z" fill="${warna}"/>`;
const svg = (isi) => `<svg width="100" height="100" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><g>${isi}</g></svg>`;

// Ceria: kedua tangan terangkat (gizi baik atau normal)
const CERIA = svg(
  BADAN
  + lengan('M41 70C31 66 24 57 20 45') + kuku(19, 42)
  + lengan('M59 70C69 66 76 57 80 45') + kuku(81, 42)
  + KEPALA + MATA + SENYUM_LEBAR
  + bintang(10, 20, '#FFB938') + bintang(90, 18, '#FF9AA8'),
);

// Khawatir: alis turun, mulut datar, tetes keringat kecil, kedua tangan di pipi.
// Dipakai untuk gizi kurang, pendek, gizi buruk, dan gizi lebih. Tidak menangis, tidak murung berlebihan.
const ALIS_KHAWATIR = '<path d="M35.5 33.5L44.5 31M64.5 33.5L55.5 31" stroke="#8A5A2B" stroke-width="2.2" stroke-linecap="round"/>';
const MULUT_DATAR = '<path d="M45.5 58H54.5" stroke-width="2.2" stroke-linecap="round" stroke="#B5652A"/>';
const KERINGAT = '<path d="M76 22C76 22 72.5 27 72.5 29.3C72.5 31.3 74.1 32.8 76 32.8C77.9 32.8 79.5 31.3 79.5 29.3C79.5 27 76 22 76 22Z" fill="#8FD3FF"/>'
  + '<circle cx="74.9" cy="29.4" r="0.9" fill="white" opacity="0.8"/>';
const KHAWATIR = svg(
  BADAN
  + KEPALA
  // tangan naik dari badan ke pipi (digambar di atas kepala supaya kaki depan menempel di pipi)
  + lengan('M42 68C34 66 30 60 30 52') + kuku(30, 50)
  + lengan('M58 68C66 66 70 60 70 52') + kuku(70, 50)
  + MATA + ALIS_KHAWATIR + MULUT_DATAR + KERINGAT,
);

// Meteran: memegang pita ukur (belum ada pengukuran)
const METERAN = svg(
  BADAN
  + lengan('M41 73C35 73 31 73 27 73')
  + lengan('M59 73C65 73 69 73 74 73')
  // pita ukur di antara kedua tangan
  + '<rect x="24" y="69" width="54" height="8" rx="2" fill="#7EDBA4"/>'
  + '<path d="M30 69V73M36 69V75M42 69V73M48 69V75M54 69V73M60 69V75M66 69V73M72 69V75" stroke="#2FA56B" stroke-width="1.4" stroke-linecap="round"/>'
  // kotak meteran di tangan kiri
  + '<rect x="9" y="63" width="18" height="18" rx="5" fill="#FF8A65"/><circle cx="18" cy="72" r="4" fill="white" opacity="0.8"/>'
  + kuku(27, 73) + kuku(76, 73)
  + KEPALA + MATA + SENYUM_LEBAR,
);

// Ceria tanpa bintang untuk kartu anak: jerapah diperbesar, jadi bintang kanan akan masuk ke kolom nama
const CERIA_POLOS = svg(
  BADAN
  + lengan('M41 70C31 66 24 57 20 45') + kuku(19, 42)
  + lengan('M59 70C69 66 76 57 80 45') + kuku(81, 42)
  + KEPALA + MATA + SENYUM_LEBAR,
);

// ---------- Pose peran untuk dashboard (kontrak 1.5.0) ----------
// Properti digambar dengan warna aplikasi; mata dan kepala tetap di tempat yang sama supaya kedip tetap pas.

// Dokter: stetoskop melingkar di leher (ujung telinga tersembunyi di balik kepala), satu tangan melambai,
// tangan lain memegang kepala stetoskop
const STETOSKOP = svg(
  BADAN
  + '<path d="M41 60C41 70 45 75 50 77C55 75 59 70 59 60" stroke="#3B82E0" stroke-width="2.6" stroke-linecap="round"/>'
  + '<path d="M50 77C50 83 53 87 57 88" stroke="#3B82E0" stroke-width="2.6" stroke-linecap="round"/>'
  + lengan('M41 70C31 66 24 57 20 45') + kuku(19, 42)
  + lengan('M59 70C66 73 68 79 66 84')
  + '<circle cx="60" cy="88" r="5.5" fill="#D6E9FF" stroke="#3B82E0" stroke-width="2.4"/>'
  + kuku(66, 85)
  + KEPALA + MATA + SENYUM_LEBAR
  + bintang(88, 20, '#7EDBA4'),
);

// Petugas: memegang papan jadwal berisi centang di depan badan
const PAPAN = svg(
  BADAN
  + '<rect x="32" y="66" width="36" height="32" rx="4" fill="#C9772E"/>'
  + '<rect x="35.5" y="70" width="29" height="25" rx="2" fill="#FFFFFF"/>'
  + '<rect x="43" y="63" width="14" height="6" rx="2" fill="#7A7486"/>'
  + '<path d="M38.5 76L40.5 78L44 74.5M38.5 84L40.5 86L44 82.5" stroke="#2FA56B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  + '<path d="M47 76.5H60M47 84.5H60M39 91.5H55" stroke="#B9B2C6" stroke-width="2" stroke-linecap="round"/>'
  + lengan('M40 68C36 71 33 75 32 79') + kuku(32, 80)
  + lengan('M60 68C64 71 67 75 68 79') + kuku(68, 80)
  + KEPALA + MATA + SENYUM_LEBAR,
);

// Admin: mengangkat kaca pembesar (memeriksa akun)
const KACA = svg(
  BADAN
  + lengan('M41 72C36 76 34 82 35 88') + kuku(35, 89)
  + lengan('M59 70C68 66 73 60 75 54') + kuku(75, 52)
  + KEPALA + MATA + SENYUM_LEBAR
  + '<path d="M76.5 50L81 43.5" stroke="#8A5A2B" stroke-width="4" stroke-linecap="round"/>'
  + '<circle cx="85.5" cy="35" r="9" fill="#D6E9FF" fill-opacity="0.85" stroke="#3B82E0" stroke-width="3"/>'
  + '<path d="M81.5 32.5C82.3 30.6 84 29.4 86 29.2" stroke="white" stroke-width="1.8" stroke-linecap="round"/>',
);

export const POSE_STATUS = { ceria: CERIA, ceria_polos: CERIA_POLOS, khawatir: KHAWATIR, meteran: METERAN };
export const POSE_PERAN = { stetoskop: STETOSKOP, papan: PAPAN, kaca: KACA };

// Semua pose (lama + pose status) untuk Maskot dan MaskotHidup
export const SEMUA_POSE = { ...MASKOT, ...POSE_STATUS, ...POSE_PERAN };
