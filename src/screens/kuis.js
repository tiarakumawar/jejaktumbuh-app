// Layar Kuis Gizi: soal literasi gizi dari API LiterasiGizi (Kelompok Aiko).
// API hanya dipanggil saat dibutuhkan: saat layar dibuka (daftar topik), saat kuis dimulai
// (5 soal), dan saat jawaban dicek. Tidak ada polling karena batasnya 60 request per menit.
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { Icon } from '../components/icons';
import { AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, IconBox, InfoBox, Loading, NADA, Screen, s } from '../components/ui';
import { bulanSejak } from './anak';

const JUMLAH_SOAL = 5;
const KELAS = [1, 2, 3, 4, 5, 6];
const HURUF = ['A', 'B', 'C', 'D'];
const TINGKAT = { 1: 'Mudah', 2: 'Sedang', 3: 'Sulit' };

// Kelas otomatis untuk anak 6-12 tahun: kelas = usia - 6, dibatasi 1 sampai 6.
// Di luar rentang itu hasilnya null dan kelas dipilih manual.
export function kelasDariUsia(child) {
  if (!child?.birth_date) return null;
  const usia = Math.floor(bulanSejak(child.birth_date) / 12);
  if (usia < 6 || usia > 12) return null;
  return Math.min(6, Math.max(1, usia - 6));
}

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

function Sumber() {
  return (
    <View style={[s.row, { gap: 8, marginBottom: 16 }]}>
      <Icon name="info" size={16} color={C.muted} />
      <Text style={[s.muted, { flex: 1 }]}>Kuis dari LiterasiGizi (Kelompok Aiko)</Text>
    </View>
  );
}

function TidakTersedia({ detail, onRetry }) {
  return (
    <View>
      <Empty icon="info" text="Layanan Aiko belum tersedia, coba lagi nanti." action="Coba lagi" onAction={onRetry} />
      {detail ? <Text style={[s.small, { textAlign: 'center' }]}>{detail}</Text> : null}
    </View>
  );
}

function PilihKuis({ child, kelasOtomatis, topik, pilihanTopik, setTopik, kelas, setKelas, onMulai, memuat, error }) {
  const usiaInfo = child ? `${child.name}, ` : '';
  return (
    <View>
      <Card style={[s.shadowCard, { padding: 16 }]}>
        <View style={[s.row, { gap: 12 }]}>
          <IconBox name="check" tone="green" size={48} iconSize={24} />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{JUMLAH_SOAL} soal singkat</Text>
            <Text style={s.muted}>Jawab satu per satu, lihat penjelasannya, lalu cek skormu.</Text>
          </View>
        </View>
      </Card>

      <Text style={s.label}>Topik</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        <Chip label="Semua topik" active={!pilihanTopik} onPress={() => setTopik('')} />
        {topik.map((t) => (
          <Chip key={t} label={namaTopik(t)} active={pilihanTopik === t} onPress={() => setTopik(t)} />
        ))}
      </View>

      <Text style={s.label}>Kelas</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
        {KELAS.map((k) => (
          <Chip key={k} label={`Kelas ${k}`} active={kelas === k} onPress={() => setKelas(k)} />
        ))}
      </View>
      <Text style={[s.hint, { marginBottom: 18, marginTop: 0 }]}>
        {kelasOtomatis
          ? `${usiaInfo}kelas ${kelasOtomatis} dipilih otomatis dari usia. Bisa diganti.`
          : 'Pilih kelas sesuai anak (kuis untuk usia sekolah dasar).'}
      </Text>

      {error ? <ErrorBox message={error} onRetry={onMulai} /> : null}
      <Button title="Mulai Kuis" onPress={onMulai} loading={memuat} disabled={!kelas} />
    </View>
  );
}

// Warna kotak pilihan jawaban sebelum dan sesudah dicek
function gayaPilihan(i, dipilih, hasil) {
  if (hasil) {
    if (i === hasil.correctIndex) return { bg: NADA.green.bg, border: C.green, fg: C.green };
    if (i === dipilih) return { bg: NADA.red.bg, border: C.danger, fg: C.danger };
    return { bg: C.white, border: C.border, fg: C.muted };
  }
  if (i === dipilih) return { bg: C.primaryLight, border: C.primary, fg: C.primary };
  return { bg: C.white, border: C.border, fg: C.text };
}

function Pilihan({ teks, i, dipilih, hasil, onPilih }) {
  const g = gayaPilihan(i, dipilih, hasil);
  return (
    <Pressable onPress={() => onPilih(i)} disabled={Boolean(hasil)}
      style={({ pressed }) => [{
        flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16,
        borderWidth: 1.5, borderColor: g.border, backgroundColor: g.bg, marginBottom: 10,
      }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: g.border, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.white }}>{HURUF[i] || i + 1}</Text>
      </View>
      <Text style={{ flex: 1, fontFamily: F.medium, fontSize: 14, color: g.fg }}>{teks}</Text>
    </Pressable>
  );
}

function KartuSoal({ soal, nomor, total, dipilih, setDipilih, hasil, onCek, onLanjut, memuat, error, terakhir }) {
  const tingkat = TINGKAT[soal.difficulty];
  return (
    <View>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 10 }]}>
        <Text style={s.label}>Soal {nomor} dari {total}</Text>
        {tingkat ? <Chip label={tingkat} tone="orange" /> : null}
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: C.border, marginBottom: 16 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: C.primary, width: `${(nomor / total) * 100}%` }} />
      </View>

      <Card style={[s.shadowCard, { padding: 16 }]}>
        {soal.image_url ? (
          <Image source={{ uri: soal.image_url }} resizeMode="contain"
            style={{ width: '100%', height: 160, borderRadius: 12, marginBottom: 12, backgroundColor: C.bg }} />
        ) : null}
        <Text style={[s.h3, { lineHeight: 22 }]}>{soal.text}</Text>
      </Card>

      {soal.tampil.map((o, i) => (
        <Pilihan key={`${soal.id}-${i}`} teks={o} i={i} dipilih={dipilih} hasil={hasil} onPilih={setDipilih} />
      ))}

      {hasil ? (
        <InfoBox tone={hasil.isCorrect ? 'green' : 'red'} icon={hasil.isCorrect ? 'check' : 'alert'}
          text={hasil.isCorrect ? 'Benar!' : `Kurang tepat. Jawaban yang benar: ${HURUF[hasil.correctIndex] || ''}.`}>
          {hasil.explanation ? <Text style={[s.body, { fontSize: 13, lineHeight: 20, marginTop: 4 }]}>{hasil.explanation}</Text> : null}
        </InfoBox>
      ) : null}

      {error ? <ErrorBox message={error} onRetry={onCek} /> : null}
      {hasil
        ? <Button title={terakhir ? 'Lihat Skor' : 'Soal Berikutnya'} onPress={onLanjut} />
        : <Button title="Cek Jawaban" onPress={onCek} loading={memuat} disabled={dipilih === null} />}
    </View>
  );
}

function Skor({ skor, total, onUlang, onKembali }) {
  const persen = total ? Math.round((skor / total) * 100) : 0;
  let pesan = 'Terus belajar, coba lagi ya!';
  if (persen >= 80) pesan = 'Hebat! Pengetahuan gizimu sangat baik.';
  else if (persen >= 60) pesan = 'Bagus! Sedikit lagi sempurna.';
  return (
    <View>
      <Card style={[s.shadowCard, { alignItems: 'center', padding: 24 }]}>
        <Text style={s.muted}>Skor kamu</Text>
        <Text style={{ fontFamily: F.bold, fontSize: 44, color: C.primary, marginVertical: 4 }}>{skor}/{total}</Text>
        <Chip label={`${persen}% benar`} tone={persen >= 60 ? 'green' : 'orange'} />
        <Text style={[s.body, { textAlign: 'center', marginTop: 12 }]}>{pesan}</Text>
      </Card>
      <Button title="Ulangi Kuis" onPress={onUlang} />
      <Button title="Kembali" variant="secondary" onPress={onKembali} style={{ marginTop: 12 }} />
    </View>
  );
}

export function KuisGiziScreen({ navigation, route }) {
  const child = route.params?.child || null;
  const kelasOtomatis = kelasDariUsia(child);

  const [tahap, setTahap] = useState('muat'); // muat | tidak | pilih | soal | selesai
  const [detail, setDetail] = useState('');
  const [topik, setTopik] = useState([]);
  const [pilihanTopik, setPilihanTopik] = useState('');
  const [kelas, setKelas] = useState(kelasOtomatis);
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
      setDetail('URL atau API key LiterasiGizi belum diisi.');
      setTahap('tidak');
      return;
    }
    try {
      setTopik(await Api.getTopikAiko());
      setTahap('pilih');
    } catch (e) {
      setDetail(e.message);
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
      setError(e.message);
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
      setError(e.message);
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
      <PilihKuis child={child} kelasOtomatis={kelasOtomatis} topik={topik} pilihanTopik={pilihanTopik}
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
        <Sumber />
        {isi}
      </ScrollView>
    </Screen>
  );
}
