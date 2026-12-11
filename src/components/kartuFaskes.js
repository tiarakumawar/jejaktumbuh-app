// Kartu "Faskes" di Profil Anak (orang tua): hubungkan anak ke puskesmas atau faskes lewat /facility-links.
// Keadaan dihitung di utils/faskesAnak.js. Hubungan lama tetap berlaku sampai pengajuan baru diterima petugas.
import React, { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { ditolakBelumDilihat, keadaanFaskes } from '../utils/faskesAnak';
import { pesanUntukPengguna } from '../utils/pesanError';
import { LembarFasilitas } from './pilihFasilitas';
import { Badge, Button, C, Card, F, IconBox, NADA, s } from './ui';

function Lencana({ teks, nada }) {
  const n = NADA[nada];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: n.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginTop: 4 }}>
      <Text style={{ fontFamily: F.semibold, fontSize: 12, color: n.teks === C.danger ? '#A8334A' : n.teks }}>{teks}</Text>
    </View>
  );
}

function Baris({ icon, tone, label, nama, lencana, nada, badge }) {
  return (
    <View style={[s.row, { gap: 12 }]}>
      <View>
        <IconBox name={icon} tone={tone} size={44} iconSize={22} radius={14} />
        <Badge angka={badge} style={{ position: 'absolute', right: -8, top: -8 }} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.small}>{label}</Text>
        <Text style={s.h3} numberOfLines={2}>{nama}</Text>
        {lencana ? <Lencana teks={lencana} nada={nada} /> : null}
      </View>
    </View>
  );
}

// child: data anak terbaru. links: pengajuan anak itu. onBerubah: muat ulang Profil Anak.
// onDilihat: dipanggil setelah pengajuan ditolak ditandai sudah dilihat (hitung ulang badge).
export function KartuFaskes({ token, child, links, onBerubah, onDilihat }) {
  const k = keadaanFaskes(child, links);
  // Pengajuan ditolak yang belum dilihat: badge tetap tampil selama layar ini terbuka (memakai data saat dimuat),
  // lalu ditandai sudah dilihat di server (kontrak 1.5.0) supaya badge di tab dan Beranda berkurang.
  const belumDilihat = ditolakBelumDilihat((links || []).filter((l) => l.child === child?.id));
  const idBelum = belumDilihat.map((l) => l.id).join(',');
  useEffect(() => {
    if (!idBelum) return;
    Promise.all(idBelum.split(',').map((id) => Api.tandaiPengajuanDilihat(token, id).catch(() => null)))
      .then(() => onDilihat?.());
  }, [idBelum, token]); // onDilihat sengaja tidak ikut: cukup sekali per daftar pengajuan
  const [pilih, setPilih] = useState(false);
  const [proses, setProses] = useState('');

  async function jalankan(kode, fn, gagalJudul) {
    setProses(kode);
    try {
      await fn();
      onBerubah?.();
    } catch (e) {
      Alert.alert(gagalJudul, pesanUntukPengguna(e));
    } finally {
      setProses('');
    }
  }

  function ajukan(f) {
    setPilih(false);
    if (!f) return;
    if (f.id === k.terhubung?.id) {
      Alert.alert('Sudah terhubung', `${child.name} sudah terhubung ke ${f.name}.`);
      return;
    }
    const lanjut = () => jalankan('ajukan', () => Api.ajukanHubungFaskes(token, { childId: child.id, facilityId: f.id }), 'Pengajuan belum terkirim');
    if (k.terhubung || k.menunggu) {
      const pesan = [
        k.terhubung ? `${k.terhubung.name} tetap berlaku sampai ${f.name} menerima pengajuan.` : '',
        k.menunggu ? `Pengajuan ke ${k.menunggu.name} akan dibatalkan.` : '',
      ].filter(Boolean).join(' ');
      Alert.alert(`Ajukan ke ${f.name}?`, pesan, [{ text: 'Batal', style: 'cancel' }, { text: 'Ajukan', onPress: lanjut }]);
    } else lanjut();
  }

  function batalkan() {
    Alert.alert('Batalkan pengajuan?', `Pengajuan ke ${k.menunggu.name} akan dibatalkan.`, [
      { text: 'Tidak', style: 'cancel' },
      { text: 'Batalkan', style: 'destructive', onPress: () => jalankan('batal', () => Api.ubahHubungFaskes(token, k.menunggu.linkId, { status: 'dibatalkan' }), 'Gagal membatalkan') },
    ]);
  }

  function lepas() {
    Alert.alert(`Lepas dari ${k.terhubung.name}?`,
      `Jadwal pemeriksaan wajib ${child.name} yang akan datang di faskes ini ikut dibatalkan.`, [
        { text: 'Tidak', style: 'cancel' },
        { text: 'Lepas', style: 'destructive', onPress: () => jalankan('lepas', () => Api.ubahHubungFaskes(token, k.terhubung.linkId, { status: 'dilepas' }), 'Gagal melepas') },
      ]);
  }

  return (
    <Card style={{ gap: 12 }}>
      {k.terhubung ? (
        <Baris icon="puskesmas" tone="green" label="Faskes anak" nama={k.terhubung.name} lencana="Terhubung" nada="green" />
      ) : null}
      {k.menunggu ? (
        <Baris icon="clock" tone="orange" label={k.terhubung ? 'Pengajuan pindah faskes' : 'Pengajuan faskes'}
          nama={k.menunggu.name} lencana="Menunggu persetujuan petugas" nada="orange" />
      ) : null}
      {!k.terhubung && !k.menunggu ? (
        <Baris icon="puskesmas" tone="blue" label="Faskes anak" nama={k.ditolak ? k.ditolak.name : 'Belum terhubung ke faskes'}
          lencana={k.ditolak ? 'Pengajuan ditolak' : ''} nada="red" badge={belumDilihat.length} />
      ) : null}

      {k.ditolak ? (
        <Text style={[s.muted, { color: C.text }]}>
          {k.terhubung ? `Pengajuan ke ${k.ditolak.name} ditolak. ` : ''}
          {k.ditolak.alasan ? `Alasan: ${k.ditolak.alasan}` : 'Petugas tidak mencantumkan alasan.'}
        </Text>
      ) : null}
      {k.keadaan === 'belum' ? (
        <Text style={s.muted}>Hubungkan supaya jadwal pemeriksaan bulanan dibuat otomatis oleh faskes.</Text>
      ) : null}
      {k.keadaan === 'terhubung_menunggu' ? (
        <Text style={s.muted}>{k.terhubung.name} tetap berlaku sampai pengajuan baru diterima.</Text>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {k.menunggu ? (
          <Button title="Batalkan pengajuan" variant="secondary" onPress={batalkan} loading={proses === 'batal'} style={{ flex: 1 }} />
        ) : (
          <Button title={k.terhubung ? 'Ganti faskes' : k.ditolak ? 'Ajukan lagi' : 'Hubungkan'} variant={k.terhubung ? 'secondary' : 'primary'}
            onPress={() => setPilih(true)} loading={proses === 'ajukan'} style={{ flex: 1 }} />
        )}
        {k.terhubung && k.terhubung.linkId && !k.menunggu ? (
          <Button title="Lepas" variant="danger" onPress={lepas} loading={proses === 'lepas'} style={{ flex: 1 }} />
        ) : null}
      </View>
      {pilih ? <LembarFasilitas bolehKosong={false} terpilih={k.terhubung?.id} onTutup={() => setPilih(false)} onPilih={ajukan} /> : null}
    </Card>
  );
}
