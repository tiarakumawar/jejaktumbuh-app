// Pose maskot Jeje sesuai status gizi terakhir anak (dipilih lewat utils/poseMaskot.js).
// Disusun dari bagian maskot yang sama dengan assets/maskot (badan, kepala, wajah di viewBox 100x100),
// jadi gayanya sama dan mata tetap di (41,40) dan (59,40) supaya animasi kedip di gerak.js tetap pas.
// Semua pose berwajah ramah; tidak ada pose sedih atau yang menyindir bentuk badan.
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

// Semangat: memegang apel dan mangkuk makanan, wajah hangat (gizi kurang atau pendek)
const SEMANGAT = svg(
  BADAN
  // mangkuk di tangan kiri
  + lengan('M41 74C33 75 27 74 22 70')
  + '<circle cx="14" cy="62" r="3" fill="#4CC38A"/><circle cx="20" cy="60" r="3.2" fill="#FFB938"/><circle cx="26" cy="62" r="3" fill="#FF8A65"/>'
  + '<path d="M7 64H33C33 71 27 76 20 76C13 76 7 71 7 64Z" fill="#7CC4FF"/>'
  + '<path d="M10 67H30" stroke="white" stroke-width="1.6" stroke-linecap="round" opacity="0.7"/>'
  + kuku(21, 74)
  // apel di tangan kanan
  + lengan('M59 74C68 74 74 70 77 64')
  + '<circle cx="80" cy="57" r="8.5" fill="#FF6B6B"/><circle cx="77" cy="54" r="2" fill="white" opacity="0.6"/>'
  + '<path d="M80 49V46" stroke="#8A5A2B" stroke-width="2" stroke-linecap="round"/>'
  + '<path d="M81 47C84 44 87 45 88 46C86 49 83 49 81 47Z" fill="#4CC38A"/>'
  + kuku(77, 65)
  + KEPALA + MATA + SENYUM_HANGAT
  // hati kecil menyemangati
  + '<path d="M88 26C88 23.5 91 22.5 92.5 24.5C94 22.5 97 23.5 97 26C97 29 92.5 32 92.5 32C92.5 32 88 29 88 26Z" fill="#FF9AA8"/>',
);

// Aktif: berlari sambil main bola (gizi lebih atau obesitas), tanpa menyinggung bentuk badan
const AKTIF = svg(
  // garis gerak
  '<path d="M4 64H16M2 74H14M6 84H18" stroke="#E6D6BE" stroke-width="2.5" stroke-linecap="round"/>'
  + BADAN
  + lengan('M41 70C34 74 29 78 25 84') + kuku(24, 86)
  + lengan('M59 70C67 65 72 60 76 52') + kuku(77, 49)
  // bola
  + '<circle cx="79" cy="88" r="9.5" fill="white" stroke="#2B2A35" stroke-width="1.6"/>'
  + '<path d="M79 83.5L83.3 86.6L81.6 91.6H76.4L74.7 86.6Z" fill="#2B2A35"/>'
  + KEPALA + MATA + SENYUM_LEBAR,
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

export const POSE_STATUS = { ceria: CERIA, semangat: SEMANGAT, aktif: AKTIF, meteran: METERAN };

// Semua pose (lama + pose status) untuk Maskot dan MaskotHidup
export const SEMUA_POSE = { ...MASKOT, ...POSE_STATUS };
