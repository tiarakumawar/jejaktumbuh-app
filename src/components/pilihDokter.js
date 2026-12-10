// Pilih dokter (GET /doctors) dan pilih slot home service (GET /doctors/{id}/slots).
// Dipakai form Konsultasi dan Dokter ke Rumah. Daftar kosong atau slot habis: pesan ramah dengan maskot.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View, Pressable } from 'react-native';
import * as Api from '../services/ApiService';
import { pesanUntukPengguna } from '../utils/pesanError';
import { kelompokSlot, teksBiayaDokter } from '../utils/dokter';
import { Icon } from './icons';
import { Button, C, Empty, F, s } from './ui';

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

// Kartu dokter yang bisa dipilih (seperti tombol radio)
function KartuDokter({ dokter, dipilih, onPress, tampilBiaya }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: dipilih }}
      accessibilityLabel={`${dokter.name}, ${dokter.spesialisasi || 'dokter'}`}
      style={({ pressed }) => [s.row, {
        alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 18, borderWidth: 2, marginBottom: 10,
        borderColor: dipilih ? C.primary : C.border, backgroundColor: dipilih ? C.primaryLight : C.white,
      }, pressed && { opacity: 0.85 }]}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.greenLight, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="user" size={22} color={C.greenText} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.h3}>{dokter.name}</Text>
        {dokter.spesialisasi ? <Text style={[s.small, { marginTop: 2 }]}>{dokter.spesialisasi}</Text> : null}
        {dokter.area_layanan ? (
          <View style={[s.row, { gap: 4, marginTop: 4 }]}>
            <Icon name="map-pin" size={13} color={C.muted} />
            <Text style={[s.small, { flex: 1 }]}>Area layanan: {dokter.area_layanan}</Text>
          </View>
        ) : null}
        {tampilBiaya ? (
          <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.text, marginTop: 4 }}>{teksBiayaDokter(dokter)}</Text>
        ) : null}
      </View>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: dipilih ? C.text : C.muted, alignItems: 'center', justifyContent: 'center' }}>
        {dipilih ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: C.text }} /> : null}
      </View>
    </Pressable>
  );
}

// jenis: 'konsultasi' | 'home_service'. awalId: dokter yang langsung terpilih (dari layar lain).
export function PilihDokter({ jenis, value, onChange, awalId, error }) {
  const fn = useCallback(() => Api.getDoctors(jenis), [jenis]);
  const { data, error: gagal, muat } = useMuat(fn);
  const homeService = jenis === 'home_service';

  // Dokter dari layar lain langsung terpilih setelah daftar dimuat
  useEffect(() => {
    if (!data || value || !awalId) return;
    const d = data.find((x) => x.id === awalId);
    if (d) onChange(d);
  }, [data, value, awalId, onChange]);

  return (
    <View style={{ marginBottom: 8 }}>
      <Text style={[s.label, { marginBottom: 8 }]}>Pilih dokter</Text>
      {gagal && !data ? <GagalMuat teks={gagal} onRetry={muat} /> : null}
      {!data && !gagal ? <Text style={[s.muted, { marginBottom: 12 }]}>Memuat daftar dokter...</Text> : null}
      {data && !data.length ? (
        <Empty pose="berpikir"
          text={homeService
            ? 'Belum ada dokter yang menerima kunjungan ke rumah saat ini. Coba lagi nanti, atau periksakan anak ke puskesmas terdekat.'
            : 'Belum ada dokter yang menerima konsultasi saat ini. Coba lagi nanti, atau tanyakan langsung ke puskesmas terdekat.'} />
      ) : null}
      {(data || []).map((d) => (
        <KartuDokter key={d.id} dokter={d} dipilih={value?.id === d.id} tampilBiaya={homeService} onPress={() => onChange(d)} />
      ))}
      {awalId && data && data.length && !data.some((x) => x.id === awalId) ? (
        <Text style={[s.small, { marginBottom: 8 }]}>Dokter yang kamu buka sedang tidak menerima layanan ini. Pilih dokter lain.</Text>
      ) : null}
      {error ? <Text style={[s.error, { marginTop: 0, marginBottom: 8 }]}>{error}</Text> : null}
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
export function PilihSlot({ dokter, value, onChange, error, muatKe = 0 }) {
  // muatKe ikut di dependensi supaya fungsi baru dibuat dan slot dimuat ulang
  const fn = useCallback(() => Api.getDoctorSlots(dokter.id), [dokter.id, muatKe]);
  const { data, error: gagal, muat } = useMuat(fn);
  const grup = useMemo(() => kelompokSlot(data?.items), [data]);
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
      {!data && !gagal ? <Text style={[s.muted, { marginBottom: 12 }]}>Memuat jadwal dokter...</Text> : null}
      {data && !grup.length ? (
        <Empty pose="berpikir"
          text={`Jadwal ${dokter.name} sedang penuh untuk dua minggu ke depan. Pilih dokter lain atau coba lagi besok.`} />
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
