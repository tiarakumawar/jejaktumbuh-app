// Pilih dokter (GET /doctors) dan pilih slot home service (GET /doctors/{id}/slots).
// Dipakai form Konsultasi dan Dokter ke Rumah: satu kolom di form, daftar dokter di lembar bawah.
// Daftar kosong atau slot habis: pesan ramah dengan maskot.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import {
  catatanTidakTersedia, indeksDokter, kelompokSlot, ketersediaan, teksBiayaDokter, urutkanDokter,
} from '../utils/dokter';
import { cari } from '../utils/fuzzySearch';
import { Icon } from './icons';
import { Button, C, Empty, F, SearchBar, s } from './ui';

// Muat sekali saat komponen tampil, dengan muat ulang manual
function useMuat(fn) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const muat = useCallback(async () => {
    setError('');
    try { setData(await fn()); } catch (e) { setError(pesanUntukPengguna(e)); }
  }, [fn]);
  useEffect(() => { setData(null); muat(); }, [muat]);
  return { data, error, muat };
}

function GagalMuat({ teks, onRetry }) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={[s.error, { marginTop: 0 }]}>{teks}</Text>
      <Button title="Coba lagi" variant="secondary" onPress={onRetry} style={{ marginTop: 8 }} />
    </View>
  );
}

// Badge ketersediaan konsultasi: hijau kalau tersedia sekarang, abu-abu kalau belum.
// Kontras teks: hijau 5,2 di atas hijau muda, abu-abu 5,8 di atas abu-abu muda.
const HIJAU_TEKS = '#1B6B45';
const ABU_TEKS = '#5C5768';
function BadgeTersedia({ dokter }) {
  const k = ketersediaan(dokter);
  const hijau = k.nada === 'tersedia';
  return (
    <View style={[s.row, { alignSelf: 'flex-start', gap: 4, marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
      backgroundColor: hijau ? C.greenLight : '#ECEAF0' }]}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: hijau ? HIJAU_TEKS : C.muted }} />
      <Text style={{ fontFamily: F.semibold, fontSize: 12, color: hijau ? HIJAU_TEKS : ABU_TEKS }}>{k.teks}</Text>
    </View>
  );
}

function BarisKecil({ icon, children }) {
  return (
    <View style={[s.row, { alignItems: 'flex-start', gap: 5, marginTop: 3 }]}>
      <View style={{ marginTop: 2 }}><Icon name={icon} size={13} color={C.muted} /></View>
      <Text style={[s.small, { flex: 1, lineHeight: 17 }]}>{children}</Text>
    </View>
  );
}

// Kartu dokter di lembar bawah: lingkaran pilih di kanan, di tengah secara vertikal
function KartuDokter({ dokter, dipilih, onPress, jenis }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: dipilih }}
      accessibilityLabel={`${dokter.name}, ${dokter.spesialisasi || 'dokter'}`}
      style={({ pressed }) => [s.row, {
        gap: 12, padding: 14, borderRadius: 18, borderWidth: 2, marginBottom: 10,
        borderColor: dipilih ? C.primary : C.border, backgroundColor: dipilih ? C.primaryLight : C.white,
      }, pressed && { opacity: 0.85 }]}>
      <View style={{ alignSelf: 'flex-start', width: 44, height: 44, borderRadius: 22, backgroundColor: C.greenLight, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="user" size={22} color={C.greenText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.h3}>{dokter.name}</Text>
        {dokter.spesialisasi ? <Text style={[s.small, { marginTop: 1 }]}>{dokter.spesialisasi}</Text> : null}
        {dokter.tempat_praktik ? <BarisKecil icon="puskesmas">{dokter.tempat_praktik}</BarisKecil> : null}
        {dokter.area_layanan ? <BarisKecil icon="map-pin">Area layanan: {dokter.area_layanan}</BarisKecil> : null}
        <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.text, marginTop: 4 }}>{teksBiayaDokter(dokter, jenis)}</Text>
        {jenis === 'konsultasi' ? <BadgeTersedia dokter={dokter} /> : null}
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: dipilih ? C.text : C.muted, alignItems: 'center', justifyContent: 'center' }}>
        {dipilih ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.text }} /> : null}
      </View>
    </Pressable>
  );
}

// Lembar bawah: kolom cari nama dan daftar semua dokter yang bisa digulir
function LembarDokter({ jenis, data, gagal, muat, terpilih, onPilih, onTutup }) {
  const [kata, setKata] = useState('');
  const urut = useMemo(() => urutkanDokter(data, jenis), [data, jenis]);
  const indeks = useMemo(() => indeksDokter(urut), [urut]);
  const hasil = useMemo(() => cari(indeks, kata).hasil, [indeks, kata]);
  const kosong = jenis === 'home_service'
    ? 'Belum ada dokter yang menerima kunjungan ke rumah saat ini. Coba lagi nanti, atau periksakan anak ke puskesmas terdekat.'
    : 'Belum ada dokter yang menerima konsultasi saat ini. Coba lagi nanti, atau tanyakan langsung ke puskesmas terdekat.';
  let isi;
  if (gagal && !data) isi = <GagalMuat teks={gagal} onRetry={muat} />;
  else if (!data) isi = <Text style={s.muted}>Memuat daftar dokter...</Text>;
  else if (!data.length) isi = <Empty pose="berpikir" text={kosong} />;
  else {
    isi = (
      <FlatList data={hasil} keyExtractor={(d) => d.id} keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Empty pose="berpikir" text={`Tidak ada dokter bernama "${kata.trim()}". Coba kata lain.`} />}
        renderItem={({ item }) => (
          <KartuDokter dokter={item} jenis={jenis} dipilih={terpilih?.id === item.id} onPress={() => onPilih(item)} />
        )} />
    );
  }
  return (
    <Modal animationType="slide" transparent visible onRequestClose={onTutup}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(43,42,53,0.35)' }}>
        <View style={{ height: '85%', backgroundColor: C.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 28 }}>
          <View style={[s.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
            <Text style={s.h2}>Pilih dokter</Text>
            <Pressable onPress={onTutup} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tutup">
              <Icon name="x" size={24} color={C.text} />
            </Pressable>
          </View>
          {data && data.length ? (
            <SearchBar placeholder="Cari nama dokter" value={kata} onChangeText={setKata} style={{ marginBottom: 12 }} />
          ) : null}
          <View style={{ flex: 1 }}>{isi}</View>
        </View>
      </View>
    </Modal>
  );
}

// Satu kolom "Pilih dokter" di form. Kosong: teks ajakan. Terpilih: kartu ringkas dan tulisan "Ganti".
// jenis: 'konsultasi' | 'home_service'. awalId: dokter yang langsung terpilih (dari layar lain).
export function PilihDokter({ jenis, value, onChange, awalId, error }) {
  const fn = useCallback(() => Api.getDoctors(jenis), [jenis]);
  const { data, error: gagal, muat } = useMuat(fn);
  const [buka, setBuka] = useState(false);

  // Dokter dari layar lain langsung terpilih setelah daftar dimuat
  useEffect(() => {
    if (!data || value || !awalId) return;
    const d = data.find((x) => x.id === awalId);
    if (d) onChange(d);
  }, [data, value, awalId, onChange]);

  const catatan = jenis === 'konsultasi' ? catatanTidakTersedia(value) : null;
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={s.label}>Pilih dokter</Text>
      <Pressable onPress={() => setBuka(true)} accessibilityRole="button"
        accessibilityLabel={value ? `Dokter: ${value.name}. Ketuk untuk ganti` : 'Pilih dokter'}
        style={({ pressed }) => [s.row, {
          gap: 12, minHeight: 56, padding: 12, borderRadius: 18, borderWidth: error ? 1.5 : 1,
          borderColor: error ? C.danger : value ? C.primary : C.border, backgroundColor: value ? C.primaryLight : C.white,
        }, pressed && { opacity: 0.8 }]}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: value ? C.white : C.greenLight, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="user" size={20} color={C.greenText} />
        </View>
        {value ? (
          <View style={{ flex: 1 }}>
            <Text style={s.h3} numberOfLines={1}>{value.name}</Text>
            <Text style={s.small} numberOfLines={1}>
              {[value.spesialisasi, teksBiayaDokter(value, jenis)].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ) : (
          <Text style={[s.body, { flex: 1, color: C.muted }]}>Ketuk untuk memilih dokter</Text>
        )}
        {value ? <Text style={[s.link, { color: C.text }]}>Ganti</Text> : <Icon name="chevron-right" size={18} color={C.muted} />}
      </Pressable>
      {awalId && data && data.length && !value && !data.some((x) => x.id === awalId) ? (
        <Text style={[s.small, { marginTop: 6 }]}>Dokter yang kamu buka sedang tidak menerima layanan ini. Pilih dokter lain.</Text>
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {catatan ? (
        <View style={[s.row, { alignItems: 'flex-start', gap: 6, marginTop: 8 }]}>
          <View style={{ marginTop: 2 }}><Icon name="info" size={14} color={C.infoText} /></View>
          <Text style={[s.small, { flex: 1, lineHeight: 17, color: C.infoText }]}>{catatan}</Text>
        </View>
      ) : null}
      {buka ? (
        <LembarDokter jenis={jenis} data={data} gagal={gagal} muat={muat} terpilih={value}
          onTutup={() => setBuka(false)} onPilih={(d) => { onChange(d); setBuka(false); }} />
      ) : null}
    </View>
  );
}

function ChipPilih({ atas, bawah, aktif, onPress, label }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: aktif }} accessibilityLabel={label}
      style={({ pressed }) => [{
        minWidth: 64, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 2, alignItems: 'center',
        borderColor: aktif ? C.primary : C.border, backgroundColor: aktif ? C.primary : C.white,
      }, pressed && { opacity: 0.85 }]}>
      {atas ? <Text style={{ fontFamily: F.medium, fontSize: 11, color: aktif ? C.text : C.muted }}>{atas}</Text> : null}
      <Text style={{ fontFamily: F.semibold, fontSize: 14, color: C.text }}>{bawah}</Text>
    </Pressable>
  );
}

// Slot dokter: chip tanggal lalu chip jam, semua dalam WIB. value = `mulai` slot (UTC) yang dikirim apa adanya.
// muatKe: ubah angka ini untuk memuat ulang slot (misalnya setelah slot direbut orang lain).
// Pilih tanggal dan jam dari slot. Bawaan: slot dokter (GET /doctors/{id}/slots).
// Untuk layanan faskes: muatSlot = () => Api.getServiceSlots(serviceId) dan kunci = serviceId.
// kecuali: waktu jadwal sekarang (saat pindah jadwal) supaya slot yang sama tidak bisa dipilih lagi.
export function PilihSlot({ dokter, muatSlot, kunci, teksPenuh, kecuali, value, onChange, error, muatKe = 0 }) {
  // muatKe ikut di dependensi supaya fungsi baru dibuat dan slot dimuat ulang
  const kunciMuat = kunci || dokter?.id;
  const fn = useCallback(() => (muatSlot ? muatSlot() : Api.getDoctorSlots(dokter.id)), [kunciMuat, muatKe]);
  const { data, error: gagal, muat } = useMuat(fn);
  const grup = useMemo(() => {
    const lewati = kecuali ? Date.parse(String(kecuali).replace(' ', 'T')) : NaN;
    const items = (data?.items || []).filter((x) => Date.parse(String(x.mulai).replace(' ', 'T')) !== lewati);
    return kelompokSlot(items);
  }, [data, kecuali]);
  const [tanggal, setTanggal] = useState(null);
  const aktif = grup.find((g) => g.tanggal === tanggal) || grup[0];

  // Slot terpilih yang hilang setelah muat ulang dilepas
  useEffect(() => {
    if (value && data && !grup.some((g) => g.slot.some((x) => x.mulai === value))) onChange(null);
  }, [grup, data, value, onChange]);

  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={[s.label, { marginBottom: 8 }]}>Pilih tanggal dan jam (WIB)</Text>
      {gagal && !data ? <GagalMuat teks={gagal} onRetry={muat} /> : null}
      {!data && !gagal ? <Text style={[s.muted, { marginBottom: 12 }]}>Memuat slot yang tersedia...</Text> : null}
      {data && !grup.length ? (
        <Empty pose="berpikir"
          text={teksPenuh || `Jadwal ${dokter.name} sedang penuh untuk dua minggu ke depan. Pilih dokter lain atau coba lagi besok.`} />
      ) : null}
      {grup.length ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
            {grup.map((g) => (
              <ChipPilih key={g.tanggal} atas={g.label.hari} bawah={g.label.tanggal} aktif={g.tanggal === aktif.tanggal}
                label={g.label.panjang} onPress={() => setTanggal(g.tanggal)} />
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 4 }}>
            {aktif.slot.map((x) => (
              <ChipPilih key={x.mulai} bawah={x.jam} aktif={value === x.mulai} label={`${aktif.label.panjang}, jam ${x.jam} WIB`}
                onPress={() => onChange(x.mulai)} />
            ))}
          </View>
        </>
      ) : null}
      {error ? <Text style={[s.error, { marginTop: 4, marginBottom: 8 }]}>{error}</Text> : null}
    </View>
  );
}
