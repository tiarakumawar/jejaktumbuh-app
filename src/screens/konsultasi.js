// Konsultasi asinkron orang tua dengan dokter: satu utas pesan per konsultasi.
// Tidak realtime: tarik ke bawah untuk melihat balasan baru.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Pressable, RefreshControl, ScrollView, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Api from '../services/ApiService';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useRingkasan } from '../context/RingkasanContext';
import { useAnak } from '../context/AnakContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksWaktuServer } from '../utils/waktu';
import { bisaBalasKonsul, bisaTutupKonsul, infoStatus, METODE_BAYAR, STATUS_KONSUL } from '../utils/status';
import {
  badgeBayarKonsul, BIAYA_BELUM_DICANTUMKAN, bisaBayarKonsul, langkahKonsul, perluBayar, rupiahKonsul, teksBiayaKonsul,
} from '../utils/konsulBayar';
import { Icon } from '../components/icons';
import { PERILAKU_KEYBOARD } from '../components/lembarAksi';
import {
  AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, Field, IconBox, InfoBox, KolomPanjang, Loading, MERAH_BADGE, Screen, s,
  useIsiTab,
} from '../components/ui';
import { FormShell, KartuRingkasan, PesanForm, PilihAnak, useMuatFokus } from '../components/formulir';
import { BayarSimulasi } from '../components/bayarSimulasi';
import { MaskotHidup } from '../components/gerak';
import { PilihDokter } from '../components/pilihDokter';
import { idDokter } from '../utils/dokter';

// Kartu satu konsultasi (dipakai orang tua dan dokter). belum_dibaca (kontrak 1.5.0): titik merah dan judul tebal.
// onBayar/onBatal (orang tua, konsultasi menunggu bayar): tombol "Bayar sekarang" dan "Batalkan" di kartu.
export function KartuKonsultasi({ item, onPress, onBayar, onBatal, membatalkan }) {
  const st = infoStatus(STATUS_KONSUL, item.status);
  const bayar = badgeBayarKonsul(item);
  return (
    <Card onPress={onPress} style={{ padding: 14 }}>
      <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
        <View>
          <IconBox name="mail" tone="orange" size={46} iconSize={22} radius={14} />
          {item.belum_dibaca ? (
            <View style={{ position: 'absolute', right: -3, top: -3, width: 14, height: 14, borderRadius: 7, backgroundColor: MERAH_BADGE, borderWidth: 2, borderColor: C.white }} />
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <View style={[s.row, { gap: 6 }]}>
            <Text style={[s.h3, { flexShrink: 1 }]} numberOfLines={1}
              accessibilityLabel={item.belum_dibaca ? `${item.topic}, ada pesan belum dibaca` : item.topic}>{item.topic}</Text>
            {item.belum_dibaca ? <Text style={{ fontFamily: F.semibold, fontSize: 11, color: MERAH_BADGE }}>Baru</Text> : null}
          </View>
          <Text style={[s.small, { marginTop: 2 }]}>{item.child_name}</Text>
          {item.doctor_name ? (
            <View style={[s.row, { gap: 4, marginTop: 2 }]}>
              <Icon name="user" size={13} color={C.muted} />
              <Text style={s.small} numberOfLines={1}>{item.doctor_name}</Text>
            </View>
          ) : null}
          <Text style={[s.muted, { marginTop: 4 }]} numberOfLines={2}>{item.question}</Text>
        </View>
      </View>
      <View style={[s.row, { gap: 8, marginTop: 10, flexWrap: 'wrap' }]}>
        <Chip label={st.label} tone={st.tone} />
        {bayar ? <Chip label={bayar.label} tone={bayar.tone} /> : null}
      </View>
      {onBayar && item.status === 'menunggu_bayar' ? (
        <View style={[s.row, { gap: 10, marginTop: 12 }]}>
          <Button title="Bayar sekarang" onPress={onBayar} style={{ flex: 1, height: 44 }} />
          <Button title="Batalkan" variant="secondary" onPress={onBatal} loading={membatalkan} style={{ flex: 1, height: 44 }} />
        </View>
      ) : null}
    </Card>
  );
}

// Batalkan konsultasi yang belum dibayar (orang tua). Hasil true kalau berhasil.
function useBatalKonsul() {
  const { auth } = useAuth();
  const { muat: muatRingkasan } = useRingkasan();
  const [proses, setProses] = useState('');
  const [galat, setGalat] = useState('');
  const batalkan = (id, setelah) => Alert.alert('Batalkan konsultasi?',
    'Pertanyaan ini belum dikirim ke dokter dan belum dibayar. Konsultasi yang dibatalkan tidak bisa diaktifkan lagi.', [
      { text: 'Tidak', style: 'cancel' },
      {
        text: 'Batalkan', style: 'destructive',
        onPress: async () => {
          setGalat('');
          setProses(id);
          try {
            await Api.cancelConsultation(auth.token, id);
            muatRingkasan();
            setelah?.();
          } catch (e) {
            setGalat(pesanUntukPengguna(e));
          } finally {
            setProses('');
          }
        },
      },
    ]);
  return { batalkan, proses, galat };
}

// Daftar konsultasi orang tua (bagian dari tab Agenda)
export function DaftarKonsultasi({ navigation, header, kosong, pose }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getConsultations(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  const batal = useBatalKonsul();
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data || []}
        keyExtractor={(k) => k.id}
        ListHeaderComponent={(
          <View>
            {header}
            {batal.galat ? <InfoBox tone="red" icon="alert" text={batal.galat} /> : null}
          </View>
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty pose={pose || 'berpikir'} text={kosong} />}
        renderItem={({ item }) => (
          <KartuKonsultasi item={item} onPress={() => navigation.navigate('KonsultasiDetail', { id: item.id })}
            onBayar={() => navigation.navigate('BayarKonsultasi', { id: item.id })}
            onBatal={() => batal.batalkan(item.id, reload)} membatalkan={batal.proses === item.id} />
        )}
      />
    </Screen>
  );
}

// ---------- Buka konsultasi (orang tua) ----------
export function BukaKonsultasiScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { anak, terpilih } = useAnak();
  const [childId, setChildId] = useState(route.params?.child?.id || terpilih?.id || null);
  // Langkah pertama: pilih dokter. Dari layar profil dokter, dokter itu langsung terpilih (params.doctor).
  const [dokter, setDokter] = useState(typeof route.params?.doctor === 'object' ? route.params.doctor : null);
  const awalDokter = idDokter(route.params?.doctor);
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const { muat: muatRingkasan } = useRingkasan();
  useEffect(() => { if (!childId && terpilih) setChildId(terpilih.id); }, [childId, terpilih]);
  const namaAnak = (anak || []).find((x) => x.id === childId)?.name;
  const berbiaya = perluBayar(dokter);

  function validate() {
    const e = {};
    if (!dokter) e.doctor = 'Pilih dokter dulu.';
    if (!childId) e.child = 'Pilih anak.';
    if (topic.trim().length < 3) e.topic = 'Tulis topik singkat, minimal 3 huruf.';
    if (question.trim().length < 10) e.question = 'Ceritakan pertanyaanmu, minimal 10 huruf.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function kirim() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const k = await Api.createConsultation(auth.token, { childId, doctorId: dokter.id, topic: topic.trim(), question: question.trim() });
      muatRingkasan(); // konsultasi menunggu bayar ikut badge Konsultasi
      // Berbiaya: langsung ke langkah bayar. Biaya 0: layar "Pertanyaan terkirim".
      navigation.replace('BayarKonsultasi', { id: k.id });
    } catch (e) {
      if (e.fields) setErrors({ doctor: e.fields.doctor, child: e.fields.child, topic: e.fields.topic, question: e.fields.question });
      else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const back = () => navigation.goBack();
  if (!anak) return <Screen><View style={s.content}><AppBar title="Buka Konsultasi" onBack={back} /></View><Loading /></Screen>;
  return (
    <FormShell title="Buka Konsultasi" onBack={back}>
      <PilihDokter jenis="konsultasi" value={dokter} awalId={awalDokter} error={errors.doctor}
        onChange={(d) => { setDokter(d); setErrors((x) => ({ ...x, doctor: undefined })); }} />
      <PilihAnak anak={anak} value={childId} onChange={setChildId} error={errors.child} onTambah={() => navigation.navigate('TambahAnak')} />
      {anak.length ? (
        <>
          <Field label="Topik" icon="edit" value={topic} onChangeText={setTopic} maxLength={100} error={errors.topic}
            placeholder="Contoh: nafsu makan" />
          <KolomPanjang label="Pertanyaan" icon="mail" value={question} onChangeText={setQuestion} maxLength={2000} baris={5}
            placeholder="Contoh: anak susah makan sayur, bagaimana caranya?" error={errors.question} hint={`${question.length}/2000`} />
          {dokter ? (
            <KartuRingkasan
              baris={[['Dokter', dokter.name], ['Anak', namaAnak || 'Belum dipilih'], ['Topik', topic.trim() || 'Belum diisi']]}
              total={['Biaya konsultasi', teksBiayaKonsul(dokter.biaya_konsultasi)]}
              catatan={berbiaya
                ? 'Setelah dikirim, kamu diminta membayar (simulasi). Dokter baru melihat pertanyaanmu setelah lunas.'
                : 'Tidak ada langkah bayar. Pertanyaan langsung dikirim ke dokter.'} />
          ) : null}
          <InfoBox
            text="Konsultasi tidak langsung dijawab. Dokter akan membalas saat sempat; buka lagi konsultasi ini untuk melihat balasannya. Untuk keadaan darurat, segera ke fasilitas kesehatan terdekat." />
          <PesanForm teks={serverError} onRetry={kirim} memuat={loading} />
          <Button title={berbiaya ? 'Kirim lalu Bayar' : 'Kirim Pertanyaan'} onPress={kirim} loading={loading} disabled={!dokter} />
          {!dokter ? <Text style={[s.small, { textAlign: 'center', marginTop: 8 }]}>Pilih dokter dulu untuk mengirim pertanyaan.</Text> : null}
        </>
      ) : null}
    </FormShell>
  );
}

// ---------- Langkah bayar dan "Pertanyaan terkirim" (orang tua) ----------
// Konsultasi menunggu_bayar: ringkasan, pembayaran simulasi, dan tombol batalkan. Setelah lunas (atau tanpa
// biaya): maskot dan "Pertanyaan terkirim ke dokter".
export function BayarKonsultasiScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { id } = route.params;
  const fn = useCallback(() => Api.getConsultation(auth.token, id), [auth.token, id]);
  const { data: k, error, reload, setData } = useMuatFokus(fn);
  const { muat: muatRingkasan } = useRingkasan();
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState('');
  const batal = useBatalKonsul();
  const back = <AppBar title="Konsultasi" onBack={() => navigation.goBack()} />;

  async function bayar(metode) {
    setGalat('');
    setProses(true);
    try {
      setData(await Api.payConsultation(auth.token, id, metode));
      muatRingkasan();
    } catch (e) {
      setGalat(pesanUntukPengguna(e));
      reload();
    } finally {
      setProses(false);
    }
  }

  if (error && !k) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!k) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const langkah = langkahKonsul(k);
  const lihat = () => navigation.replace('KonsultasiDetail', { id });

  if (langkah === 'terkirim') {
    return (
      <Screen>
        <ScrollView contentContainerStyle={s.content}>
          {back}
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 20 }}>
            <MaskotHidup pose="senang" size={150} aktif={1} />
            <Text style={[s.h1, { textAlign: 'center', marginTop: 12 }]}>Pertanyaan terkirim ke dokter</Text>
            <Text style={[s.muted, { textAlign: 'center', marginTop: 6 }]}>
              {k.doctor_name || 'Dokter'} akan membalas saat sempat. Buka lagi konsultasi ini untuk melihat balasannya.
            </Text>
          </View>
          <KartuRingkasan
            baris={[['Dokter', k.doctor_name || '-'], ['Anak', k.child_name || '-'], ['Topik', k.topic || '-']]}
            total={['Biaya konsultasi', Number(k.fee) > 0
              ? `${rupiahKonsul(k.fee)}${k.payment_status === 'lunas' ? ' · Lunas' : ''}` : BIAYA_BELUM_DICANTUMKAN]}
            catatan={k.payment_status === 'lunas'
              ? `Dibayar (simulasi) dengan ${METODE_BAYAR[k.payment_method] || k.payment_method}${k.paid_at ? `, ${teksWaktuServer(k.paid_at)}` : ''}.` : ''} />
          <Button title="Lihat Konsultasi" onPress={lihat} />
          <Button title="Selesai" variant="secondary" onPress={() => navigation.goBack()} style={{ marginTop: 12 }} />
        </ScrollView>
      </Screen>
    );
  }

  if (langkah === 'dibatalkan') {
    return (
      <Screen>
        <View style={s.content}>
          {back}
          <Empty pose="sedih" text="Konsultasi ini sudah dibatalkan dan tidak dikirim ke dokter." />
          <Button title="Kembali" variant="secondary" onPress={() => navigation.goBack()} />
        </View>
      </Screen>
    );
  }

  return (
    <FormShell title="Bayar Konsultasi" onBack={() => navigation.goBack()}>
      <KartuRingkasan
        baris={[['Dokter', k.doctor_name || '-'], ['Anak', k.child_name || '-'], ['Topik', k.topic || '-']]}
        total={['Biaya konsultasi', rupiahKonsul(k.fee)]}
        catatan="Pertanyaanmu sudah tersimpan, tetapi baru dikirim ke dokter setelah pembayaran lunas." />
      {galat ? <InfoBox tone="red" icon="alert" text={galat} /> : null}
      {batal.galat ? <InfoBox tone="red" icon="alert" text={batal.galat} /> : null}
      <BayarSimulasi jumlah={k.fee} labelBiaya="Biaya konsultasi" onBayar={bayar} proses={proses} />
      <Button title="Batalkan Konsultasi" variant="danger" loading={batal.proses === id} disabled={proses}
        onPress={() => batal.batalkan(id, reload)} />
    </FormShell>
  );
}

function Gelembung({ teks, waktu, milikSaya, pengirim }) {
  return (
    <View style={{ alignItems: milikSaya ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
      <View style={{
        maxWidth: '85%', borderRadius: 20, padding: 12,
        backgroundColor: milikSaya ? C.primaryLight : C.white,
        borderBottomRightRadius: milikSaya ? 6 : 20, borderBottomLeftRadius: milikSaya ? 20 : 6,
      }}>
        <Text style={[s.small, { fontFamily: F.semibold, color: C.text, marginBottom: 2 }]}>{pengirim}</Text>
        <Text style={[s.body, { fontSize: 14 }]}>{teks}</Text>
        <Text style={[s.small, { marginTop: 4, fontSize: 10 }]}>{waktu}</Text>
      </View>
    </View>
  );
}

// ---------- Utas konsultasi (orang tua dan dokter) ----------
export function KonsultasiDetailScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  const { id, baru } = route.params;
  const saya = auth.user.id;
  const fn = useCallback(async () => {
    const [k, pesan] = await Promise.all([Api.getConsultation(auth.token, id), Api.getConsultationMessages(auth.token, id)]);
    return { k, pesan };
  }, [auth.token, id]);
  const { data, error, refreshing, reload, muatDiam } = useMuatFokus(fn);
  const { muat: muatRingkasan } = useRingkasan();
  // Tandai sudah dibaca setiap layar dibuka (kontrak 1.5.0), lalu hitung ulang badge.
  // Hanya orang tua pemilik dan dokter yang dipilih; akun lain dibalas 404 dan diabaikan.
  useFocusEffect(useCallback(() => {
    if (role !== 'orang_tua' && role !== 'dokter') return undefined;
    let aktif = true;
    Api.tandaiKonsulDibaca(auth.token, id).then(() => aktif && muatRingkasan()).catch(() => {});
    return () => { aktif = false; };
  }, [auth.token, id, role, muatRingkasan]));
  const [balasan, setBalasan] = useState('');
  const [mengirim, setMengirim] = useState(false);
  const [aksiError, setAksiError] = useState('');
  const daftarRef = useRef(null);
  const insets = useSafeAreaInsets();
  const batal = useBatalKonsul();

  async function kirim() {
    const teks = balasan.trim();
    if (!teks) return;
    setAksiError('');
    setMengirim(true);
    try {
      await Api.sendConsultationMessage(auth.token, id, teks);
      setBalasan('');
      await muatDiam();
      muatRingkasan(); // membalas mengubah angka belum dibalas dan belum dibaca
      setTimeout(() => daftarRef.current?.scrollToEnd({ animated: true }), 200);
    } catch (e) {
      setAksiError(pesanUntukPengguna(e));
      muatDiam();
    } finally {
      setMengirim(false);
    }
  }

  function tutup() {
    Alert.alert('Tutup konsultasi?', 'Konsultasi yang ditutup tidak bisa dibuka lagi dan tidak bisa dibalas.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Tutup', style: 'destructive',
        onPress: async () => {
          setAksiError('');
          try {
            await Api.closeConsultation(auth.token, id);
            await muatDiam();
            muatRingkasan();
          } catch (e) {
            setAksiError(pesanUntukPengguna(e));
          }
        },
      },
    ]);
  }

  const back = <AppBar title="Konsultasi" onBack={() => navigation.goBack()} />;
  if (error && !data) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!data) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const { k, pesan } = data;
  const st = infoStatus(STATUS_KONSUL, k.status);
  const bayar = badgeBayarKonsul(k);
  const bolehBalas = bisaBalasKonsul(k, role, saya);
  const bolehTutup = bisaTutupKonsul(k, role, saya);
  const akanMengambil = role === 'dokter' && k.status === 'terbuka' && !k.doctor;
  const namaPengirim = (m) => {
    if (m.sender === saya) return 'Kamu';
    return m.sender_role === 'dokter' ? (k.doctor_name || 'Dokter') : 'Orang tua';
  };

  const header = (
    <View>
      {back}
      {baru ? <InfoBox tone="green" icon="check" text="Konsultasi terkirim. Dokter akan membalas saat sempat." /> : null}
      <Card style={{ padding: 18 }}>
        <Text style={s.h2}>{k.topic}</Text>
        <Text style={[s.small, { marginTop: 4 }]}>{k.child_name}{k.doctor_name ? ` · Dokter: ${k.doctor_name}` : ''}</Text>
        <View style={[s.row, { gap: 8, marginTop: 8, flexWrap: 'wrap' }]}>
          <Chip label={st.label} tone={st.tone} />
          {bayar ? <Chip label={bayar.label} tone={bayar.tone} /> : null}
        </View>
        {Number(k.fee) > 0 ? (
          <Text style={[s.small, { marginTop: 8 }]}>
            {`Biaya ${rupiahKonsul(k.fee)}`}
            {k.payment_status === 'lunas' ? ` · dibayar (simulasi) dengan ${METODE_BAYAR[k.payment_method] || k.payment_method}${k.paid_at ? `, ${teksWaktuServer(k.paid_at)}` : ''}` : ''}
          </Text>
        ) : null}
      </Card>
      {bisaBayarKonsul(k, role) ? (
        <Card style={{ padding: 16 }}>
          <Text style={s.h3}>Belum dikirim ke dokter</Text>
          <Text style={[s.muted, { marginTop: 4, marginBottom: 12 }]}>Bayar dulu supaya dokter bisa melihat dan membalas pertanyaanmu.</Text>
          <View style={[s.row, { gap: 10 }]}>
            <Button title="Bayar sekarang" onPress={() => navigation.navigate('BayarKonsultasi', { id })} style={{ flex: 1, height: 44 }} />
            <Button title="Batalkan" variant="secondary" loading={batal.proses === id} onPress={() => batal.batalkan(id, muatDiam)}
              style={{ flex: 1, height: 44 }} />
          </View>
          {batal.galat ? <Text style={[s.error, { marginTop: 8 }]}>{batal.galat}</Text> : null}
        </Card>
      ) : null}
      {k.status === 'dibatalkan' ? <InfoBox tone="orange" text="Konsultasi ini dibatalkan sebelum dibayar dan tidak dikirim ke dokter." /> : null}
      {role === 'dokter' && k.doctor === saya ? (
        <Card onPress={() => navigation.navigate('AnakDetail', { child: { id: k.child, name: k.child_name } })} style={[s.row, { gap: 12 }]}>
          <IconBox name="baby" tone="green" size={44} iconSize={22} radius={14} />
          <Text style={[s.h3, { flex: 1 }]}>Lihat data anak (hanya-baca)</Text>
          <Icon name="chevron-right" size={20} color={C.muted} />
        </Card>
      ) : null}
      <Gelembung pengirim={role === 'orang_tua' ? 'Kamu' : 'Orang tua'} milikSaya={role === 'orang_tua'}
        teks={k.question} waktu={teksWaktuServer(k.created)} />
    </View>
  );

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={PERILAKU_KEYBOARD}>
        <FlatList
          ref={daftarRef}
          contentContainerStyle={[s.content, { paddingBottom: 16 }]}
          data={pesan}
          keyExtractor={(m) => m.id}
          ListHeaderComponent={header}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
          ListEmptyComponent={<Text style={[s.muted, { textAlign: 'center', marginVertical: 12 }]}>Belum ada balasan. Tarik ke bawah untuk memeriksa balasan baru.</Text>}
          renderItem={({ item }) => (
            <Gelembung teks={item.body} waktu={teksWaktuServer(item.created)} milikSaya={item.sender === saya} pengirim={namaPengirim(item)} />
          )}
          ListFooterComponent={(
            <View>
              {aksiError ? <InfoBox tone="red" icon="alert" text={aksiError} style={{ marginTop: 8 }} /> : null}
              {k.status === 'ditutup' ? <InfoBox tone="blue" text={`Konsultasi ini sudah ditutup${k.closed_at ? ` (${teksWaktuServer(k.closed_at)})` : ''}.`} /> : null}
              {bolehTutup ? <Button title="Tutup Konsultasi" variant="secondary" onPress={tutup} style={{ marginTop: 8 }} /> : null}
            </View>
          )}
        />
        {bolehBalas ? (
          <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) + 4, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.border }}>
            {akanMengambil ? (
              <Text style={[s.small, { marginBottom: 6 }]}>Balasan pertamamu akan mengambil konsultasi ini, sehingga dokter lain tidak bisa membalas.</Text>
            ) : null}
            <View style={[s.row, { gap: 10, alignItems: 'flex-end' }]}>
              <KolomPanjang icon="mail" value={balasan} onChangeText={setBalasan} placeholder="Tulis balasan..." maxLength={2000}
                barisMaks={5} accessibilityLabel="Tulis balasan" style={{ flex: 1, marginBottom: 0 }} />
              <Pressable onPress={kirim} disabled={mengirim || !balasan.trim()} accessibilityRole="button"
                accessibilityLabel={akanMengambil ? 'Ambil dan kirim' : 'Kirim balasan'}
                style={({ pressed }) => [{
                  width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: balasan.trim() ? C.primary : C.border,
                }, (pressed || mengirim) && { opacity: 0.7 }]}>
                <Icon name="arrow-right" size={22} color={C.text} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}
