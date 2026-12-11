// Layar profil anak, riwayat pengukuran, form tambah data, dan hasil status gizi (wajib login)
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import * as Api from '../services/ApiService';
import { ErrorRamah, pesanUntukPengguna } from '../utils/pesanError';
import { RiwayatJajan } from './riwayatJajan';
import { useAuth } from '../context/AuthContext';
import { useRingkasan } from '../context/RingkasanContext';
import { useAnak } from '../context/AnakContext';
import { KolomWaktu } from '../components/pemilihWaktu';
import { KolomFasilitas } from '../components/pilihFasilitas';
import { KartuFaskes } from '../components/kartuFaskes';
import { awalHari, ymdKeDate, ymdLokal } from '../utils/waktu';
import { Icon } from '../components/icons';
import {
  AppBar, Avatar, Bubble, Bulatan, Button, C, Card, Chip, Dekor, Empty, ErrorBox, F, Field, IconBox, InfoBox,
  Loading, Maskot, MenuGrid, Screen, TombolIkon, TombolLabel, nadaStatus, s, useIsiTab,
} from '../components/ui';
import { MaskotHidup, Perayaan } from '../components/gerak';
import { TEKS_TEMA, TEKS_TEMA_LEMBUT, TEMA } from '../utils/temaAnak';
import { POSISI_UKUR, appointmentUntukUkur, catatanPosisi, infoKoreksi, labelTinggi, posisiBawaan } from '../utils/pengukuran';
import { poseUntukStatus } from '../utils/poseMaskot';
import { badgeGizi } from '../utils/statusGizi';
import { MENU_ANAK, tujuanMenu } from '../utils/menu';
import { KartuCatatLuarJadwal } from '../components/formulir';

// Batas yang sama dengan validasi di server (growth-service/pb_hooks/growth.js)
// Tinggi badan tidak dibatasi, cukup lebih dari 0.
const BATAS = { BERAT_MIN: 1, BERAT_MAKS: 150, USIA_MAKS: 228 };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const tgl = (str) => (str || '').slice(0, 10);
const angka = (v) => Number(String(v).replace(',', '.'));
// Angka dengan koma desimal, contoh 11.2 -> "11,2"
export const koma = (x, d) => (x === null || x === undefined ? '-' : String(d === undefined ? x : Number(x).toFixed(d)).replace('.', ','));
const kapital = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '');

// Tanggal singkat untuk kartu anak, contoh "12 Nov"
export function tglSingkat(str) {
  const [, m, d] = tgl(str).split('-');
  return d ? `${Number(d)} ${BULAN[Number(m) - 1]}` : '-';
}

export function tglIndo(str) {
  const t = tgl(str);
  if (!DATE_RE.test(t)) return t;
  const [y, m, d] = t.split('-');
  return `${Number(d)} ${BULAN[Number(m) - 1]} ${y}`;
}

export function bulanSejak(birth, sampai = new Date()) {
  const b = new Date(tgl(birth) + 'T00:00:00Z');
  return Math.floor((sampai.getTime() - b.getTime()) / 86400000 / 30.4375);
}

export function usiaTeks(birth) {
  const bulan = bulanSejak(birth);
  if (bulan < 12) return `${bulan} bulan`;
  return `${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan`;
}

// Usia ringkas untuk kartu anak, contoh "2 th 3 bln"
export function usiaSingkat(birth) {
  const bulan = bulanSejak(birth);
  if (bulan < 12) return `${bulan} bln`;
  return `${Math.floor(bulan / 12)} th ${bulan % 12} bln`;
}

const usiaBulanTeks = (bulan) => (bulan < 24 ? `${bulan} bulan` : `${Math.floor(bulan / 12)} tahun ${bulan % 12} bulan`);
export const jenisKelamin = (sex) => (sex === 'L' ? 'Laki-laki' : 'Perempuan');

// Indikator yang ditampilkan per kelompok usia:
// balita (0-60 bulan): BB/U dan TB/U; anak & remaja (61-228 bulan): IMT/U dan TB/U
function indikatorUntuk(m) {
  return m.kelompok_usia === 'anak_remaja' ? ['imt_u', 'tb_u'] : ['bb_u', 'tb_u'];
}

// Satu label ringkas untuk chip: status pertama yang di luar normal, atau label normal
export function ringkasanStatus(m) {
  if (!m) return null;
  if (m.perlu_periksa) {
    const urutan = m.kelompok_usia === 'anak_remaja'
      ? ['status_imt_u', 'status_tb_u', 'status_bb_u'] : ['status_bb_u', 'status_tb_u'];
    for (const k of urutan) {
      const st = m[k];
      if (st && nadaStatus(st) !== 'green') return { label: kapital(st), tone: nadaStatus(st) };
    }
    return { label: 'Perlu dicek', tone: 'orange' };
  }
  return { label: m.kelompok_usia === 'anak_remaja' ? 'Gizi baik' : 'Normal', tone: 'green' };
}

// Ambil ulang data setiap kali layar dibuka
function useFocusLoad(fn) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async (isRefresh) => {
    if (isRefresh) setRefreshing(true);
    setError('');
    try {
      setData(await fn());
    } catch (e) {
      setError(pesanUntukPengguna(e));
    } finally {
      setRefreshing(false);
    }
  }, [fn]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  return { data, error, refreshing, reload: () => load(true) };
}

// Kartu ringkasan anak (Beranda, Profil Anak, Anakku). Warnanya mengikuti tema anak (utils/temaAnak.js).
// Jerapah maskot (pose status gizi, persegi 100x100 dengan proporsi asli) diperbesar di kiri: tanduk sampai tangan
// mengisi sekitar 85-90% tinggi kartu, dan ujung datar badannya (y=100 di viewBox) jatuh sedikit di bawah tepi
// bawah kartu sehingga terpotong rapi oleh tepi itu. Jerapah tidak dimiringkan supaya potongannya tetap rata.
// Di kanan: nama, umur, badge, dan baris angka dalam SATU kelompok di tengah secara vertikal (jarak 4 / 10 / 12 px).
// Batas dihitung dari koordinat gambar: telinga kanan x=87, cakar kanan pose ceria x=86 (bintang dihapus,
// pose ceria_polos), lengan di ketinggian baris angka sampai x=74, pita meteran sampai x=81. Dicek di lebar 360 dan 412.
// Seluruh kartu membuka Profil Anak (maskot tidak bisa diketuk sendiri). onUbahWarna: ikon kecil di sebelah nama.
const UKURAN_KARTU = {
  besar: { maskot: 190, kiri: -16, kartu: 196, teksKiri: 154, angkaKiri: 126, angkaKiriMeteran: 140 }, // Beranda
  sedang: { maskot: 176, kiri: -14, kartu: 196, teksKiri: 146, angkaKiri: 118, angkaKiriMeteran: 132 }, // Profil Anak, Anakku
};
export const tinggiKartuAnak = (ukuran = 'besar') => UKURAN_KARTU[ukuran].kartu;
export const TINGGI_KARTU_ANAK = tinggiKartuAnak('besar');
const TURUN_MASKOT = 4; // ujung datar badan 4 px di bawah tepi kartu, tetap tertutup saat maskot bergoyang

// Badge status gizi berwarna penuh (utils/statusGizi.js)
function BadgeGizi({ badge }) {
  if (!badge) {
    return (
      <View style={[s.row, { alignSelf: 'flex-start', height: 30, gap: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: C.white }]}>
        <Icon name="ruler" size={14} color={C.text} />
        <Text style={{ fontFamily: F.semibold, fontSize: 12, color: C.text }} numberOfLines={1}>Belum diukur</Text>
      </View>
    );
  }
  return (
    <View accessibilityLabel={`Status gizi: ${badge.label}`}
      style={[s.row, { alignSelf: 'flex-start', maxWidth: '100%', height: 30, gap: 5, paddingHorizontal: 10, borderRadius: 999, backgroundColor: badge.bg }]}>
      <Icon name={badge.ikon} size={14} color={badge.teks} strokeWidth={2.6} />
      <Text style={{ flexShrink: 1, fontFamily: F.bold, fontSize: 13, lineHeight: 18, color: badge.teks }}
        numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{badge.label}</Text>
    </View>
  );
}

export function KartuAnak({ child, m, statKetiga, usia, pose, onPress, onUbahWarna, style, ukuran = 'besar', aktif = true }) {
  const { temaUntuk } = useAnak();
  const tema = temaUntuk(child);
  const u = UKURAN_KARTU[ukuran] || UKURAN_KARTU.besar;
  const badge = badgeGizi(m);
  const statusPose = pose || poseUntukStatus(m);
  const poseKartu = statusPose === 'ceria' ? 'ceria_polos' : statusPose;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${child.name}, ${badge ? badge.label : 'belum diukur'}`}
      style={({ pressed }) => [{
        height: u.kartu, marginBottom: 20, borderRadius: 28, backgroundColor: tema.bg, overflow: 'hidden',
      }, style, pressed && { opacity: 0.92 }]}>
      {/* Lingkaran dekoratif besar di kiri, di belakang maskot */}
      <Bulatan size={200} color={tema.bulatan} opacity={0.45} style={{ left: -62, top: 10 }} />
      <Bulatan size={90} color={tema.bulatan} opacity={0.25} style={{ right: -30, top: -34 }} />
      <MaskotHidup pose={poseKartu} size={u.maskot} aktif={aktif}
        style={{ position: 'absolute', left: u.kiri, top: u.kartu - u.maskot + TURUN_MASKOT }} />
      <View style={{ position: 'absolute', left: u.teksKiri, right: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
        <View style={[s.row, { alignItems: 'flex-start', gap: 6 }]}>
          <Text style={{ flex: 1, fontFamily: F.judul, fontSize: 20, lineHeight: 26, color: TEKS_TEMA }} numberOfLines={2}>{child.name}</Text>
          {onUbahWarna ? (
            <TombolIkon icon="edit" size={28} warna={C.white} warnaIkon={TEKS_TEMA} label={`Ubah warna kartu ${child.name}`}
              onPress={onUbahWarna} />
          ) : null}
        </View>
        <Text style={{ fontFamily: F.regular, fontSize: 12, lineHeight: 18, color: TEKS_TEMA_LEMBUT, marginTop: 4 }} numberOfLines={1}>
          {jenisKelamin(child.sex)} · {usia || usiaSingkat(child.birth_date)}
        </Text>
        <View style={{ marginTop: 10 }}><BadgeGizi badge={badge} /></View>
        {/* Baris angka mulai sedikit lebih ke kiri dari teks, tetap di kanan maskot */}
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 12, marginLeft: (poseKartu === 'meteran' ? u.angkaKiriMeteran : u.angkaKiri) - u.teksKiri }}>
          {[
            [m ? `${koma(m.weight_kg)} kg` : '-', 'Berat'],
            [m ? `${koma(m.height_cm)} cm` : '-', 'Tinggi'],
            statKetiga,
          ].map(([nilai, label]) => (
            <View key={label} style={{ flex: 1, height: 46, borderRadius: 14, paddingHorizontal: 7, justifyContent: 'center', backgroundColor: tema.kotak }}>
              <Text style={{ fontFamily: F.judulSemi, fontSize: 15, color: TEKS_TEMA }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{nilai}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 10, color: TEKS_TEMA_LEMBUT }} numberOfLines={1}>{label}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

// Lembar pilih warna kartu anak (6 warna pastel). Disimpan di HP per akun dan per anak.
function LembarWarna({ child, onTutup }) {
  const { temaUntuk, aturTema } = useAnak();
  const sekarang = temaUntuk(child).kode;
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onTutup}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(43,42,53,0.35)' }} onPress={onTutup} accessibilityLabel="Tutup" />
      <View style={{ backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 36 }}>
        <Text style={s.h3}>{`Warna kartu ${child.name}`}</Text>
        <Text style={[s.muted, { marginTop: 4, marginBottom: 16 }]}>Warna hanya tersimpan di HP ini.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {TEMA.map((t) => {
            const aktif = t.kode === sekarang;
            return (
              <Pressable key={t.kode} onPress={() => { aturTema(child.id, t.kode); onTutup(); }}
                accessibilityRole="radio" accessibilityState={{ selected: aktif }} accessibilityLabel={t.nama}
                style={{ width: '30%', flexGrow: 1, alignItems: 'center', gap: 6 }}>
                <View style={{
                  width: 56, height: 56, borderRadius: 28, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center',
                  borderWidth: aktif ? 3 : 0, borderColor: TEKS_TEMA,
                }}>
                  {aktif ? <Icon name="check" size={24} color={TEKS_TEMA} /> : null}
                </View>
                <Text style={{ fontFamily: F.medium, fontSize: 12, color: C.text }}>{t.nama}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

// ---------- Tab Anak ----------
export function AnakkuScreen({ navigation }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const { anak: data, error, muatUlang } = useAnak();
  const [refreshing, setRefreshing] = useState(false);
  const [ukur, setUkur] = useState({}); // pengukuran terakhir per id anak (angka, badge, dan pose maskot)
  useFocusEffect(useCallback(() => { muatUlang(); }, [muatUlang]));
  const idAnak = (data || []).map((a) => a.id).join(',');
  useFocusEffect(useCallback(() => {
    const ids = idAnak ? idAnak.split(',') : [];
    if (!ids.length) return undefined;
    let aktif = true;
    Promise.all(ids.map((id) => Api.getLatestMeasurement(auth.token, id).catch(() => undefined)))
      .then((hasil) => { if (aktif) setUkur(Object.fromEntries(ids.map((id, i) => [id, hasil[i]]))); });
    return () => { aktif = false; };
  }, [idAnak, auth.token]));
  const reload = async () => {
    setRefreshing(true);
    await muatUlang();
    setRefreshing(false);
  };

  if (error && !data) return <Screen><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><Loading /></Screen>;
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data}
        keyExtractor={(c) => c.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
            <Text style={s.h1}>Anak</Text>
            <TombolLabel title="Tambah anak" onPress={() => navigation.navigate('TambahAnak')} />
          </View>
        )}
        ListEmptyComponent={(
          <Empty pose="halo" text="Halo! Yuk kenalkan si kecil ke Jeje. Tambahkan profil anak untuk mulai memantau pertumbuhannya."
            action="Tambah Profil Anak" onAction={() => navigation.navigate('TambahAnak')} />
        )}
        // Kartu yang sama dengan Beranda (ukuran sedang). Selama pengukuran terakhir belum dimuat,
        // kartu tampil dengan pose meteran dan angka kosong.
        renderItem={({ item }) => {
          const m = ukur[item.id] || null;
          return (
            <KartuAnak ukuran="sedang" child={item} m={m} onPress={() => navigation.navigate('AnakDetail', { child: item })}
              statKetiga={[m ? tglSingkat(m.measured_at) : '-', 'Terakhir']} />
          );
        }}
      />
    </Screen>
  );
}

// Tambah profil anak, atau ubah kalau route.params.child diisi
export function TambahAnakScreen({ navigation, route }) {
  const { auth } = useAuth();
  const lama = route?.params?.child;
  const ubah = Boolean(lama);
  const [name, setName] = useState(lama?.name || '');
  const [birth, setBirth] = useState(lama ? ymdKeDate(lama.birth_date) : null);
  const [sex, setSex] = useState(lama?.sex || '');
  // Faskes hanya dipilih saat menambah anak: setelah anak dibuat, pengajuan penghubungan dikirim otomatis
  // (/facility-links). Saat mengubah, faskes diatur di Profil Anak (kartu Faskes).
  const [fasilitas, setFasilitas] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  function validate() {
    const e = {};
    if (name.trim().length < 2) e.name = 'Nama anak minimal 2 huruf.';
    if (!birth) e.birthDate = 'Pilih tanggal lahir.';
    else if (birth > new Date()) e.birthDate = 'Tanggal lahir tidak boleh setelah hari ini.';
    else if (bulanSejak(ymdLokal(birth)) > BATAS.USIA_MAKS) {
      e.birthDate = 'JejakTumbuh hanya untuk anak usia 0 sampai 18 tahun.';
    }
    if (!sex) e.sex = 'Pilih jenis kelamin.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const isi = { name: name.trim(), birthDate: ymdLokal(birth), sex };
      if (ubah) {
        await Api.updateChild(auth.token, lama.id, isi);
        navigation.goBack();
        return;
      }
      const baru = await Api.createChild(auth.token, isi);
      if (fasilitas?.id && baru?.id) {
        try {
          await Api.ajukanHubungFaskes(auth.token, { childId: baru.id, facilityId: fasilitas.id });
        } catch (e) {
          // Profil anak sudah tersimpan; pengajuan bisa diulang dari Profil Anak
          Alert.alert('Profil anak tersimpan', `Pengajuan ke ${fasilitas.name} belum terkirim. ${pesanUntukPengguna(e)} Kamu bisa mengajukan lagi dari Profil Anak.`);
        }
      }
      navigation.goBack();
    } catch (e) {
      if (e.fields) {
        const f = e.fields;
        setErrors({ name: f.name, birthDate: f.birth_date, sex: f.sex });
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const PilihKelamin = ({ kode, label, emoji }) => {
    const aktif = sex === kode;
    const warna = kode === 'L' ? { bg: C.blueLight, garis: C.blue, teks: '#2563B8' } : { bg: C.dangerLight, garis: C.danger, teks: C.danger };
    return (
      <Pressable onPress={() => setSex(kode)} accessibilityRole="radio" accessibilityState={{ selected: aktif }}
        style={{
          flex: 1, height: 64, borderRadius: 22, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
          backgroundColor: aktif ? warna.bg : C.white, borderWidth: 2, borderColor: aktif ? warna.garis : C.border,
        }}>
        <Text style={{ fontSize: 16 }}>{emoji}</Text>
        <Text style={{ fontFamily: F.judulSemi, fontSize: 16, color: aktif ? warna.teks : C.muted }}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <AppBar title={ubah ? 'Ubah Profil Anak' : 'Tambah Profil Anak'} onBack={() => navigation.goBack()} />
        <View style={{ alignItems: 'center', marginBottom: 12 }}>
          <Maskot pose="halo" size={104} />
        </View>
        <Field label="Nama anak" icon="user" value={name} onChangeText={setName} error={errors.name} placeholder="Nama anak" />
        <KolomWaktu label="Tanggal lahir" mode="date" value={birth} onChange={setBirth} error={errors.birthDate}
          maximumDate={new Date()} placeholder="Pilih tanggal lahir" />
        <Text style={s.label}>Jenis kelamin</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <PilihKelamin kode="L" label="Laki-laki" emoji="👦" />
          <PilihKelamin kode="P" label="Perempuan" emoji="👧" />
        </View>
        {errors.sex ? <Text style={s.error}>{errors.sex}</Text> : null}
        <View style={{ height: 16 }} />
        {ubah ? (
          <InfoBox icon="puskesmas" style={{ marginTop: 2 }}
            text="Puskesmas atau faskes anak diatur di Profil Anak, bagian Faskes." />
        ) : (
          <>
            <KolomFasilitas label="Puskesmas atau faskes anak (boleh kosong)" value={fasilitas} onChange={setFasilitas}
              placeholder="Pilih fasilitas" />
            {fasilitas ? (
              <InfoBox icon="clock" style={{ marginTop: 2 }}
                text={`Setelah disimpan, pengajuan dikirim ke ${fasilitas.name}. Anak terhubung setelah petugas menerima.`} />
            ) : null}
          </>
        )}
        <InfoBox style={{ marginTop: 2 }}
          text="JejakTumbuh untuk anak 0 sampai 18 tahun. Status gizi dihitung otomatis dengan standar WHO dan Permenkes No. 2 Tahun 2020." />
        {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{serverError}</Text> : null}
        <Button title={ubah ? 'Simpan Perubahan' : 'Simpan Profil'} onPress={submit} loading={loading} />
      </ScrollView>
    </Screen>
  );
}

// ---------- Grafik pertumbuhan ----------
const METRIK = {
  berat: { chip: 'BB/U', judul: 'Berat Badan', satuan: 'kg', ambil: (m) => m.weight_kg },
  tinggi: { chip: 'TB/U', judul: 'Tinggi Badan', satuan: 'cm', ambil: (m) => m.height_cm },
  imt: { chip: 'IMT/U', judul: 'IMT', satuan: 'kg/m²', ambil: (m) => (m.imt > 0 ? m.imt : null) },
};
const WARNA_GARIS = '#F5A524';

// Garis nilai pengukuran terhadap usia (bulan), dari terlama ke terbaru
function GrafikPertumbuhan({ items, nama }) {
  const [metrik, setMetrik] = useState('berat');
  const [lebar, setLebar] = useState(0);
  const adaImt = items.some((m) => m.imt > 0);
  const mt = METRIK[metrik];
  const data = [...items].reverse().map((m) => ({ x: m.age_months, y: mt.ambil(m) })).filter((p) => p.y != null);
  const T = 130;
  const pad = 8;

  let isi = null;
  if (data.length < 2) {
    isi = <Text style={[s.muted, { paddingVertical: 24, textAlign: 'center' }]}>Grafik muncul setelah ada minimal 2 pengukuran.</Text>;
  } else if (lebar > 0) {
    const xs = data.map((p) => p.x);
    const ys = data.map((p) => p.y);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    let [y0, y1] = [Math.min(...ys), Math.max(...ys)];
    const ruang = Math.max((y1 - y0) * 0.25, 0.5);
    y0 -= ruang; y1 += ruang;
    const px = (x) => pad + (x1 === x0 ? 0.5 : (x - x0) / (x1 - x0)) * (lebar - pad * 2);
    const py = (y) => pad + (1 - (y - y0) / (y1 - y0)) * (T - pad * 2);
    const d = data.map((p, i) => `${i ? 'L' : 'M'}${px(p.x)},${py(p.y)}`).join(' ');
    isi = (
      <Svg width={lebar} height={T}>
        <Line x1={0} y1={T - 1} x2={lebar} y2={T - 1} stroke={C.border} strokeWidth={1} />
        <Path d={d} stroke={WARNA_GARIS} strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((p, i) => (
          <Circle key={i} cx={px(p.x)} cy={py(p.y)} r={i === data.length - 1 ? 7 : 5.5}
            fill={i === data.length - 1 ? WARNA_GARIS : C.white} stroke={WARNA_GARIS} strokeWidth={2.5} />
        ))}
      </Svg>
    );
  }

  // Label sumbu usia: paling banyak 6 titik
  const label = [];
  if (data.length >= 2) {
    const langkah = Math.max(1, Math.ceil(data.length / 6));
    data.forEach((p, i) => { if (i % langkah === 0 || i === data.length - 1) label.push(p.x); });
  }

  return (
    <Card style={{ padding: 18 }}>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 12, gap: 8 }]}>
        <Text style={[s.h3, { flex: 1 }]} numberOfLines={1}>Grafik {mt.judul}</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Object.entries(METRIK).filter(([k]) => k !== 'imt' || adaImt).map(([k, v]) => {
            const aktif = metrik === k;
            return (
              <Pressable key={k} onPress={() => setMetrik(k)} accessibilityRole="button" accessibilityState={{ selected: aktif }}
                style={{ paddingHorizontal: 10, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: aktif ? C.primary : C.bg }}>
                <Text style={{ fontFamily: F.semibold, fontSize: 11, color: aktif ? C.text : C.muted }}>{v.chip}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View onLayout={(e) => setLebar(Math.floor(e.nativeEvent.layout.width))}>{isi}</View>
      {label.length ? (
        <View style={[s.row, { justifyContent: 'space-between', marginTop: 10 }]}>
          {label.map((x, i) => (
            <Text key={i} style={[s.small, { fontSize: 10 }]}>{i === 0 || i === label.length - 1 ? `${x} bln` : x}</Text>
          ))}
        </View>
      ) : null}
      {data.length >= 2 ? (
        <View style={[s.row, { gap: 6, marginTop: 10 }]}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: WARNA_GARIS }} />
          <Text style={s.small}>{mt.judul} {nama} ({mt.satuan})</Text>
        </View>
      ) : null}
    </Card>
  );
}

// Pesan kalau anak tidak bisa dibuka, sesuai peran
function pesanAnakError(e, role) {
  if (e?.status === 404 && role === 'dokter') {
    return 'Data anak ini belum bisa kamu lihat. Dokter hanya bisa melihat anak dari pesanan home service yang sudah kamu terima atau konsultasi yang kamu tangani.';
  }
  return pesanUntukPengguna(e);
}

// Detail anak. Orang tua bisa mengubah; dokter hanya membaca (pengukuran, status gizi, riwayat jajan).
export function AnakDetailScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  const hanyaBaca = role !== 'orang_tua';
  const awal = route.params.child;
  const { muat: muatRingkasan } = useRingkasan();
  const [bagian, setBagian] = useState(route.params.bagian || 'tumbuh'); // tumbuh | jajan
  const [pilihWarna, setPilihWarna] = useState(false);
  const { temaUntuk } = useAnak();
  const fn = useCallback(async () => {
    try {
      const [anak, ukur, links] = await Promise.all([
        Api.getChild(auth.token, awal.id),
        Api.getMeasurements(auth.token, awal.id),
        // Pengajuan faskes hanya untuk orang tua; kalau gagal dimuat, kartu Faskes memakai data anak saja
        role === 'orang_tua' ? Api.getFacilityLinks(auth.token, { childId: awal.id }).catch(() => []) : Promise.resolve([]),
      ]);
      return { anak, ukur, links };
    } catch (e) {
      throw new ErrorRamah(pesanAnakError(e, role), { status: e.status });
    }
  }, [auth.token, awal.id, role]);
  const { data, error, refreshing, reload } = useFocusLoad(fn);
  const child = data?.anak || awal;

  function hapus() {
    Alert.alert('Hapus profil anak?', `Data ${child.name} dan semua riwayat pengukurannya akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          try {
            await Api.deleteChild(auth.token, child.id);
            navigation.goBack();
          } catch (e) {
            Alert.alert('Gagal menghapus', pesanUntukPengguna(e));
          }
        },
      },
    ]);
  }

  const back = <AppBar title="Profil Anak" onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const ukur = data.ukur;
  const terbaru = ukur[0];
  const tambah = () => navigation.navigate('TambahPengukuran', { child });
  const daftarUkur = bagian === 'tumbuh' ? ukur : [];

  return (
    <Screen>
      <FlatList
        contentContainerStyle={s.content}
        data={daftarUkur}
        keyExtractor={(m) => m.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            {back}
            <KartuAnak ukuran="sedang" child={child} m={terbaru}
              statKetiga={[String(ukur.length), 'Pengukuran']} onUbahWarna={hanyaBaca ? undefined : () => setPilihWarna(true)} />
            {pilihWarna ? <LembarWarna child={child} onTutup={() => setPilihWarna(false)} /> : null}
            {hanyaBaca ? <InfoBox tone="blue" text="Kamu melihat data anak ini dalam mode hanya-baca." /> : null}
            {terbaru && terbaru.perlu_periksa ? (
              <InfoBox tone="orange" icon="alert"
                text={`Hasil pengukuran terakhir ${child.name} ada yang di luar kategori normal. Periksakan ke posyandu, puskesmas, atau dokter.`}>
                {!hanyaBaca ? (
                  <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Fasilitas', params: { jenis: 'puskesmas' } })}>
                    <Text style={[s.link, { color: C.orange, marginTop: 6 }]}>Cari puskesmas</Text>
                  </Pressable>
                ) : null}
              </InfoBox>
            ) : null}
            {!hanyaBaca ? (
              <KartuFaskes token={auth.token} child={child} links={data.links} onBerubah={reload} onDilihat={muatRingkasan} />
            ) : null}
            {!hanyaBaca ? <AksiAnak child={child} navigation={navigation} /> : null}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              <Chip besar label="Pertumbuhan" active={bagian === 'tumbuh'} onPress={() => setBagian('tumbuh')} style={{ flex: 1 }} />
              <Chip besar label="Riwayat jajan" active={bagian === 'jajan'} onPress={() => setBagian('jajan')} style={{ flex: 1 }} />
            </View>
            {bagian === 'jajan' ? (
              <RiwayatJajan child={child} hanyaBaca={hanyaBaca} navigation={navigation} />
            ) : (
              <>
                {ukur.length ? <GrafikPertumbuhan items={ukur} nama={child.name} /> : null}
                {!hanyaBaca ? (
                  <KartuCatatLuarJadwal onPress={tambah} />
                ) : null}
                <Text style={[s.h2, { marginBottom: 14, marginTop: 6 }]}>Riwayat Pengukuran</Text>
              </>
            )}
          </View>
        )}
        ListEmptyComponent={bagian === 'tumbuh' ? (
          <Empty pose="ukur" text="Belum ada data pengukuran." />
        ) : null}
        ListFooterComponent={!hanyaBaca && bagian === 'tumbuh' ? (
          <View style={{ marginTop: 8, gap: 12 }}>
            <Button title="Ubah Profil Anak" variant="secondary" onPress={() => navigation.navigate('TambahAnak', { child })} />
            <Button title="Hapus Profil Anak" variant="danger" onPress={hapus} />
          </View>
        ) : null}
        renderItem={({ item }) => {
          const r = ringkasanStatus(item);
          return (
            <Card onPress={() => navigation.navigate('HasilPengukuran', { child, measurement: item })} style={[s.row, { gap: 14, padding: 12 }]}>
              <IconBox name="calendar" tone="orange" size={48} iconSize={22} radius={16} />
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{tglIndo(item.measured_at)}</Text>
                <Text style={[s.muted, { marginTop: 2 }]}>{koma(item.weight_kg)} kg · {koma(item.height_cm)} cm · {item.age_months} bln</Text>
              </View>
              {r ? <Chip label={r.label} tone={r.tone} style={{ alignSelf: 'center' }} /> : null}
            </Card>
          );
        }}
      />
    </Screen>
  );
}

// Menu cepat dari detail anak (orang tua): satu baris 4 menu, komponen yang sama dengan Beranda.
// Anak yang sedang dibuka otomatis terisi (utils/menu.js MENU_ANAK).
function AksiAnak({ child, navigation }) {
  const menu = MENU_ANAK.map((x) => ({ ...x, onPress: () => navigation.navigate(...tujuanMenu(x, child)) }));
  return <MenuGrid item={menu} />;
}

// ---------- Catat pengukuran ----------
export function TambahPengukuranScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  // Kalau ada "measurement", layar ini dipakai untuk mengubah pengukuran yang sudah ada.
  // jadwal (opsional): jadwal asal dari Detail Jadwal. Hanya jadwal wajib yang masih aktif yang dikirim
  // sebagai appointment (jadwal menjadi selesai_mandiri); selain itu pencatatan bebas tanpa appointment.
  // Petugas mencatat lewat jadwal yang sudah dikonfirmasi (sumber faskes, jadwal otomatis selesai).
  // Data anak untuk petugas hanya data dasar: usia_bulan menggantikan birth_date.
  const { child, measurement: lama, jadwal } = route.params;
  const petugas = role === 'petugas';
  const ubah = Boolean(lama);
  const appointmentId = ubah ? null : appointmentUntukUkur(jadwal, role);
  const [measuredAt, setMeasuredAt] = useState(ubah ? ymdKeDate(lama.measured_at) : awalHari());
  const [weight, setWeight] = useState(ubah ? koma(lama.weight_kg) : '');
  const [height, setHeight] = useState(ubah ? koma(lama.height_cm) : '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const bulan = child.birth_date ? bulanSejak(child.birth_date) : Number(child.usia_bulan) || 0;
  // Posisi ukur (kontrak 1.4.1): bawaan sesuai umur, bisa diganti orang tua
  const [posisi, setPosisi] = useState((ubah && lama.posisi_ukur) || posisiBawaan(bulan));
  const catatanBedaPosisi = catatanPosisi(posisi, bulan);

  function validate() {
    const e = {};
    const ymd = measuredAt ? ymdLokal(measuredAt) : '';
    if (!ymd) e.measuredAt = 'Pilih tanggal pengukuran.';
    else if (ymd > ymdLokal()) e.measuredAt = 'Tanggal tidak boleh setelah hari ini.';
    else if (child.birth_date && ymd < tgl(child.birth_date)) e.measuredAt = 'Tanggal tidak boleh sebelum tanggal lahir anak.';
    const w = angka(weight);
    if (!weight) e.weight = 'Berat badan wajib diisi.';
    else if (isNaN(w) || w < BATAS.BERAT_MIN || w > BATAS.BERAT_MAKS) {
      e.weight = `Berat harus ${BATAS.BERAT_MIN}-${BATAS.BERAT_MAKS} kg.`;
    }
    const h = angka(height);
    if (!height) e.height = 'Tinggi badan wajib diisi.';
    else if (isNaN(h) || h <= 0) e.height = 'Tinggi harus angka lebih dari 0.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const isi = { measuredAt: ymdLokal(measuredAt), weightKg: angka(weight), heightCm: angka(height), posisiUkur: posisi };
      const hasil = ubah
        ? await Api.updateMeasurement(auth.token, lama.id, isi)
        : await Api.createMeasurement(auth.token, { childId: child.id, ...isi, appointmentId });
      if (petugas) {
        // Kembali ke Detail Jadwal (dimuat ulang saat fokus, statusnya menjadi selesai)
        Alert.alert('Pengukuran tersimpan', `Hasil ${child.name} tercatat dan jadwal ditandai selesai.`);
        navigation.goBack();
        return;
      }
      // baru: hanya pengukuran baru yang dirayakan (bukan hasil ubah)
      navigation.replace('HasilPengukuran', { child, measurement: hasil, baru: !ubah });
    } catch (e) {
      if (e.fields) {
        const f = e.fields;
        setErrors({ measuredAt: f.measured_at, weight: f.weight_kg, height: f.height_cm, posisi: f.posisi_ukur });
        if (f.appointment) setServerError(f.appointment);
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const Poin = ({ teks }) => (
    <View style={[s.row, { gap: 10, marginTop: 10 }]}>
      <Icon name="check" size={20} color={C.green} />
      <Text style={[s.muted, { flex: 1, fontSize: 13 }]}>{teks}</Text>
    </View>
  );

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <AppBar title={ubah ? 'Ubah Pengukuran' : 'Catat Pengukuran'} onBack={() => navigation.goBack()} />
        <Card style={[s.row, { gap: 12, marginBottom: 20, padding: 12 }]}>
          <Avatar name={child.name} size={44} tone="green" />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{child.name}</Text>
            <Text style={s.muted}>{jenisKelamin(child.sex)} · {usiaBulanTeks(bulan)}</Text>
          </View>
        </Card>
        {appointmentId ? (
          <InfoBox tone="green" icon="calendar"
            text={petugas
              ? 'Hasil ini dicatat sebagai pemeriksaan di faskes, lalu jadwalnya otomatis selesai.'
              : 'Hasil ini dicatat sebagai ukur mandiri untuk jadwal wajib, jadi jadwalnya ikut terpenuhi.'} />
        ) : null}
        <KolomWaktu label="Tanggal pengukuran" mode="date" value={measuredAt} onChange={setMeasuredAt} error={errors.measuredAt}
          minimumDate={child.birth_date ? ymdKeDate(child.birth_date) : undefined} maximumDate={new Date()} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field style={{ flex: 1 }} label="Berat badan (kg)" icon="scale" value={weight} onChangeText={setWeight}
            error={errors.weight} placeholder="contoh 11,2" keyboardType="decimal-pad" />
          <Field style={{ flex: 1 }} label={labelTinggi(posisi)} icon="ruler" value={height}
            onChangeText={setHeight} error={errors.height} placeholder="contoh 86" keyboardType="decimal-pad" />
        </View>
        <Text style={s.label}>Posisi ukur</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: errors.posisi ? 4 : 12 }} accessibilityRole="radiogroup">
          {POSISI_UKUR.map(([k, label]) => (
            <Chip key={k} besar label={label} active={posisi === k} onPress={() => setPosisi(k)} style={{ flex: 1 }} />
          ))}
        </View>
        {errors.posisi ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{errors.posisi}</Text> : null}
        <InfoBox tone={catatanBedaPosisi ? 'orange' : 'blue'} icon="info"
          text={catatanBedaPosisi || (posisi === 'berbaring'
            ? 'Anak di bawah 2 tahun diukur panjang badannya dengan posisi berbaring.'
            : 'Anak 2 tahun ke atas diukur tinggi badannya dengan posisi berdiri.')} />
        <Card style={{ padding: 18, marginBottom: 12 }}>
          <Text style={s.h3}>Yang dihitung otomatis</Text>
          <Poin teks="Usia saat pengukuran (bulan)" />
          <Poin teks="Z-score BB/U dan TB/U (anak 0-5 tahun)" />
          <Poin teks="IMT dan status IMT/U, serta TB/U (anak di atas 5 sampai 18 tahun)" />
        </Card>
        <View style={[s.row, { justifyContent: 'flex-end', gap: 6, marginBottom: 18 }]}>
          <Bubble text="Aku bantu hitung! ✨" />
          <Maskot pose="berpikir" size={64} />
        </View>
        {serverError ? <Text style={[s.error, { marginTop: 0, marginBottom: 12 }]}>{serverError}</Text> : null}
        <Button title={ubah ? 'Simpan Perubahan' : 'Hitung Status Gizi'} onPress={submit} loading={loading} />
        <Text style={[s.small, { textAlign: 'center', marginTop: 14 }]}>
          Dihitung dengan standar WHO dan Permenkes No. 2 Tahun 2020.
        </Text>
      </ScrollView>
    </Screen>
  );
}

// ---------- Hasil pengukuran ----------
// Warna bilah indikator (frame 07 Hasil Pengukuran)
const BILAH = { merah: '#FF7B6E', oranye: '#FFC08A', hijau: '#7BD6A1', kuning: '#FFD470' };

// Kategori Permenkes 2/2020. Rentang z dipakai untuk posisi penanda di bilah warna.
const SKALA = {
  bb_u: {
    judul: 'Berat badan menurut umur', kode: 'BB/U',
    seg: [[-Infinity, -3, 'Sgt kurang', 'merah'], [-3, -2, 'Kurang', 'oranye'], [-2, 1, 'Normal', 'hijau', 2], [1, Infinity, 'Risiko lebih', 'kuning']],
  },
  tb_u: {
    judul: 'Tinggi badan menurut umur', kode: 'TB/U',
    seg: [[-Infinity, -3, 'Sgt pendek', 'merah'], [-3, -2, 'Pendek', 'oranye'], [-2, 3, 'Normal', 'hijau', 2], [3, Infinity, 'Tinggi', 'kuning']],
  },
  imt_u: {
    judul: 'IMT menurut umur', kode: 'IMT/U',
    seg: [[-Infinity, -3, 'Gizi buruk', 'merah'], [-3, -2, 'Kurang', 'oranye'], [-2, 1, 'Baik', 'hijau', 2], [1, 2, 'Lebih', 'kuning'], [2, Infinity, 'Obesitas', 'merah']],
  },
};

// Posisi penanda (0-1) di sepanjang bilah: tiap segmen selebar bobotnya,
// segmen paling luar mewakili 1 SD di luar batasnya.
function posisiZ(z, seg) {
  const total = seg.reduce((a, x) => a + (x[4] || 1), 0);
  let awal = 0;
  for (let i = 0; i < seg.length; i++) {
    let [lo, hi] = seg[i];
    const bobot = seg[i][4] || 1;
    if (lo === -Infinity) lo = hi - 1;
    if (hi === Infinity) hi = lo + 1;
    const terakhir = i === seg.length - 1;
    if (z < seg[i][1] || terakhir) {
      const f = Math.min(1, Math.max(0, (z - lo) / (hi - lo)));
      return (awal + f * bobot) / total;
    }
    awal += bobot;
  }
  return 1;
}

function KartuIndikator({ jenis, z, status }) {
  const sk = SKALA[jenis];
  const ada = z !== null && z !== undefined && status;
  const pos = ada ? posisiZ(z, sk.seg) : null;
  return (
    <Card style={{ padding: 18 }}>
      <View style={[s.row, { justifyContent: 'space-between', gap: 8 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{sk.judul}</Text>
          <Text style={s.muted}>{sk.kode} · z-score {ada ? koma(z, 2) : '-'}</Text>
        </View>
        {ada ? <Chip label={kapital(status)} tone={nadaStatus(status)} /> : null}
      </View>
      {ada ? (
        <>
          <View style={{ height: 20, justifyContent: 'center', marginTop: 12 }}>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {sk.seg.map((x, i) => (
                <View key={i} style={{ flex: x[4] || 1, height: 10, borderRadius: 5, backgroundColor: BILAH[x[3]] }} />
              ))}
            </View>
            <View style={{
              position: 'absolute', left: `${pos * 100}%`, marginLeft: -10, width: 20, height: 20, borderRadius: 10,
              backgroundColor: C.white, borderWidth: 3, borderColor: C.text,
            }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }}>
            {sk.seg.map((x, i) => (
              <Text key={i} style={[s.small, { flex: x[4] || 1, fontSize: 10, textAlign: 'center' }]}>{x[2]}</Text>
            ))}
          </View>
        </>
      ) : (
        <Text style={[s.muted, { marginTop: 8 }]}>Belum dihitung untuk pengukuran ini.</Text>
      )}
    </Card>
  );
}

export function HasilPengukuranScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  const hanyaBaca = role !== 'orang_tua';
  const { child, measurement: m, baru } = route.params;
  const remaja = m.kelompok_usia === 'anak_remaja';
  const periksa = !!m.perlu_periksa;
  // Perayaan hanya untuk pengukuran baru dengan semua status normal; kalau tidak normal, pesan tenang saja
  const rayakan = Boolean(baru) && !periksa && !hanyaBaca;
  const koreksi = infoKoreksi(m);
  const namaDepan = String(child.name || '').split(/\s+/)[0];
  const [menghapus, setMenghapus] = useState(false);

  // Form ubah menggantikan layar ini, jadi setelah disimpan riwayat tidak menumpuk
  const ubah = () => navigation.replace('TambahPengukuran', { child, measurement: m });

  function hapus() {
    Alert.alert('Hapus pengukuran?', `Pengukuran ${tglIndo(m.measured_at)} (${koma(m.weight_kg)} kg, ${koma(m.height_cm)} cm) akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          setMenghapus(true);
          try {
            await Api.deleteMeasurement(auth.token, m.id);
            navigation.goBack();
          } catch (e) {
            setMenghapus(false);
            Alert.alert('Gagal menghapus', pesanUntukPengguna(e));
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <AppBar title="Hasil Pengukuran" onBack={() => navigation.goBack()} />
        <View style={{
          backgroundColor: periksa ? C.orangeLight : C.primaryLight, borderRadius: 28, paddingVertical: 20, paddingHorizontal: 20,
          alignItems: 'center', marginBottom: 16, overflow: 'hidden',
        }}>
          {periksa ? null : (
            <>
              <Dekor nama="bintang-oranye" width={18} height={18} style={{ left: 88, top: 40 }} />
              <Dekor nama="bintang-pink" width={14} height={14} style={{ right: 80, top: 70 }} />
              <Dekor nama="bintang-hijau" width={12} height={12} style={{ right: 40, top: 30 }} />
              <View style={{ position: 'absolute', left: 36, top: 22, width: 10, height: 5, borderRadius: 3, backgroundColor: '#FF9AA8', transform: [{ rotate: '20deg' }] }} />
              <View style={{ position: 'absolute', right: 40, top: 16, width: 10, height: 5, borderRadius: 3, backgroundColor: '#FF7B6E', transform: [{ rotate: '-30deg' }] }} />
              <View style={{ position: 'absolute', left: 40, top: 92, width: 10, height: 5, borderRadius: 3, backgroundColor: '#7EDBA4', transform: [{ rotate: '10deg' }] }} />
              <View style={{ position: 'absolute', right: 52, top: 150, width: 10, height: 5, borderRadius: 3, backgroundColor: '#FFB938', transform: [{ rotate: '-15deg' }] }} />
              <View style={{ position: 'absolute', left: 62, top: 150, width: 10, height: 5, borderRadius: 3, backgroundColor: '#3B82E0', transform: [{ rotate: '-40deg' }] }} />
            </>
          )}
          <Maskot pose={periksa ? 'berpikir' : 'senang'} size={100} />
          <Text style={{ fontFamily: F.judul, fontSize: 20, lineHeight: 26, color: C.text, textAlign: 'center', marginTop: 8 }}>
            {periksa ? `Yuk periksakan ${namaDepan}` : `Yeay! ${namaDepan} tumbuh sesuai standar 🎉`}
          </Text>
          <Text style={[s.muted, { textAlign: 'center', marginTop: 6 }]}>
            Diukur {tglIndo(m.measured_at)} · usia {usiaBulanTeks(m.age_months)}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, alignSelf: 'stretch' }}>
            <View style={[s.stat, { backgroundColor: C.white }]}>
              <Text style={s.statValue}>{koma(m.weight_kg)} kg</Text>
              <Text style={s.statLabel}>Berat</Text>
            </View>
            <View style={[s.stat, { backgroundColor: C.white }]}>
              {/* Kontrak 1.4.1: tinggi terkoreksi posisi ukur (dipakai server untuk TB/U dan IMT) */}
              <Text style={s.statValue}>{koma(koreksi ? koreksi.tinggi : m.height_cm)} cm</Text>
              <Text style={s.statLabel}>{koreksi ? 'Tinggi terkoreksi' : 'Tinggi'}</Text>
            </View>
            {remaja ? (
              <View style={[s.stat, { backgroundColor: C.white }]}>
                <Text style={s.statValue}>{m.imt > 0 ? koma(m.imt, 1) : '-'}</Text>
                <Text style={s.statLabel}>IMT (kg/m²)</Text>
              </View>
            ) : null}
          </View>
          {koreksi ? (
            <Text style={[s.small, { textAlign: 'center', marginTop: 8 }]}>
              {koreksi.catatan}. Hasil ukur asli {koma(m.height_cm)} cm.
            </Text>
          ) : null}
        </View>
        {indikatorUntuk(m).map((k) => (
          <KartuIndikator key={k} jenis={k} z={m[`z_${k}`]} status={m[`status_${k}`]} />
        ))}
        {periksa ? (
          <InfoBox tone="orange" icon="info"
            text="Tidak perlu panik. Ada hasil yang berada di luar kategori normal, jadi sebaiknya anak diperiksa di posyandu, puskesmas, atau dokter supaya tenaga kesehatan bisa menilai lebih lanjut." />
        ) : (
          <InfoBox tone="blue" text="Ukur lagi bulan depan di posyandu atau puskesmas, supaya grafiknya tetap terpantau." />
        )}
        <Button title="Kembali ke Profil Anak" onPress={() => navigation.goBack()} />
        {!hanyaBaca ? (
          <Button title="Cari Fasilitas Kesehatan" variant="secondary" style={{ marginTop: 12 }}
            onPress={() => navigation.navigate('Tabs', { screen: 'Fasilitas', params: { jenis: 'puskesmas' } })} />
        ) : null}

        {!hanyaBaca ? (
          <>
            <Text style={[s.muted, { textAlign: 'center', marginTop: 24, marginBottom: 10 }]}>Salah input?</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button title="Ubah" variant="secondary" onPress={ubah} disabled={menghapus} style={{ flex: 1 }} />
              <Button title="Hapus" variant="danger" onPress={hapus} loading={menghapus} style={{ flex: 1 }} />
            </View>
          </>
        ) : null}
      </ScrollView>
      <Perayaan tampil={rayakan} />
    </Screen>
  );
}
