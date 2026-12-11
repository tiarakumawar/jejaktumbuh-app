// Layar untuk akun dokter: pesanan home service, konsultasi, dan pasien (anak yang terkait pesanan atau
// konsultasinya, hanya-baca). Dokter tidak melihat menu anak milik orang tua, jadwal puskesmas, atau tombol bayar.
import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { konsulBelumDibalas, konsulSudahDibalas } from '../utils/konsultasi';
import { BAGIAN_HOME_DOKTER, cocokHomeDokter } from '../utils/status';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/icons';
import { Avatar, C, Card, Empty, ErrorBox, Loading, Screen, s, useIsiTab } from '../components/ui';
import { PilihBagian, useMuatFokus } from '../components/formulir';
import { KartuHomeService } from './homeService';
import { KartuKonsultasi } from './konsultasi';
import { jenisKelamin, usiaTeks } from './anak';

function DaftarDokter({ judul, sub, pilihan, filter, setFilter, data, error, refreshing, reload, kosong, renderItem }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data || []}
        keyExtractor={(x) => x.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            <Text style={[s.h1, { marginBottom: 4 }]}>{judul}</Text>
            <Text style={[s.muted, { marginBottom: 16 }]}>{sub}</Text>
            {pilihan ? <PilihBagian pilihan={pilihan} value={filter} onChange={setFilter} /> : null}
          </View>
        )}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} /> : !data ? <Loading /> : <Empty icon="info" text={kosong} />}
        renderItem={renderItem}
      />
    </Screen>
  );
}

// ---------- Tab Home Service ----------

export function HomeDokterScreen({ navigation }) {
  const { auth } = useAuth();
  const saya = auth.user.id;
  const [filter, setFilter] = useState('menunggu');
  const fn = useCallback(() => Api.getHomeVisits(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const kosong = {
    menunggu: 'Belum ada pesanan yang menunggu jawabanmu. Tarik ke bawah untuk memeriksa lagi.',
    diterima: 'Belum ada pesanan yang kamu terima dan belum selesai.',
    selesai: 'Belum ada kunjungan yang selesai.',
    ditolak: 'Belum ada pesanan yang kamu tolak.',
  }[filter];
  const pilihan = BAGIAN_HOME_DOKTER.map(([k, label]) => {
    const n = data ? data.filter((h) => cocokHomeDokter(k, h, saya)).length : 0;
    return [k, k !== 'selesai' && k !== 'ditolak' && n ? `${label} (${n})` : label];
  });
  return (
    <DaftarDokter judul="Dokter ke Rumah" sub="Pesanan kunjungan ke rumah yang memilihmu" pilihan={pilihan} filter={filter} setFilter={setFilter}
      data={data ? data.filter((h) => cocokHomeDokter(filter, h, saya)) : null} error={error} refreshing={refreshing} reload={reload} kosong={kosong}
      renderItem={({ item }) => <KartuHomeService item={item} untukDokter onPress={() => navigation.navigate('HomeServiceDetail', { id: item.id })} />} />
  );
}

// ---------- Tab Konsultasi ----------
// Pembagian daftar ada di utils/konsultasi.js (cocok untuk kontrak lama dan 1.4.0)
const FILTER_KONSUL = [['terbuka', 'Belum dibalas'], ['saya', 'Sudah dibalas']];

export function KonsulDokterScreen({ navigation }) {
  const { auth } = useAuth();
  const saya = auth.user.id;
  const [filter, setFilter] = useState('terbuka');
  const fn = useCallback(() => Api.getConsultations(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const cocok = filter === 'terbuka' ? (k) => konsulBelumDibalas(k, saya) : (k) => konsulSudahDibalas(k, saya);
  return (
    <DaftarDokter judul="Konsultasi" sub="Pertanyaan dari orang tua yang memilihmu" pilihan={data ? FILTER_KONSUL.map(([k, l]) => {
      const n = k === 'terbuka' ? data.filter((x) => konsulBelumDibalas(x, saya)).length : 0;
      return [k, n ? `${l} (${n})` : l];
    }) : FILTER_KONSUL} filter={filter} setFilter={setFilter}
      data={data ? data.filter(cocok) : null} error={error} refreshing={refreshing} reload={reload}
      kosong={filter === 'terbuka' ? 'Belum ada konsultasi yang menunggu balasanmu.' : 'Belum ada konsultasi yang kamu balas.'}
      renderItem={({ item }) => <KartuKonsultasi item={item} onPress={() => navigation.navigate('KonsultasiDetail', { id: item.id })} />} />
  );
}

// ---------- Tab Pasien ----------
export function PasienScreen({ navigation }) {
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getChildren(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  return (
    <DaftarDokter judul="Pasien" sub="Anak dari pesanan yang kamu terima atau konsultasi yang kamu tangani (hanya-baca)"
      data={data} error={error} refreshing={refreshing} reload={reload}
      kosong="Belum ada pasien. Anak muncul di sini setelah kamu menerima pesanan atau membalas konsultasi."
      renderItem={({ item }) => (
        <Card onPress={() => navigation.navigate('AnakDetail', { child: item })} style={[s.row, { gap: 12 }]}>
          <Avatar name={item.name} size={48} tone={item.sex === 'L' ? 'blue' : 'red'} />
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{item.name}</Text>
            <Text style={s.muted}>{jenisKelamin(item.sex)}{item.birth_date ? ` · ${usiaTeks(item.birth_date)}` : ''}</Text>
          </View>
          <Icon name="chevron-right" size={20} color={C.muted} />
        </Card>
      )} />
  );
}
