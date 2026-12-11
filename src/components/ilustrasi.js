// Ilustrasi buatan sendiri (react-native-svg) untuk menu Beranda dan Profil Anak, serta sapaan.
// Gaya mengikuti maskot jerapah Jeje: bentuk bulat tanpa garis tepi, warna hangat, pipi merah muda.
// Bukan salinan karakter atau ikon merek mana pun.
import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

// Warna maskot (sama dengan assets/maskot)
const J = {
  kuning: '#FFC75A', tutul: '#E8974A', tanduk: '#C9772E', moncong: '#FFE6B8',
  gelap: '#2B2A35', pipi: '#FF9AA8', putih: '#FFFFFF',
};

// Wajah kecil: dua mata berkilau, senyum, dan pipi. cx/cy = titik tengah di antara mata.
function Wajah({ cx, cy, jarak = 10, mata = 2, senyum = 4 }) {
  return (
    <G>
      <Circle cx={cx - jarak / 2} cy={cy} r={mata} fill={J.gelap} />
      <Circle cx={cx + jarak / 2} cy={cy} r={mata} fill={J.gelap} />
      <Circle cx={cx - jarak / 2 + 0.7} cy={cy - 0.7} r={mata * 0.35} fill={J.putih} />
      <Circle cx={cx + jarak / 2 + 0.7} cy={cy - 0.7} r={mata * 0.35} fill={J.putih} />
      <Path d={`M${cx - senyum / 2 - 1} ${cy + 4} Q${cx} ${cy + 4 + senyum * 0.8} ${cx + senyum / 2 + 1} ${cy + 4}`}
        stroke={J.gelap} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Circle cx={cx - jarak / 2 - 3} cy={cy + 3.5} r={2} fill={J.pipi} opacity={0.75} />
      <Circle cx={cx + jarak / 2 + 3} cy={cy + 3.5} r={2} fill={J.pipi} opacity={0.75} />
    </G>
  );
}

// Jerapah kecil memegang kaca pembesar di atas kantong jajan
function Jajan() {
  return (
    <G>
      {/* kantong jajan */}
      <Path d="M9 25 L35 25 L37 58 Q22 61 7 58 Z" fill="#FF8FA3" />
      <Path d="M9 25 l2.6 -3 l2.6 3 l2.6 -3 l2.6 3 l2.6 -3 l2.6 3 l2.6 -3 l2.6 3 l2.6 -3 l2.6 3 Z" fill="#FF8FA3" />
      <Rect x={8.5} y={30} width={27.5} height={4} fill="#FFFFFF" opacity={0.55} />
      <Circle cx={22} cy={44} r={7} fill="#FFF3D6" />
      <Circle cx={20} cy={42.5} r={1.4} fill={J.tutul} />
      <Circle cx={24.2} cy={45.5} r={1.4} fill={J.tutul} />
      <Circle cx={21} cy={47} r={1} fill={J.tutul} />
      {/* leher dan kepala jerapah */}
      <Path d="M43 38 L41 61 L53 61 L51 38 Z" fill={J.kuning} />
      <Circle cx={47} cy={50} r={2.4} fill={J.tutul} />
      <Line x1={43} y1={22} x2={41} y2={14} stroke={J.tanduk} strokeWidth={3} strokeLinecap="round" />
      <Line x1={51} y1={22} x2={53} y2={14} stroke={J.tanduk} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={41} cy={13} r={2.6} fill={J.tanduk} />
      <Circle cx={53} cy={13} r={2.6} fill={J.tanduk} />
      <Ellipse cx={47} cy={30} rx={11} ry={10} fill={J.kuning} />
      <Circle cx={53.5} cy={24} r={2} fill={J.tutul} />
      <Ellipse cx={47} cy={35.5} rx={7} ry={4.5} fill={J.moncong} />
      <Circle cx={43} cy={28} r={1.8} fill={J.gelap} />
      <Circle cx={51} cy={28} r={1.8} fill={J.gelap} />
      <Circle cx={43.6} cy={27.4} r={0.6} fill={J.putih} />
      <Circle cx={51.6} cy={27.4} r={0.6} fill={J.putih} />
      <Path d="M44.5 36.5 Q47 38.5 49.5 36.5" stroke={J.gelap} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <Circle cx={38.5} cy={32.5} r={2} fill={J.pipi} opacity={0.75} />
      <Circle cx={55.5} cy={32.5} r={2} fill={J.pipi} opacity={0.75} />
      {/* kaca pembesar dipegang jerapah */}
      <Line x1={33} y1={41} x2={40} y2={47} stroke={J.gelap} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={27} cy={35} r={8.5} fill="#FFFFFF" opacity={0.6} />
      <Circle cx={27} cy={35} r={8.5} stroke={J.gelap} strokeWidth={3} fill="none" />
      <Path d="M22.5 32 Q24 29.5 27 29" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Ellipse cx={40.5} cy={47.5} rx={3} ry={2.6} fill={J.kuning} />
    </G>
  );
}

// Gelembung chat tersenyum dengan stetoskop
function Konsultasi() {
  return (
    <G>
      <Path d="M17 38 L12 51 L28 39 Z" fill="#5FA8FF" />
      <Rect x={5} y={9} width={44} height={32} rx={13} fill="#5FA8FF" />
      <Rect x={9} y={12} width={18} height={5} rx={2.5} fill="#FFFFFF" opacity={0.35} />
      <Wajah cx={27} cy={24} jarak={12} mata={2.3} senyum={6} />
      {/* stetoskop */}
      <Path d="M41 3 Q40 13 46 16 Q52 13 51 3" stroke={J.gelap} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Circle cx={41} cy={3} r={1.8} fill={J.gelap} />
      <Circle cx={51} cy={3} r={1.8} fill={J.gelap} />
      <Path d="M46 16 C46 30 59 31 57 44" stroke={J.gelap} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Circle cx={56.5} cy={49} r={6.5} fill="#D9DEE8" />
      <Circle cx={56.5} cy={49} r={6.5} stroke={J.gelap} strokeWidth={2.4} fill="none" />
      <Circle cx={56.5} cy={49} r={2.6} fill="#FFFFFF" />
    </G>
  );
}

// Rumah kecil dengan tas dokter di depannya
function Dokter() {
  return (
    <G>
      <Rect x={40} y={11} width={6} height={10} rx={1.5} fill="#C9772E" />
      <Path d="M5 31 L30 9 L55 31 Z" fill="#FF8A65" strokeLinejoin="round" stroke="#FF8A65" strokeWidth={3} />
      <Rect x={11} y={29} width={38} height={27} rx={4} fill="#FFF3D6" />
      <Rect x={15.5} y={34} width={8} height={8} rx={2} fill="#9FD3FF" />
      <Line x1={19.5} y1={34} x2={19.5} y2={42} stroke="#FFFFFF" strokeWidth={1.4} />
      <Rect x={25} y={41} width={9} height={15} rx={3} fill={J.tutul} />
      <Circle cx={31.5} cy={49} r={1} fill={J.gelap} />
      {/* tas dokter */}
      <Path d="M42 41 V37.5 Q47.5 32.5 53 37.5 V41" stroke={J.gelap} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Rect x={36} y={40} width={23} height={18} rx={5} fill="#3EA77A" />
      <Rect x={36} y={40} width={23} height={5} rx={2.5} fill="#FFFFFF" opacity={0.25} />
      <Rect x={44} y={46.5} width={7} height={2.6} rx={1} fill="#FFFFFF" />
      <Rect x={46.2} y={44.3} width={2.6} height={7} rx={1} fill="#FFFFFF" />
    </G>
  );
}

// Titik-titik bintang segi lima di sekitar (cx, cy)
function jalurBintang(cx, cy, luar, dalam) {
  const titik = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? luar : dalam;
    const sudut = (Math.PI / 5) * i - Math.PI / 2;
    titik.push(`${(cx + r * Math.cos(sudut)).toFixed(2)} ${(cy + r * Math.sin(sudut)).toFixed(2)}`);
  }
  return `M${titik.join(' L')} Z`;
}

// Bintang tersenyum dengan tanda centang
function Kuis() {
  return (
    <G>
      <Path d={jalurBintang(29, 32, 25, 12)} fill="#FFC93C" stroke="#FFC93C" strokeWidth={4} strokeLinejoin="round" />
      <Path d={jalurBintang(29, 32, 15, 7.5)} fill="#FFE07A" opacity={0.6} />
      <Wajah cx={29} cy={31} jarak={10} mata={2.1} senyum={5} />
      <Circle cx={50} cy={49} r={9.5} fill="#2FA56B" />
      <Path d="M45.5 49 L48.8 52.3 L54.8 46" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
}

// Puskesmas kecil tersenyum dengan tanda plus
function Fasilitas() {
  return (
    <G>
      <Rect x={9} y={22} width={42} height={34} rx={5} fill="#FFF3D6" />
      <Rect x={7} y={19} width={46} height={8} rx={4} fill="#4CC38A" />
      <Circle cx={30} cy={14} r={9} fill="#FFFFFF" />
      <Rect x={28.2} y={8.5} width={3.6} height={11} rx={1.2} fill="#FF6B6B" />
      <Rect x={24.5} y={12.2} width={11} height={3.6} rx={1.2} fill="#FF6B6B" />
      <Wajah cx={30} cy={34} jarak={11} mata={2} senyum={5} />
      <Rect x={25} y={44} width={10} height={12} rx={3} fill="#9FD3FF" />
      <Rect x={13} y={42} width={7} height={7} rx={2} fill="#9FD3FF" />
      <Rect x={40} y={42} width={7} height={7} rx={2} fill="#9FD3FF" />
    </G>
  );
}

// Buku terbuka dengan tunas tumbuh
function Artikel() {
  return (
    <G>
      <Path d="M30 22 V8" stroke="#2FA56B" strokeWidth={2.6} strokeLinecap="round" />
      <Ellipse cx={24.5} cy={11} rx={6} ry={3.4} fill="#4CC38A" transform="rotate(-25 24.5 11)" />
      <Ellipse cx={35.5} cy={8.5} rx={6} ry={3.4} fill="#7BD6A1" transform="rotate(25 35.5 8.5)" />
      <Path d="M4 24 Q17 17 30 24 L30 56 Q17 49 4 56 Z" fill="#7C9CFF" />
      <Path d="M56 24 Q43 17 30 24 L30 56 Q43 49 56 56 Z" fill="#7C9CFF" />
      <Path d="M7 23 Q18 18 30 24 L30 53 Q18 47 7 52 Z" fill="#FFFFFF" />
      <Path d="M53 23 Q42 18 30 24 L30 53 Q42 47 53 52 Z" fill="#F4F0FF" />
      {[30, 36, 42].map((y) => (
        <G key={y}>
          <Line x1={11} y1={y} x2={25} y2={y + 1.5} stroke="#C9CFE8" strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={35} y1={y + 1.5} x2={49} y2={y} stroke="#C9CFE8" strokeWidth={1.8} strokeLinecap="round" />
        </G>
      ))}
    </G>
  );
}

// Kalender tersenyum dengan tanda centang (menu Jadwal di Profil Anak)
function Jadwal() {
  return (
    <G>
      <Rect x={7} y={12} width={44} height={42} rx={9} fill="#FFFFFF" />
      <Rect x={7} y={12} width={44} height={13} rx={6} fill="#5FA8FF" />
      <Rect x={7} y={19} width={44} height={6} fill="#5FA8FF" />
      <Rect x={16} y={6} width={5} height={12} rx={2.5} fill={J.gelap} />
      <Rect x={37} y={6} width={5} height={12} rx={2.5} fill={J.gelap} />
      <Wajah cx={29} cy={36} jarak={11} mata={2.1} senyum={5} />
      <Circle cx={50} cy={51} r={9.5} fill="#2FA56B" />
      <Path d="M45.5 51 L48.8 54.3 L54.8 48" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </G>
  );
}

// Matahari tersenyum (sapaan pagi, siang, sore)
function Matahari() {
  const sinar = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <G>
      {sinar.map((d) => {
        const r = (d * Math.PI) / 180;
        return (
          <Line key={d} x1={30 + 17 * Math.cos(r)} y1={30 + 17 * Math.sin(r)} x2={30 + 25 * Math.cos(r)} y2={30 + 25 * Math.sin(r)}
            stroke="#FFB938" strokeWidth={4} strokeLinecap="round" />
        );
      })}
      <Circle cx={30} cy={30} r={13.5} fill="#FFC93C" />
      <Wajah cx={30} cy={28.5} jarak={9} mata={1.8} senyum={4} />
    </G>
  );
}

// Bulan sabit tidur dengan bintang kecil (sapaan malam)
function Bulan() {
  return (
    <G>
      <Path d="M38 8 A23 23 0 1 0 52 44 A18 18 0 1 1 38 8 Z" fill="#FFD970" />
      <Path d="M20 30 Q23 33 26 30" stroke={J.gelap} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Circle cx={18} cy={36} r={2.2} fill={J.pipi} opacity={0.75} />
      <Path d={jalurBintang(48, 14, 5.5, 2.5)} fill="#FFFFFF" />
      <Path d={jalurBintang(53, 30, 3.5, 1.6)} fill="#FFFFFF" />
    </G>
  );
}

// Jam weker tersenyum (jam praktik dan jam layanan)
function Jam() {
  return (
    <G>
      <Circle cx={16} cy={13} r={6} fill="#FF8A65" />
      <Circle cx={44} cy={13} r={6} fill="#FF8A65" />
      <Rect x={18} y={50} width={5} height={9} rx={2.5} fill={J.gelap} transform="rotate(25 20 54)" />
      <Rect x={37} y={50} width={5} height={9} rx={2.5} fill={J.gelap} transform="rotate(-25 40 54)" />
      <Circle cx={30} cy={34} r={21} fill="#FF8A65" />
      <Circle cx={30} cy={34} r={16.5} fill="#FFFFFF" />
      <Path d="M30 19.5V22.5M30 45.5V48.5M15.5 34H18.5M41.5 34H44.5" stroke="#F0C9B5" strokeWidth={2.2} strokeLinecap="round" />
      <Wajah cx={30} cy={31} jarak={10} mata={2} senyum={5} />
    </G>
  );
}

// Kartu nama dengan foto jerapah (profil dokter)
function Profil() {
  return (
    <G>
      <Rect x={5} y={14} width={50} height={38} rx={9} fill="#FFFFFF" />
      <Rect x={5} y={14} width={50} height={10} rx={6} fill="#7EDBA4" />
      <Rect x={5} y={19} width={50} height={5} fill="#7EDBA4" />
      <Rect x={25} y={9} width={10} height={9} rx={3} fill={J.gelap} />
      <Circle cx={20} cy={37} r={9} fill={J.kuning} />
      <Circle cx={24} cy={32} r={2} fill={J.tutul} />
      <Wajah cx={20} cy={36} jarak={6} mata={1.3} senyum={3} />
      <Rect x={33} y={31} width={17} height={4} rx={2} fill="#B9B2C6" />
      <Rect x={33} y={39} width={12} height={4} rx={2} fill="#E4DFEA" />
      <Circle cx={51} cy={50} r={8} fill="#3B82E0" />
      <Path d="M51 46V54M47 50H55" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />
    </G>
  );
}

// Amplop dengan hati kecil (pengajuan penghubungan anak ke faskes)
function Pengajuan() {
  return (
    <G>
      <Rect x={6} y={16} width={48} height={36} rx={8} fill="#FFFFFF" />
      <Path d="M8 20 L30 37 L52 20" stroke="#FFB938" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Wajah cx={30} cy={44} jarak={10} mata={1.8} senyum={4} />
      <Path d="M47 6C44.5 3.5 40.5 5 40.5 8.5C40.5 12 47 16 47 16C47 16 53.5 12 53.5 8.5C53.5 5 49.5 3.5 47 6Z" fill="#FF7B6E" />
    </G>
  );
}

const DAFTAR = {
  jajan: Jajan, konsultasi: Konsultasi, dokter: Dokter, kuis: Kuis, fasilitas: Fasilitas, artikel: Artikel, jadwal: Jadwal,
  matahari: Matahari, bulan: Bulan, jam: Jam, profil: Profil, pengajuan: Pengajuan,
};

// Ilustrasi berukuran `size` (viewBox 60x60)
export function Ilustrasi({ nama, size = 56, style }) {
  const Isi = DAFTAR[nama];
  if (!Isi) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 60 64" style={style}>
      <Isi />
    </Svg>
  );
}

// Gumpalan lembut, tidak bulat sempurna. varian 0-3 memberi bentuk berbeda.
const GUMPALAN = [
  'M54 6 C78 8 95 26 94 50 C93 74 74 94 49 94 C25 94 6 77 6 52 C6 27 28 4 54 6 Z',
  'M45 5 C68 1 92 16 95 42 C98 68 80 95 52 96 C26 97 4 80 5 54 C6 28 22 9 45 5 Z',
  'M50 4 C76 4 97 24 92 52 C88 78 70 96 46 94 C20 92 3 72 6 46 C9 20 26 4 50 4 Z',
  'M57 5 C80 10 96 30 93 55 C90 80 66 97 42 92 C18 87 4 66 8 42 C12 18 34 0 57 5 Z',
];
export function LatarGumpalan({ warna, size = 60, rotasi = 0, varian = 0, style }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={[{ transform: [{ rotate: `${rotasi}deg` }] }, style]}>
      <Path d={GUMPALAN[varian % GUMPALAN.length]} fill={warna} />
    </Svg>
  );
}
