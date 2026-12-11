// Home service: orang tua memesan dokter ke rumah, dokter menerima/menolak/menyelesaikan.
// Pembayaran HANYA SIMULASI: tidak ada uang sungguhan, tidak ada nomor kartu atau rekening.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import * as Api from '../services/ApiService';
import { useAuth } from '../context/AuthContext';
import { useRingkasan } from '../context/RingkasanContext';
import { useAnak } from '../context/AnakContext';
import { PESAN, pesanUntukPengguna } from '../utils/pesanError';
import { teksWaktuServer } from '../utils/waktu';
import {
  aksiDokterHome, bisaBatalHome, bisaBayarHome, infoStatus, METODE_BAYAR, STATUS_BAYAR, STATUS_HOME,
} from '../utils/status';
import { Icon } from '../components/icons';
import { AppBar, Button, C, Card, Chip, Empty, ErrorBox, F, Field, IconBox, InfoBox, Loading, Screen, s, useIsiTab } from '../components/ui';
import { BarisInfo, FormShell, KartuRingkasan, PesanForm, PilihAnak, useMuatFokus } from '../components/formulir';
import { LembarAksi } from '../components/lembarAksi';
import { PilihDokter, PilihSlot } from '../components/pilihDokter';
import { idDokter, labelTanggal, teksBiayaDokter, utcKeWib } from '../utils/dokter';

export const rupiah = (n) => `Rp${(Number(n) || 0).toLocaleString('id-ID')}`;

// Kartu satu pesanan (dipakai orang tua dan dokter)
export function KartuHomeService({ item, onPress, untukDokter }) {
  const st = infoStatus(STATUS_HOME, item.status);
  const bayar = infoStatus(STATUS_BAYAR, item.payment_status);
  return (
    <Card onPress={onPress} style={{ padding: 14 }}>
      <View style={[s.row, { gap: 12, alignItems: 'flex-start' }]}>
        <IconBox name="home" tone="green" size={46} iconSize={22} radius={14} />
        <View style={{ flex: 1 }}>
          <Text style={s.h3} numberOfLines={1}>{item.complaint || 'Kunjungan dokter'}</Text>
          <Text style={[s.small, { marginTop: 2 }]}>{item.child_name}{untukDokter ? ` · ${item.area}` : ''}</Text>
          {!untukDokter && item.doctor_name ? (
            <View style={[s.row, { gap: 4, marginTop: 2 }]}>
              <Icon name="user" size={13} color={C.muted} />
              <Text style={s.small} numberOfLines={1}>{item.doctor_name}</Text>
            </View>
          ) : null}
          <Text style={[s.muted, { marginTop: 4 }]}>{teksWaktuServer(item.scheduled_at)}</Text>
        </View>
      </View>
      <View style={[s.row, { gap: 8, marginTop: 10, flexWrap: 'wrap' }]}>
        <Chip label={st.label} tone={st.tone} />
        {item.status === 'diterima' || item.status === 'selesai' ? <Chip label={bayar.label} tone={bayar.tone} /> : null}
      </View>
    </Card>
  );
}

// Daftar pesanan orang tua (bagian dari tab Agenda)
export function DaftarHomeService({ navigation, header, kosong, pose }) {
  const isiTab = useIsiTab(); // jarak bawah setinggi tab bar
  const { auth } = useAuth();
  const fn = useCallback(() => Api.getHomeVisits(auth.token), [auth.token]);
  const { data, error, refreshing, reload } = useMuatFokus(fn);
  return (
    <Screen>
      <FlatList
        contentContainerStyle={isiTab}
        data={data || []}
        keyExtractor={(h) => h.id}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListEmptyComponent={error && !data ? <ErrorBox message={error} onRetry={reload} />
          : !data ? <Loading />
            : <Empty pose={pose || 'halo'} text={kosong} />}
        renderItem={({ item }) => <KartuHomeService item={item} onPress={() => navigation.navigate('HomeServiceDetail', { id: item.id })} />}
      />
    </Screen>
  );
}

// ---------- Pesan home service (orang tua) ----------
export function PesanHomeServiceScreen({ navigation, route }) {
  const { auth } = useAuth();
  const { anak, terpilih } = useAnak();
  const [childId, setChildId] = useState(route.params?.child?.id || terpilih?.id || null);
  // Pilih dokter dulu (dokter dari layar lain langsung terpilih), lalu slot dokter itu
  const [dokter, setDokter] = useState(typeof route.params?.doctor === 'object' ? route.params.doctor : null);
  const awalDokter = idDokter(route.params?.doctor);
  const [slot, setSlot] = useState(null); // `mulai` slot (UTC), dikirim apa adanya sebagai scheduled_at
  const [muatSlotKe, setMuatSlotKe] = useState(0);
  const [area, setArea] = useState('');
  const [address, setAddress] = useState(auth.user.address || '');
  const [complaint, setComplaint] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (!childId && terpilih) setChildId(terpilih.id); }, [childId, terpilih]);
  const hapusError = (k) => setErrors((e) => ({ ...e, [k]: undefined }));
  const pilihDokter = useCallback((d) => {
    setDokter(d);
    setSlot(null);
    setErrors((e) => ({ ...e, doctor: undefined, slot: undefined }));
  }, []);
  const pilihSlot = useCallback((m) => { setSlot(m); setErrors((e) => ({ ...e, slot: undefined })); }, []);
  const wib = slot ? utcKeWib(slot) : null;

  function validate() {
    const e = {};
    if (!dokter) e.doctor = 'Pilih dokter dulu.';
    else if (!slot) e.slot = 'Pilih tanggal dan jam kunjungan.';
    if (!childId) e.child = 'Pilih anak.';
    if (area.trim().length < 3) e.area = 'Isi kelurahan atau kecamatan dan kota, minimal 3 huruf.';
    if (!address.trim()) e.address = 'Isi alamat lengkap tempat kunjungan.';
    if (complaint.trim().length < 3) e.complaint = 'Ceritakan keluhan anak secara singkat.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function simpan() {
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const h = await Api.createHomeVisit(auth.token, {
        childId, doctorId: dokter.id, area: area.trim(), address: address.trim(), scheduledAt: slot, complaint: complaint.trim(),
      });
      navigation.replace('HomeServiceDetail', { id: h.id, baru: true });
    } catch (e) {
      if (e.status === 409) {
        // Slot direbut pemesanan lain bersamaan: muat ulang slot dan minta pilih jam lain
        setErrors((x) => ({ ...x, slot: PESAN.slotPenuh }));
        setMuatSlotKe((n) => n + 1);
      } else if (e.fields) {
        const f = e.fields;
        setErrors({ doctor: f.assigned_doctor, child: f.child, area: f.area, address: f.address, slot: f.scheduled_at, complaint: f.complaint });
      } else setServerError(pesanUntukPengguna(e));
    } finally {
      setLoading(false);
    }
  }

  const back = () => navigation.goBack();
  if (!anak) return <Screen><View style={s.content}><AppBar title="Pesan Dokter ke Rumah" onBack={back} /></View><Loading /></Screen>;
  return (
    <FormShell title="Pesan Dokter ke Rumah" onBack={back}>
      <PilihDokter jenis="home_service" value={dokter} awalId={awalDokter} error={errors.doctor} onChange={pilihDokter} />
      {dokter ? <PilihSlot dokter={dokter} value={slot} onChange={pilihSlot} error={errors.slot} muatKe={muatSlotKe} /> : null}
      <PilihAnak anak={anak} value={childId} onChange={(id) => { setChildId(id); hapusError('child'); }} error={errors.child}
        onTambah={() => navigation.navigate('TambahAnak')} />
      {anak.length ? (
        <>
          <Field label="Alamat kasar (kelurahan/kecamatan, kota)" icon="map-pin" value={area} maxLength={100}
            onChangeText={(t) => { setArea(t); hapusError('area'); }} error={errors.area} placeholder="Contoh: Coblong, Kota Bandung"
            hint="Hanya ini yang terlihat dokter sebelum menerima pesanan." />
          <Field label="Alamat lengkap" icon="home" value={address} multiline
            onChangeText={(t) => { setAddress(t); hapusError('address'); }} error={errors.address}
            placeholder="Jalan, nomor rumah, RT/RW" hint="Alamat lengkap baru terlihat dokter setelah ia menerima pesananmu." />
          <Field label="Keluhan" icon="edit" value={complaint} maxLength={1000} multiline
            onChangeText={(t) => { setComplaint(t); hapusError('complaint'); }} error={errors.complaint} placeholder="Contoh: demam 2 hari" />
          {/* Biaya hanya ditampilkan; server mengambilnya dari profil dokter saat pesanan dibuat */}
          {dokter ? (
            <KartuRingkasan
              baris={[
                ['Dokter', dokter.name],
                ['Waktu kunjungan', wib ? `${labelTanggal(wib.tanggal).panjang}, ${wib.jam} WIB` : 'Belum dipilih'],
              ]}
              total={['Biaya kunjungan', teksBiayaDokter(dokter)]}
              catatan="Biaya diambil dari profil dokter." />
          ) : null}
          <InfoBox text="Kamu bisa membatalkan selama pesanan belum diterima dokter." />
          <PesanForm teks={serverError} onRetry={simpan} memuat={loading} />
          <Button title="Kirim Pesanan" onPress={simpan} loading={loading} disabled={!dokter || !slot} />
        </>
      ) : null}
    </FormShell>
  );
}

// Pembayaran simulasi untuk orang tua
function BayarSimulasi({ h, onBayar, proses }) {
  const [metode, setMetode] = useState('');
  const [err, setErr] = useState('');
  function bayar() {
    if (!metode) { setErr('Pilih metode pembayaran.'); return; }
    Alert.alert('Konfirmasi pembayaran (simulasi)',
      `Bayar ${rupiah(h.fee)} dengan ${METODE_BAYAR[metode]}? Ini hanya simulasi, tidak ada uang sungguhan.`, [
        { text: 'Batal', style: 'cancel' },
        { text: 'Bayar', onPress: () => onBayar(metode) },
      ]);
  }
  return (
    <Card style={{ padding: 18 }}>
      <Text style={s.h3}>Pembayaran</Text>
      <InfoBox tone="blue" style={{ marginTop: 12 }}
        text="SIMULASI: tidak ada uang sungguhan yang dipindahkan. Kamu tidak perlu dan tidak akan diminta memasukkan nomor kartu atau rekening." />
      <Text style={[s.body, { marginBottom: 10 }]}>Biaya kunjungan: <Text style={{ fontFamily: F.bold }}>{rupiah(h.fee)}</Text></Text>
      <Text style={s.label}>Pilih metode</Text>
      <View style={{ gap: 8, marginBottom: 6 }}>
        {Object.entries(METODE_BAYAR).map(([k, v]) => (
          <Chip besar key={k} label={v} active={metode === k} onPress={() => { setMetode(k); setErr(''); }} style={{ alignSelf: 'stretch' }} />
        ))}
      </View>
      {err ? <Text style={s.error}>{err}</Text> : null}
      <Button title="Bayar (Simulasi)" onPress={bayar} loading={proses} style={{ marginTop: 12 }} />
    </Card>
  );
}

// ---------- Detail pesanan (orang tua dan dokter) ----------
export function HomeServiceDetailScreen({ navigation, route }) {
  const { auth, role } = useAuth();
  const { id, baru } = route.params;
  const saya = auth.user.id;
  const fn = useCallback(() => Api.getHomeVisit(auth.token, id), [auth.token, id]);
  const { data: h, error, refreshing, reload, setData } = useMuatFokus(fn);
  const { muat: muatRingkasan } = useRingkasan();
  const [proses, setProses] = useState('');
  const [aksiError, setAksiError] = useState('');
  const [lembar, setLembar] = useState(''); // '' | 'selesai' | 'ditolak'

  async function jalankan(nama, f) {
    setAksiError('');
    setProses(nama);
    try {
      setData(await f());
      muatRingkasan(); // pesanan menunggu dan kunjungan hari ini berubah
    } catch (e) {
      setAksiError(pesanUntukPengguna(e));
    } finally {
      setProses('');
    }
  }

  const tanya = (judul, pesan, teksYa, f, bahaya) => Alert.alert(judul, pesan, [
    { text: 'Tidak', style: 'cancel' },
    { text: teksYa, style: bahaya ? 'destructive' : 'default', onPress: f },
  ]);

  const back = <AppBar title="Detail Home Service" onBack={() => navigation.goBack()} />;
  if (error && !h) return <Screen><View style={s.content}>{back}</View><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!h) return <Screen><View style={s.content}>{back}</View><Loading /></Screen>;
  const st = infoStatus(STATUS_HOME, h.status);
  const bayar = infoStatus(STATUS_BAYAR, h.payment_status);
  const aksiDokter = role === 'dokter' ? aksiDokterHome(h, saya) : [];
  const milikDokterIni = role === 'dokter' && h.doctor === saya;

  // Biaya sudah tercatat dari profil dokter saat pesanan dibuat; dokter tidak mengisinya lagi
  function terima() {
    const biaya = h.fee > 0 ? `Biaya kunjungan ${rupiah(h.fee)} (dari profil dokter).` : 'Biaya kunjungan belum dicantumkan di profilmu.';
    tanya('Terima pesanan?', biaya, 'Terima', () => jalankan('diterima', () => Api.acceptHomeVisit(auth.token, id)));
  }

  let alamat = h.address;
  if (!alamat && role === 'dokter') alamat = 'Alamat lengkap tampil setelah kamu menerima pesanan.';

  return (
    <Screen>
      <FlatList
        data={[]}
        renderItem={null}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} />}
        ListHeaderComponent={(
          <View>
            {back}
            {baru ? <InfoBox tone="green" icon="check" text="Pesanan terkirim. Tunggu dokter menerima pesananmu." /> : null}
            <Card style={{ padding: 18 }}>
              <Text style={s.h2}>Kunjungan dokter ke rumah</Text>
              <View style={[s.row, { gap: 8, marginTop: 8, marginBottom: 16, flexWrap: 'wrap' }]}>
                <Chip label={st.label} tone={st.tone} />
                {h.status === 'diterima' || h.status === 'selesai' ? <Chip label={bayar.label} tone={bayar.tone} /> : null}
              </View>
              <BarisInfo icon="baby" label="Anak">{h.child_name || '-'}</BarisInfo>
              <BarisInfo icon="clock" label="Waktu">{teksWaktuServer(h.scheduled_at)}</BarisInfo>
              <BarisInfo icon="map-pin" label="Alamat kasar">{h.area || '-'}</BarisInfo>
              <BarisInfo icon="home" label="Alamat lengkap">{alamat || '-'}</BarisInfo>
              <BarisInfo icon="edit" label="Keluhan">{h.complaint || '-'}</BarisInfo>
              {h.doctor_name ? <BarisInfo icon="user" label="Dokter">{h.doctor_name}</BarisInfo> : null}
              {h.fee > 0 ? <BarisInfo icon="file" label="Biaya kunjungan">{rupiah(h.fee)}</BarisInfo> : null}
              {h.payment_status === 'lunas' ? (
                <BarisInfo icon="check" tone="green" label="Pembayaran (simulasi)">
                  {`Lunas dengan ${METODE_BAYAR[h.payment_method] || h.payment_method}${h.paid_at ? `, ${teksWaktuServer(h.paid_at)}` : ''}`}
                </BarisInfo>
              ) : null}
              {h.status_note ? <BarisInfo icon="info" label="Catatan dokter">{h.status_note}</BarisInfo> : null}
            </Card>

            {aksiError ? <InfoBox tone="red" icon="alert" text={aksiError} /> : null}

            {milikDokterIni ? (
              <Card onPress={() => navigation.navigate('AnakDetail', { child: { id: h.child, name: h.child_name } })} style={[s.row, { gap: 12 }]}>
                <IconBox name="baby" tone="green" size={44} iconSize={22} radius={14} />
                <Text style={[s.h3, { flex: 1 }]}>Lihat data anak (hanya-baca)</Text>
                <Icon name="chevron-right" size={20} color={C.muted} />
              </Card>
            ) : null}

            {/* Orang tua */}
            {role === 'orang_tua' && bisaBayarHome(h) ? (
              <BayarSimulasi h={h} proses={proses === 'bayar'}
                onBayar={(m) => jalankan('bayar', () => Api.payHomeVisit(auth.token, id, m))} />
            ) : null}
            {role === 'orang_tua' && bisaBatalHome(h) ? (
              <Button title="Batalkan Pesanan" variant="danger" loading={proses === 'batal'}
                onPress={() => tanya('Batalkan pesanan?', 'Pesanan yang dibatalkan tidak bisa diaktifkan lagi.', 'Batalkan',
                  () => jalankan('batal', () => Api.cancelHomeVisit(auth.token, id)), true)} />
            ) : null}

            {/* Dokter: terima langsung (konfirmasi); tolak dan selesai lewat lembar aksi dengan catatan di atas tombol */}
            {aksiDokter.includes('diterima') ? (
              <Button title="Terima Pesanan" onPress={terima} loading={proses === 'diterima'} style={{ marginBottom: 12 }} />
            ) : null}
            {aksiDokter.includes('selesai') ? (
              <Button title="Tandai Selesai" onPress={() => setLembar('selesai')} style={{ marginBottom: 12 }} />
            ) : null}
            {aksiDokter.includes('ditolak') ? (
              <Button title="Tolak Pesanan" variant="danger" onPress={() => setLembar('ditolak')} disabled={Boolean(proses)} />
            ) : null}
            <Text style={[s.small, { textAlign: 'center', marginTop: 16 }]}>Tarik ke bawah untuk memperbarui status.</Text>
          </View>
        )}
      />
      {lembar ? (
        <LembarAksi judul={lembar === 'selesai' ? 'Tandai kunjungan selesai' : 'Tolak pesanan'} onTutup={() => setLembar('')}
          keterangan={`${h.child_name || 'Pasien'} · ${teksWaktuServer(h.scheduled_at)}`}
          catatan={{
            label: 'Catatan untuk orang tua (boleh kosong)', maks: 1000,
            placeholder: lembar === 'selesai' ? 'Contoh: anak diberi obat penurun panas' : 'Contoh: di luar jangkauan',
          }}
          aksi={[lembar === 'selesai'
            ? { kode: 'selesai', title: 'Tandai selesai', konfirmasi: { judul: 'Tandai selesai?', pesan: 'Kunjungan ini akan tercatat selesai.', ya: 'Ya, selesai' } }
            : { kode: 'ditolak', title: 'Tolak pesanan', variant: 'danger', konfirmasi: { judul: 'Tolak pesanan?', pesan: 'Pesanan ini tidak akan bisa kamu terima lagi.', ya: 'Tolak', bahaya: true } }]}
          onKirim={async (kode, catatan) => {
            const baru = kode === 'selesai' ? await Api.finishHomeVisit(auth.token, id, catatan) : await Api.rejectHomeVisit(auth.token, id, catatan);
            setData(baru);
            setLembar('');
            muatRingkasan();
          }} />
      ) : null}
    </Screen>
  );
}
