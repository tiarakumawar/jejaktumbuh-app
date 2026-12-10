// Layar Kuis Gizi: soal literasi gizi dari API LiterasiGizi (Kelompok Aiko).
// API hanya dipanggil saat dibutuhkan: saat layar dibuka (daftar topik), saat kuis dimulai
// (5 soal), dan saat jawaban dicek. Tidak ada polling karena batasnya 60 request per menit.
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { Icon } from '../components/icons';
import {
  AppBar, Bulatan, Button, C, Card, Chip, Dekor, Empty, ErrorBox, F, InfoBox, Loading, Maskot, Screen, s,
} from '../components/ui';
import { useAnak } from '../context/AnakContext';
import { Perayaan } from '../components/gerak';
import { KELAS_TERSEDIA, rekomendasiKelas } from '../utils/kelas';

const JUMLAH_SOAL = 5;
const KELAS = KELAS_TERSEDIA; // kelas yang didukung LiterasiGizi
const HURUF = ['A', 'B', 'C', 'D'];
const TINGKAT = { 1: 'Mudah', 2: 'Sedang', 3: 'Sulit' };
// Emoji untuk topik yang sudah dikenal; topik lain tampil tanpa emoji
const EMOJI_TOPIK = {
  'air-putih': '🥛', jajanan: '🍬', 'label-gizi': '🏷️', 'minuman-manis': '🧃', protein: '🍗', 'sayur-buah': '🥦',
};
const emojiTopik = (t) => EMOJI_TOPIK[t] || '';

// Urutan pilihan diacak di aplikasi karena di data LiterasiGizi jawaban benar sering berada di
// pilihan pertama. "urutan" menyimpan indeks asli untuk setiap posisi tampilan, sehingga jawaban
// yang dikirim ke API tetap memakai indeks asli.
function acakPilihan(q) {
  const urutan = (q.options || []).map((_, i) => i);
  for (let i = urutan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [urutan[i], urutan[j]] = [urutan[j], urutan[i]];
  }
  return { ...q, urutan, tampil: urutan.map((i) => q.options[i]) };
}

// "air-putih" -> "Air putih"
function namaTopik(t) {
  const teks = String(t).replace(/[_-]+/g, ' ').trim();
  return teks ? teks[0].toUpperCase() + teks.slice(1) : '-';
}

// Potongan kertas warna-warni (hiasan kartu berhasil)
function Konfeti({ titik }) {
  const warna = ['#FF9AA8', '#7EDBA4', '#FFB938', '#3B82E0', '#FF7B6E'];
  return titik.map(([kiri, atas, sudut], i) => (
    <View key={i} pointerEvents="none" style={{
      position: 'absolute', left: kiri, top: atas, width: 12, height: 6, borderRadius: 3,
      backgroundColor: warna[i % warna.length], transform: [{ rotate: `${sudut}deg` }],
    }} />
  ));
}

function TidakTersedia({ detail, onRetry }) {
  return (
    <View>
      <Empty pose="sedih" text={detail || 'Layanan Kuis Gizi (dari kelompok Aiko) sedang tidak bisa dihubungi. Fitur lain tetap bisa dipakai.'}
        action="Coba lagi" onAction={onRetry} />
    </View>
  );
}

function PilihKuis({ saran, topik, pilihanTopik, setTopik, kelas, setKelas, onMulai, memuat, error }) {
  return (
    <View>
      <View style={{ backgroundColor: '#8DC5FF', borderRadius: 28, padding: 20, minHeight: 132, marginBottom: 22, overflow: 'hidden', justifyContent: 'center' }}>
        <Bulatan size={160} opacity={0.18} style={{ right: -30, top: -40 }} />
        <Bulatan size={90} opacity={0.18} style={{ left: -30, bottom: -50 }} />
        <Maskot pose="halo" size={96} style={{ position: 'absolute', right: 16, bottom: 10 }} />
        <Text style={{ fontFamily: F.judul, fontSize: 22, color: C.white, marginRight: 100 }}>{JUMLAH_SOAL} soal singkat 🧠</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 13, lineHeight: 20, color: C.white, marginTop: 8, marginRight: 110 }}>
          Jawab satu per satu, lihat penjelasannya, lalu cek skormu!
        </Text>
      </View>

      <Text style={[s.h3, { marginBottom: 12 }]}>Pilih topik</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
        <Chip besar label="Semua topik" active={!pilihanTopik} onPress={() => setTopik('')} />
        {topik.map((t) => (
          <Chip besar key={t} label={`${emojiTopik(t)} ${namaTopik(t)}`.trim()} active={pilihanTopik === t} onPress={() => setTopik(t)} />
        ))}
      </View>

      <Text style={[s.h3, { marginBottom: 12 }]}>Pilih kelas</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {KELAS.map((k) => (
          <Chip besar key={k} label={`Kelas ${k}${saran?.kelas === k ? ' ✨' : ''}`} active={kelas === k} onPress={() => setKelas(k)} />
        ))}
      </View>
      <InfoBox tone="green" icon={null}
        text={saran
          ? `✨ ${saran.alasan}${saran.alasan.endsWith('.') ? '' : '.'} Kamu tetap bisa memilih kelas lain.`
          : '✨ Pilih kelas sesuai anak (kuis untuk usia sekolah dasar).'} />

      {error ? <ErrorBox message={error} onRetry={onMulai} /> : null}
      <Button title="Mulai Kuis  🚀" onPress={onMulai} loading={memuat} disabled={!kelas} style={{ marginTop: 8 }} />
    </View>
  );
}

// Warna kotak pilihan jawaban sebelum dan sesudah dicek
function gayaPilihan(i, dipilih, hasil) {
  if (hasil) {
    if (i === hasil.correctIndex) return { bg: '#7BD6A1', border: C.green, fg: '#1E6B45', huruf: C.green, hurufFg: C.white, ikon: 'check' };
    if (i === dipilih) return { bg: C.dangerLight, border: C.danger, fg: C.danger, huruf: C.danger, hurufFg: C.white, ikon: 'x' };
    return { bg: C.white, border: C.border, fg: C.muted, huruf: C.bg, hurufFg: C.muted, redup: true };
  }
  if (i === dipilih) return { bg: C.primaryLight, border: C.primary, fg: C.text, huruf: C.primary, hurufFg: C.text, tebal: true };
  return { bg: C.white, border: C.border, fg: C.text, huruf: C.bg, hurufFg: C.muted };
}

function Pilihan({ teks, i, dipilih, hasil, onPilih }) {
  const g = gayaPilihan(i, dipilih, hasil);
  return (
    <Pressable onPress={() => onPilih(i)} disabled={Boolean(hasil)} accessibilityRole="radio" accessibilityState={{ selected: i === dipilih }}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 68, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 22,
        borderWidth: 2, borderBottomWidth: g.tebal ? 5 : 2, borderColor: g.tebal ? C.primary : g.border, backgroundColor: g.bg, marginBottom: 12,
      }, g.redup && { opacity: 0.6 }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: g.huruf, alignItems: 'center', justifyContent: 'center' }}>
        {g.ikon
          ? <Icon name={g.ikon} size={22} color={g.hurufFg} />
          : <Text style={{ fontFamily: F.judulSemi, fontSize: 16, color: g.hurufFg }}>{HURUF[i] || i + 1}</Text>}
      </View>
      <Text style={{ flex: 1, fontFamily: F.judulSemi, fontSize: 16, color: g.fg }}>{teks}</Text>
    </Pressable>
  );
}

// Lembar bawah setelah jawaban dicek: benar atau kurang tepat, beserta penjelasan
function LembarHasil({ hasil, jawabanBenar, terakhir, onLanjut }) {
  const benar = hasil.isCorrect;
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onLanjut}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(43,42,53,0.35)' }}>
        <View style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingTop: 12, paddingBottom: 32 }}>
          <View style={{ alignSelf: 'center', width: 48, height: 5, borderRadius: 3, backgroundColor: C.border, marginBottom: 14 }} />
          {benar ? <Konfeti titik={[[20, 40, -30], [300, 50, 20], [280, 110, -40], [40, 100, 30]]} /> : null}
          <View style={[s.row, { gap: 12, marginBottom: 14 }]}>
            <Maskot pose={benar ? 'senang' : 'sedih'} size={88} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.judul, fontSize: 24, color: benar ? C.greenText : C.danger }}>
                {benar ? 'Yeay, benar! 🎉' : 'Yah, kurang tepat'}
              </Text>
              {!benar && jawabanBenar ? (
                <Text style={[s.muted, { fontSize: 13, marginTop: 4 }]}>Jawaban yang benar: {jawabanBenar}</Text>
              ) : null}
            </View>
          </View>
          {hasil.explanation ? (
            <View style={[s.row, { gap: 12, alignItems: 'flex-start', backgroundColor: C.bg, borderRadius: 20, padding: 16, marginBottom: 20 }]}>
              <Icon name="book" size={20} color={C.orange} />
              <Text style={[s.body, { flex: 1, fontSize: 13, lineHeight: 20 }]}>{hasil.explanation}</Text>
            </View>
          ) : <View style={{ height: 8 }} />}
          <Button title={terakhir ? 'Lihat Skor' : 'Soal Berikutnya'} onPress={onLanjut} />
        </View>
      </View>
    </Modal>
  );
}

function KartuSoal({ soal, nomor, total, dipilih, setDipilih, hasil, onCek, onLanjut, memuat, error, terakhir }) {
  const tingkat = TINGKAT[soal.difficulty];
  const emoji = emojiTopik(soal.topic);
  const jawabanBenar = hasil ? `${HURUF[hasil.correctIndex] || ''}. ${soal.tampil[hasil.correctIndex] || ''}` : '';
  return (
    <View>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
        <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.text }}>Soal {nomor} dari {total}</Text>
        {tingkat ? (
          <View style={[s.chip, { backgroundColor: C.primaryLight }]}>
            <Text style={[s.chipText, { color: C.infoText }]}>⚡ {tingkat}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ height: 12, borderRadius: 6, backgroundColor: '#F2E6D3', marginBottom: 20, justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 6, backgroundColor: C.primary, width: `${(nomor / total) * 100}%` }} />
      </View>

      <Card style={{ padding: 20, borderRadius: 28, overflow: 'hidden', minHeight: 150 }}>
        <Bulatan size={130} color={C.orangeLight} opacity={0.6} style={{ right: -20, bottom: -40 }} />
        <Maskot pose="berpikir" size={64} style={{ position: 'absolute', right: 18, top: 28 }} />
        {emoji ? (
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.orangeLight, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <Text style={{ fontSize: 26 }}>{emoji}</Text>
          </View>
        ) : null}
        {soal.image_url ? (
          <Image source={{ uri: soal.image_url }} resizeMode="contain"
            style={{ width: '70%', height: 140, borderRadius: 12, marginBottom: 12, backgroundColor: C.bg }} />
        ) : null}
        <Text style={{ fontFamily: F.judul, fontSize: 19, lineHeight: 25, color: C.text, marginRight: 72 }}>{soal.text}</Text>
      </Card>

      <View style={{ height: 6 }} />
      {soal.tampil.map((o, i) => (
        <Pilihan key={`${soal.id}-${i}`} teks={o} i={i} dipilih={dipilih} hasil={hasil} onPilih={setDipilih} />
      ))}

      {error ? <ErrorBox message={error} onRetry={onCek} /> : null}
      {hasil
        ? <Button title={terakhir ? 'Lihat Skor' : 'Soal Berikutnya'} onPress={onLanjut} style={{ marginTop: 12 }} />
        : <Button title="Cek Jawaban" onPress={onCek} loading={memuat} disabled={dipilih === null} style={{ marginTop: 12 }} />}
      {hasil ? <LembarHasil hasil={hasil} jawabanBenar={jawabanBenar} terakhir={terakhir} onLanjut={onLanjut} /> : null}
    </View>
  );
}

function Skor({ skor, total, onUlang, onKembali }) {
  const persen = total ? Math.round((skor / total) * 100) : 0;
  let pesan = 'Terus belajar, coba lagi ya!';
  if (persen >= 80) pesan = 'Hebat! Pengetahuan gizimu sangat baik.';
  else if (persen >= 60) pesan = 'Bagus! Sedikit lagi sempurna.';
  const bagus = persen >= 60;
  return (
    <View>
      <View style={{ backgroundColor: C.primaryLight, borderRadius: 28, alignItems: 'center', padding: 24, paddingTop: 40, marginBottom: 20, overflow: 'hidden' }}>
        <Bulatan size={200} opacity={0.5} style={{ left: -60, top: -60 }} />
        <Bulatan size={180} opacity={0.5} style={{ right: -60, bottom: -60 }} />
        {bagus ? (
          <>
            <Konfeti titik={[[40, 30, -20], [180, 18, 10], [290, 30, 30], [44, 170, 20], [290, 150, -40]]} />
            <Dekor nama="bintang-oranye" width={26} height={26} style={{ left: 80, top: 66 }} />
            <Dekor nama="bintang-oranye" width={30} height={30} style={{ left: 160, top: 44 }} />
            <Dekor nama="bintang-oranye" width={26} height={26} style={{ right: 70, top: 66 }} />
          </>
        ) : null}
        <Maskot pose={bagus ? 'senang' : 'berpikir'} size={110} style={{ marginTop: 30 }} />
        <Text style={[s.muted, { fontSize: 13, marginTop: 12 }]}>Skor kamu</Text>
        <Text style={{ fontFamily: F.judul, fontSize: 64, lineHeight: 72, color: C.orange }}>{skor}/{total}</Text>
        <Chip label={`${persen === 100 ? '💯 ' : ''}${persen}% benar`} tone={bagus ? 'green' : 'orange'} style={{ alignSelf: 'center' }} />
        <Text style={{ fontFamily: F.judulSemi, fontSize: 16, color: C.text, textAlign: 'center', marginTop: 12 }}>{pesan}</Text>
      </View>
      <Button title="Ulangi Kuis" onPress={onUlang} />
      <Button title="Kembali" variant="secondary" onPress={onKembali} style={{ marginTop: 12 }} />
    </View>
  );
}

export function KuisGiziScreen({ navigation, route }) {
  const anakCtx = useAnak();
  const child = route.params?.child || anakCtx?.terpilih || null;
  const saran = rekomendasiKelas(child);

  const [tahap, setTahap] = useState('muat'); // muat | tidak | pilih | soal | selesai
  const [detail, setDetail] = useState('');
  const [topik, setTopik] = useState([]);
  const [pilihanTopik, setPilihanTopik] = useState('');
  const [kelas, setKelasState] = useState(saran?.kelas ?? null);
  const [kelasManual, setKelasManual] = useState(false);
  const setKelas = (k) => { setKelasManual(true); setKelasState(k); };
  // Anak terpilih bisa baru selesai dimuat: pakai saran selama orang tua belum memilih sendiri
  useEffect(() => {
    if (!kelasManual && saran?.kelas) setKelasState(saran.kelas);
  }, [saran?.kelas, kelasManual]);
  const [soal, setSoal] = useState([]);
  const [indeks, setIndeks] = useState(0);
  const [dipilih, setDipilih] = useState(null);
  const [hasil, setHasil] = useState(null);
  const [skor, setSkor] = useState(0);
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState('');

  // Daftar topik sekaligus memastikan API Aiko bisa dipakai
  const muatTopik = useCallback(async () => {
    setTahap('muat');
    setDetail('');
    if (!Api.aikoSiap()) {
      setDetail('Kuis Gizi belum disiapkan di aplikasi ini.');
      setTahap('tidak');
      return;
    }
    try {
      setTopik(await Api.getTopikAiko());
      setTahap('pilih');
    } catch (e) {
      setDetail(pesanUntukPengguna(e));
      setTahap('tidak');
    }
  }, []);

  useEffect(() => { muatTopik(); }, [muatTopik]);

  async function mulai() {
    setMemuat(true);
    setError('');
    try {
      const daftar = await Api.getKuisAiko({ topic: pilihanTopik, grade: kelas, limit: JUMLAH_SOAL });
      if (!daftar.length) {
        setError('Belum ada soal untuk topik dan kelas ini. Coba pilihan lain.');
        return;
      }
      setSoal(daftar.map(acakPilihan));
      setIndeks(0);
      setDipilih(null);
      setHasil(null);
      setSkor(0);
      setTahap('soal');
    } catch (e) {
      setError(pesanUntukPengguna(e));
    } finally {
      setMemuat(false);
    }
  }

  async function cek() {
    if (dipilih === null) return;
    setMemuat(true);
    setError('');
    try {
      const q = soal[indeks];
      const r = await Api.cekJawabanAiko({ questionId: q.id, chosenIndex: q.urutan[dipilih] });
      // correctIndex dari API memakai indeks asli; ubah ke posisi tampilan
      setHasil({ ...r, correctIndex: q.urutan.indexOf(r.correctIndex) });
      if (r.isCorrect) setSkor((x) => x + 1);
    } catch (e) {
      setError(pesanUntukPengguna(e));
    } finally {
      setMemuat(false);
    }
  }

  function lanjut() {
    setError('');
    if (indeks + 1 >= soal.length) {
      setTahap('selesai');
      return;
    }
    setIndeks(indeks + 1);
    setDipilih(null);
    setHasil(null);
  }

  function ulang() {
    setError('');
    setTahap('pilih');
  }

  let isi = <Loading />;
  if (tahap === 'tidak') isi = <TidakTersedia detail={detail} onRetry={muatTopik} />;
  if (tahap === 'pilih') {
    isi = (
      <PilihKuis saran={saran} topik={topik} pilihanTopik={pilihanTopik}
        setTopik={setPilihanTopik} kelas={kelas} setKelas={setKelas} onMulai={mulai} memuat={memuat} error={error} />
    );
  }
  if (tahap === 'soal' && soal[indeks]) {
    isi = (
      <KartuSoal soal={soal[indeks]} nomor={indeks + 1} total={soal.length} dipilih={dipilih} setDipilih={setDipilih} hasil={hasil}
        onCek={cek} onLanjut={lanjut} memuat={memuat} error={error} terakhir={indeks + 1 >= soal.length} />
    );
  }
  if (tahap === 'selesai') {
    isi = <Skor skor={skor} total={soal.length} onUlang={ulang} onKembali={() => navigation.goBack()} />;
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
        <AppBar title="Kuis Gizi" onBack={() => navigation.goBack()} />
        {isi}
      </ScrollView>
      {/* perayaan singkat saat kuis selesai */}
      <Perayaan tampil={tahap === 'selesai'} />
    </Screen>
  );
}
