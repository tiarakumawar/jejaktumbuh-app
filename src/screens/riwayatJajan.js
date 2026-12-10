// Bagian "Riwayat jajan" di detail anak: ringkasan gula, garam (natrium), dan lemak dari jajanan yang dicatat
// lewat CekJajan (Kelompok MandaBita). Angka ringkasan dari endpoint /snack-summary backend; grafik per hari
// dihitung di HP dari daftar catatan karena ringkasan tidak memuat angka per hari.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Line, Rect } from 'react-native-svg';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksTanggalServer, ymdKeDate, ymdLokal } from '../utils/waktu';
import {
  cekRentang, daftarSumber, jumlahZat, kelompokkanBatang, persenTampil, rentangPreset, totalPerHari, ZAT,
} from '../utils/jajan';
import { Icon } from '../components/icons';
import {
  Button, C, Card, Chip, Empty, ErrorBox, F, IconBox, InfoBox, Loading, NADA, s,
} from '../components/ui';
import { KolomWaktu } from '../components/pemilihWaktu';

// Angka dengan koma desimal, contoh 2.5 -> "2,5" (sama dengan koma() di anak.js; ditulis ulang supaya tidak saling import)
const koma = (x) => (x === null || x === undefined ? '-' : String(Math.round(Number(x) * 10) / 10).replace('.', ','));

export const LABEL_PERKIRAAN = 'Perkiraan dari jajanan yang dicatat, bukan seluruh asupan anak';
const WARNA_ZAT = { gula: '#FF9AA8', natrium: '#3B82E0', lemak: '#FFB938' };

// Nada warna untuk nutri-level dari CekJajan
export function nadaNutri(level) {
  const l = String(level || '').toUpperCase();
  if (l === 'A' || l === 'B') return 'green';
  if (l === 'C') return 'orange';
  if (l === 'D' || l === 'E') return 'red';
  return 'primary';
}

const tglPendek = (ymd) => {
  const d = ymdKeDate(ymd);
  return d ? `${d.getDate()}/${d.getMonth() + 1}` : '';
};

function KartuZat({ kode, r }) {
  const z = ZAT[kode];
  const persen = persenTampil(r);
  const batas = r?.batas_harian;
  const namaBatas = batas?.jenis === 'batas_atas' ? 'batas harian' : 'AKG harian';
  const nada = persen === null ? NADA.primary : persen >= 100 ? NADA.red : persen >= 50 ? NADA.orange : NADA.green;
  return (
    <Card style={{ padding: 16 }}>
      <View style={[s.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
        <Text style={s.h3}>{z.label}</Text>
        {persen !== null ? <Chip label={`${koma(persen)}% dari ${namaBatas}`} tone={persen >= 100 ? 'red' : persen >= 50 ? 'orange' : 'green'} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={s.stat}>
          <Text style={s.statValue}>{koma(r?.total ?? 0)} {z.satuan}</Text>
          <Text style={s.statLabel}>Total</Text>
        </View>
        <View style={s.stat}>
          <Text style={s.statValue}>{koma(r?.rata_rata_harian ?? 0)} {z.satuan}</Text>
          <Text style={s.statLabel}>Rata-rata per hari</Text>
        </View>
      </View>
      {persen !== null ? (
        <View style={{ marginTop: 10 }}>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: C.bg, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, persen)}%`, height: 10, borderRadius: 5, backgroundColor: nada.fg }} />
          </View>
          <Text style={[s.small, { marginTop: 4 }]}>{`Rata-rata per hari dibanding ${namaBatas} ${koma(batas.nilai)} ${z.satuan}`}</Text>
        </View>
      ) : (
        <Text style={[s.small, { marginTop: 8 }]}>Belum ada batas anjuran resmi untuk usia ini, jadi hanya angkanya yang ditampilkan.</Text>
      )}
      {r?.penyumbang_terbesar ? (
        <Text style={[s.small, { marginTop: 8 }]}>
          Penyumbang terbesar: <Text style={{ fontFamily: F.semibold, color: C.text }}>{r.penyumbang_terbesar.name}</Text>
          {` (${koma(r.penyumbang_terbesar.jumlah)} ${z.satuan}, ${koma(r.penyumbang_terbesar.persen_dari_total)}% dari total)`}
        </Text>
      ) : null}
      {batas?.catatan ? <Text style={[s.small, { marginTop: 6, fontStyle: 'italic' }]}>{batas.catatan}</Text> : null}
    </Card>
  );
}

// Grafik batang per hari (atau per minggu untuk rentang panjang), dengan garis batas anjuran kalau ada
function GrafikJajan({ logs, from, to, ringkasan }) {
  const [zat, setZat] = useState('gula');
  const [lebar, setLebar] = useState(0);
  const { satuanWaktu, batang } = kelompokkanBatang(totalPerHari(logs, from, to, zat));
  const batas = satuanWaktu === 'hari' ? ringkasan?.zat?.[zat]?.batas_harian?.nilai : null;
  const T = 140;
  const maks = Math.max(1, ...batang.map((b) => b.nilai), batas || 0);
  const lebarBatang = lebar ? (lebar / batang.length) * 0.65 : 0;
  const yDari = (v) => T - (v / maks) * (T - 8);
  const labelTiap = Math.max(1, Math.ceil(batang.length / 6));

  return (
    <Card style={{ padding: 16 }}>
      <Text style={[s.h3, { marginBottom: 10 }]}>Grafik per {satuanWaktu}</Text>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {Object.entries(ZAT).map(([k, v]) => <Chip key={k} label={v.label} active={zat === k} onPress={() => setZat(k)} />)}
      </View>
      <View onLayout={(e) => setLebar(Math.floor(e.nativeEvent.layout.width))}>
        {lebar ? (
          <Svg width={lebar} height={T}>
            <Line x1={0} y1={T - 0.5} x2={lebar} y2={T - 0.5} stroke={C.border} strokeWidth={1} />
            {batang.map((b, i) => {
              const x = (i + 0.5) * (lebar / batang.length) - lebarBatang / 2;
              const y = yDari(b.nilai);
              return <Rect key={b.tanggal} x={x} y={y} width={lebarBatang} height={Math.max(0, T - y)} rx={Math.min(4, lebarBatang / 2)} fill={WARNA_ZAT[zat]} />;
            })}
            {batas ? <Line x1={0} y1={yDari(batas)} x2={lebar} y2={yDari(batas)} stroke={C.danger} strokeWidth={1.5} strokeDasharray="6 4" /> : null}
          </Svg>
        ) : null}
      </View>
      <View style={[s.row, { justifyContent: 'space-between', marginTop: 6 }]}>
        {batang.filter((_, i) => i % labelTiap === 0 || i === batang.length - 1).map((b) => (
          <Text key={b.tanggal} style={[s.small, { fontSize: 10 }]}>{tglPendek(b.tanggal)}</Text>
        ))}
      </View>
      <Text style={[s.small, { marginTop: 8 }]}>
        {`${ZAT[zat].label} per ${satuanWaktu} (${ZAT[zat].satuan})`}
        {batas ? `. Garis putus-putus: batas anjuran harian ${koma(batas)} ${ZAT[zat].satuan}.` : ''}
      </Text>
    </Card>
  );
}

function KartuCatatan({ log, hanyaBaca, onHapus }) {
  return (
    <Card style={{ padding: 14 }}>
      <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
        <IconBox name="cookie" tone="orange" size={42} iconSize={20} radius={14} />
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{log.name}</Text>
          <Text style={[s.small, { marginTop: 2 }]}>
            {teksTanggalServer(log.eaten_at)} · {koma(log.portions)} × {koma(log.serving_size)} {log.serving_unit}
          </Text>
          <Text style={[s.small, { marginTop: 2 }]}>
            {`Gula ${koma(jumlahZat(log, 'gula'))} g · Natrium ${koma(jumlahZat(log, 'natrium'))} mg · Lemak ${koma(jumlahZat(log, 'lemak'))} g`}
          </Text>
        </View>
        {log.nutri_level ? <Chip label={`Level ${log.nutri_level}`} tone={nadaNutri(log.nutri_level)} /> : null}
      </View>
      {!hanyaBaca ? (
        <Pressable onPress={onHapus} hitSlop={8} style={[s.row, { gap: 6, alignSelf: 'flex-end', marginTop: 8 }]}
          accessibilityRole="button" accessibilityLabel={`Hapus ${log.name}`}>
          <Icon name="trash" size={16} color={C.danger} />
          <Text style={[s.link, { color: C.danger }]}>Hapus</Text>
        </Pressable>
      ) : null}
    </Card>
  );
}

export function RiwayatJajan({ child, hanyaBaca, navigation }) {
  const { auth } = useAuth();
  const [pilihan, setPilihan] = useState('7'); // 7 | 30 | pilih
  const [dari, setDari] = useState(null);
  const [sampai, setSampai] = useState(null);
  const [rentang, setRentang] = useState(() => rentangPreset(7, ymdLokal()));
  const [errRentang, setErrRentang] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const muat = useCallback(async () => {
    setError('');
    try {
      const [ringkasan, logs] = await Promise.all([
        Api.getSnackSummary(auth.token, child.id, rentang),
        Api.getSnackLogs(auth.token, child.id, rentang),
      ]);
      setData({ ringkasan, logs, kunci: `${rentang.from}_${rentang.to}` });
    } catch (e) {
      setError(pesanUntukPengguna(e));
    }
  }, [auth.token, child.id, rentang]);
  useFocusEffect(useCallback(() => { muat(); }, [muat]));

  function pilihPreset(k) {
    setPilihan(k);
    setErrRentang('');
    if (k !== 'pilih') setRentang(rentangPreset(Number(k), ymdLokal()));
  }

  // Rentang pilih tanggal diterapkan begitu kedua tanggal valid
  useEffect(() => {
    if (pilihan !== 'pilih' || !dari || !sampai) return;
    const f = ymdLokal(dari);
    const t = ymdLokal(sampai);
    const salah = cekRentang(f, t, ymdLokal());
    setErrRentang(salah || '');
    if (!salah) setRentang({ from: f, to: t });
  }, [pilihan, dari, sampai]);

  function hapus(log) {
    Alert.alert('Hapus catatan jajan?', `${log.name} (${teksTanggalServer(log.eaten_at)}) akan dihapus dari riwayat.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus', style: 'destructive',
        onPress: async () => {
          try {
            await Api.deleteSnackLog(auth.token, log.id);
            muat();
          } catch (e) {
            Alert.alert('Gagal menghapus', pesanUntukPengguna(e));
          }
        },
      },
    ]);
  }

  const r = data?.ringkasan;
  const sumber = daftarSumber(r);
  const memuatUlang = data && data.kunci !== `${rentang.from}_${rentang.to}`;

  let isi;
  if (error && !data) isi = <View style={{ minHeight: 220 }}><ErrorBox message={error} onRetry={muat} /></View>;
  else if (!data) isi = <View style={{ height: 160 }}><Loading /></View>;
  else if (!r?.jumlah_jajanan) {
    isi = (
      <Empty icon="cookie" text="Belum ada jajanan yang dicatat pada rentang ini."
        action={hanyaBaca ? undefined : 'Cek dan Catat Jajanan'} onAction={() => navigation.navigate('CekJajan', { child })} />
    );
  } else {
    isi = (
      <View style={memuatUlang ? { opacity: 0.5 } : null}>
        <Text style={[s.muted, { marginBottom: 12 }]}>
          {`${teksTanggalServer(r.rentang?.from)} sampai ${teksTanggalServer(r.rentang?.to)} (${r.rentang?.jumlah_hari} hari) · ${r.jumlah_jajanan} jajanan, ${koma(r.jumlah_porsi)} porsi`}
          {r.kelompok_usia ? ` · kelompok usia ${r.kelompok_usia}` : ''}
        </Text>
        {Object.keys(ZAT).map((k) => <KartuZat key={k} kode={k} r={r.zat?.[k]} />)}
        <GrafikJajan logs={data.logs} from={r.rentang?.from || rentang.from} to={r.rentang?.to || rentang.to} ringkasan={r} />
        {r.rekomendasi?.length ? (
          <Card style={{ padding: 16 }}>
            <Text style={[s.h3, { marginBottom: 8 }]}>Rekomendasi</Text>
            {r.rekomendasi.map((t, i) => (
              <View key={i} style={[s.row, { gap: 8, alignItems: 'flex-start', marginTop: i ? 6 : 0 }]}>
                <Icon name="check" size={16} color={C.green} />
                <Text style={[s.body, { flex: 1, fontSize: 13, lineHeight: 19 }]}>{t}</Text>
              </View>
            ))}
          </Card>
        ) : null}
        <Card style={{ padding: 16 }}>
          <Text style={[s.h3, { marginBottom: 6 }]}>Sumber batas anjuran</Text>
          {sumber.length ? sumber.map((sb) => (
            <Pressable key={sb.kode} disabled={!sb.url} onPress={() => Linking.openURL(sb.url)} style={{ marginTop: 4 }}>
              <Text style={{ fontFamily: F.semibold, fontSize: 13, lineHeight: 19, color: C.text }}>
                {sb.judul || sb.kode}{sb.tahun ? ` (${sb.tahun})` : ''}
              </Text>
              {sb.url ? <Text style={[s.link, { fontSize: 11, fontFamily: F.regular }]} numberOfLines={1}>{sb.url}</Text> : null}
            </Pressable>
          )) : <Text style={s.small}>Tidak ada batas anjuran untuk usia ini.</Text>}
          <Text style={[s.small, { marginTop: 8 }]}>Sumber data jajanan: {r.sumber_data || 'CekJajan (MandaBita)'}</Text>
        </Card>
        <Text style={[s.h2, { marginBottom: 12, marginTop: 6 }]}>Daftar jajanan</Text>
        {data.logs.map((log) => <KartuCatatan key={log.id} log={log} hanyaBaca={hanyaBaca} onHapus={() => hapus(log)} />)}
      </View>
    );
  }

  return (
    <View>
      <InfoBox tone="yellow" icon="info">
        <Text style={[s.infoText, { fontFamily: F.semibold, color: C.infoText }]}>{LABEL_PERKIRAAN}.</Text>
        {r?.label ? <Text style={[s.infoText, { color: C.infoText, marginTop: 4 }]}>{r.label}</Text> : null}
      </InfoBox>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <Chip label="7 hari" active={pilihan === '7'} onPress={() => pilihPreset('7')} />
        <Chip label="30 hari" active={pilihan === '30'} onPress={() => pilihPreset('30')} />
        <Chip label="Pilih tanggal" active={pilihan === 'pilih'} onPress={() => pilihPreset('pilih')} />
      </View>
      {pilihan === 'pilih' ? (
        <View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <KolomWaktu style={{ flex: 1 }} label="Dari" mode="date" value={dari} onChange={setDari} maximumDate={new Date()} />
            <KolomWaktu style={{ flex: 1 }} label="Sampai" mode="date" value={sampai} onChange={setSampai} maximumDate={new Date()} />
          </View>
          {errRentang ? <Text style={[s.error, { marginTop: -8, marginBottom: 12 }]}>{errRentang}</Text> : null}
        </View>
      ) : null}
      {error && data ? <InfoBox tone="red" icon="alert" text={error} /> : null}
      {isi}
      {!hanyaBaca && r?.jumlah_jajanan ? (
        <Button title="Cek dan Catat Jajanan Lain" variant="secondary" onPress={() => navigation.navigate('CekJajan', { child })} style={{ marginTop: 4 }} />
      ) : null}
    </View>
  );
}
