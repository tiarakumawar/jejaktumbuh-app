// Konsultasi asinkron orang tua dengan dokter: satu utas pesan per konsultasi.
// Tidak realtime: tarik ke bawah untuk melihat balasan baru.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Pressable, RefreshControl, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Api from '../services/ApiService';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useRingkasan } from '../context/RingkasanContext';
import { useAnak } from '../context/AnakContext';
import { pesanUntukPengguna } from '../utils/pesanError';
import { teksWaktuServer } from '../utils/waktu';
import { bisaBalasKonsul, bisaTutupKonsul, infoStatus, STATUS_KONSUL } from '../utils/status';
import { Icon } from '../components/icons';
import { PERILAKU_KEYBOARD } from '../components/lembarAksi';
import {
  AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, Field, IconBox, InfoBox, KolomPanjang, Loading, MERAH_BADGE, Screen, s,
  useIsiTab,
} from '../components/ui';
import { FormShell, PesanForm, PilihAnak, useMuatFokus } from '../components/formulir';
import { PilihDokter } from '../components/pilihDokter';
import { idDokter } from '../utils/dokter';

// Kartu satu konsultasi (dipakai orang tua dan dokter). belum_dibaca (kontrak 1.5.0): titik merah dan judul tebal.
export function KartuKonsultasi({ item, onPress }) {
  const st = infoStatus(STATUS_KONSUL, item.status);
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
      <Chip label={st.label} tone={st.tone} style={{ marginTop: 10 }} />
    </Card>
  );
}

// Daftar konsultasi orang tua (bagian dari tab Agenda)
export function DaftarKonsultasi({ navigation, header, kosong, pose }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getConsultations(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data || []}
        keyExtractor={(k) => k.id}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty pose={pose || 'berpikir'} text={kosong} />}
        renderItem={({ item }) => <KartuKonsultasi item={item} onPress={() => navigation.navigate('KonsultasiDetail', { id: item.id })} />}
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
  useEffect(() => { if (!childId && terpilih) setChildId(terpilih.id); }, [childId, terpilih]);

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
      navigation.replace('KonsultasiDetail', { id: k.id, baru: true });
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
          <InfoBox
            text="Konsultasi tidak langsung dijawab. Dokter akan membalas saat sempat; buka lagi konsultasi ini untuk melihat balasannya. Untuk keadaan darurat, segera ke fasilitas kesehatan terdekat." />
          <PesanForm teks={serverError} onRetry={kirim} memuat={loading} />
          <Button title="Kirim Pertanyaan" onPress={kirim} loading={loading} disabled={!dokter} />
          {!dokter ? <Text style={[s.small, { textAlign: 'center', marginTop: 8 }]}>Pilih dokter dulu untuk mengirim pertanyaan.</Text> : null}
        </>
      ) : null}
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
        <Chip label={st.label} tone={st.tone} style={{ marginTop: 8 }} />
      </Card>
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
