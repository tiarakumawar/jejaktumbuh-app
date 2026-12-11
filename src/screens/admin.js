// Tab Verifikasi (admin, kontrak 1.5.0): akun dokter dan petugas per status (Menunggu, Ditolak, Aktif).
// Terima dengan konfirmasi; Tolak lewat lembar bawah dengan alasan wajib (maksimal 300 karakter).
// Akun yang ditolak bisa diterima ulang. Admin hanya melihat field yang dikirim GET /admin/akun.
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { useRingkasan } from '../context/RingkasanContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { MAKS_ALASAN, NAMA_PERAN_AKUN, aksiVerifikasi, susunVerifikasi, validasiAlasanTolak } from '../utils/admin';
import { teksWaktuServer } from '../utils/waktu';
import { Icon } from '../components/icons';
import { Avatar, Button, C, Card, Chip, Empty, ErrorBox, F, Loading, Screen, s, useIsiTab } from '../components/ui';
import { PilihBagian, useMuatFokus } from '../components/formulir';
import { LembarAksi } from '../components/lembarAksi';

const KOSONG = {
  menunggu_verifikasi: { teks: 'Tidak ada akun yang menunggu. Semua sudah diperiksa!', pose: 'ceria' },
  ditolak: { teks: 'Belum ada akun yang ditolak.', pose: 'halo' },
  aktif: { teks: 'Belum ada akun dokter atau petugas yang aktif.', pose: 'berpikir' },
};

function Baris({ icon, teks }) {
  if (!teks) return null;
  return (
    <View style={[s.row, { gap: 6, marginTop: 4, alignItems: 'flex-start' }]}>
      <View style={{ marginTop: 2 }}><Icon name={icon} size={14} color={C.muted} /></View>
      <Text style={[s.small, { flex: 1, color: '#4A4556' }]}>{teks}</Text>
    </View>
  );
}

function KartuAkun({ a, proses, onTerima, onTolak }) {
  const aksi = aksiVerifikasi(a);
  const dokter = a.role === 'dokter';
  return (
    <Card style={{ gap: 12 }}>
      <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
        <Avatar name={a.name || a.email} size={48} tone={dokter ? 'blue' : 'red'} />
        <View style={{ flex: 1 }}>
          <Text style={s.h3} numberOfLines={2}>{a.name || '-'}</Text>
          <Text style={[s.small, { color: '#4A4556' }]} numberOfLines={1} ellipsizeMode="middle">{a.email}</Text>
          <View style={[s.row, { gap: 6, marginTop: 6, flexWrap: 'wrap' }]}>
            <Chip label={NAMA_PERAN_AKUN[a.role] || a.role} tone={dokter ? 'blue' : 'green'} />
          </View>
          <Baris icon="clock" teks={a.tanggal_daftar ? `Daftar ${teksWaktuServer(a.tanggal_daftar)}` : ''} />
          {dokter ? (
            <>
              <Baris icon="heart" teks={a.spesialisasi ? `Spesialisasi: ${a.spesialisasi}` : 'Spesialisasi belum diisi'} />
              <Baris icon="map-pin" teks={a.tempat_praktik ? `Tempat praktik: ${a.tempat_praktik}` : 'Tempat praktik belum diisi'} />
            </>
          ) : (
            <Baris icon="puskesmas" teks={a.facility_name || (a.facility_id ? 'Nama faskes belum bisa dimuat' : 'Belum memilih faskes')} />
          )}
          {a.status_akun === 'ditolak' ? (
            <Text style={[s.small, { marginTop: 6, color: '#A8334A' }]}>
              {a.alasan_penolakan ? `Alasan ditolak: ${a.alasan_penolakan}` : 'Ditolak tanpa alasan.'}
            </Text>
          ) : null}
        </View>
      </View>
      {aksi.length ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {aksi.includes('tolak') ? (
            <Button title="Tolak" variant="danger" onPress={() => onTolak(a)} disabled={Boolean(proses)} style={{ flex: 1 }} />
          ) : null}
          <Button title={a.status_akun === 'ditolak' ? 'Terima ulang' : 'Terima'} onPress={() => onTerima(a)}
            loading={proses === a.id} disabled={Boolean(proses) && proses !== a.id} style={{ flex: 1 }} />
        </View>
      ) : null}
    </Card>
  );
}

export function VerifikasiScreen() {
  const isiTab = useIsiTab();
  const { auth } = useAuth();
  const { muat } = useRingkasan();
  const [bagian, setBagian] = useState('menunggu_verifikasi');
  const [tolak, setTolak] = useState(null);
  const [proses, setProses] = useState('');
  const fn = useCallback(() => Api.getAkunAdmin(auth.token), [auth.token]);
  const { data, error, refreshing, reload, muatDiam } = useMuatFokus(fn);
  const { daftar, pilihan } = susunVerifikasi(data, bagian);
  const kosong = KOSONG[bagian];

  // Sesudah mengubah status: muat ulang daftar dan angka badge
  const segarkanSemua = () => Promise.all([muatDiam(), muat()]);

  function terima(a) {
    const ulang = a.status_akun === 'ditolak';
    Alert.alert(ulang ? `Terima ulang ${a.name}?` : `Terima ${a.name}?`,
      `Akun ${NAMA_PERAN_AKUN[a.role]?.toLowerCase() || ''} ini akan aktif dan bisa memakai fitur perannya.`, [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Terima',
          onPress: async () => {
            setProses(a.id);
            try {
              await Api.verifikasiAkun(auth.token, a.id, { status: 'aktif' });
              await segarkanSemua();
            } catch (e) {
              Alert.alert('Gagal menerima akun', pesanUntukPengguna(e));
            } finally {
              setProses('');
            }
          },
        },
      ]);
  }

  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data ? daftar : []}
        keyExtractor={(a) => a.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { reload(); muat(); }} />}
        ListHeaderComponent={(
          <View>
            <Text style={[s.h1, { marginBottom: 4 }]}>Verifikasi</Text>
            <Text style={[s.muted, { marginBottom: 16 }]}>Periksa akun dokter dan petugas faskes sebelum mereka memakai fiturnya</Text>
            <PilihBagian pilihan={pilihan} value={bagian} onChange={setBagian} />
          </View>
        )}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading /> : <Empty pose={kosong.pose} text={kosong.teks} />}
        renderItem={({ item }) => <KartuAkun a={item} proses={proses} onTerima={terima} onTolak={setTolak} />}
        ListFooterComponent={data && daftar.length ? (
          <Text style={[s.small, { textAlign: 'center', marginTop: 4, fontFamily: F.regular }]}>
            {bagian === 'menunggu_verifikasi' ? 'Urut dari yang paling lama menunggu' : 'Urut dari yang terbaru mendaftar'}
          </Text>
        ) : null}
      />
      {tolak ? (
        <LembarAksi judul={`Tolak akun ${tolak.name}`} onTutup={() => setTolak(null)}
          keterangan="Alasan ini tampil di layar status akun pemiliknya."
          catatan={{ label: 'Alasan penolakan', placeholder: 'Contoh: nomor STR tidak bisa diverifikasi', maks: MAKS_ALASAN }}
          aksi={[{ kode: 'tolak', title: 'Tolak akun', variant: 'danger', wajibCatatan: true,
            pesanWajib: 'Tulis alasan penolakan supaya pemilik akun tahu apa yang perlu diperbaiki.' }]}
          validasi={(_, alasan) => validasiAlasanTolak(alasan)}
          onKirim={async (_, alasan) => {
            await Api.verifikasiAkun(auth.token, tolak.id, { status: 'ditolak', alasan });
            setTolak(null);
            await segarkanSemua();
          }} />
      ) : null}
    </Screen>
  );
}
