// Tab Profil: data orang tua, ringkasan, layanan yang terhubung, dan keluar
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import * as Api from '../services/ApiService';
import { Icon } from '../components/icons';
import { Avatar, Button, C, Card, F, IconBox, Maskot, Screen, s } from '../components/ui';
import appConfig from '../../app.json';

// Versi aplikasi diambil dari app.json, sama dengan versi APK
export const VERSI_APP = appConfig.expo.version;

function Menu({ icon, label, onPress, buka, tone = 'primary', warna = C.text, panah = true }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, { gap: 16, padding: 8, borderRadius: 16 }, pressed && { backgroundColor: C.bg }]}>
      <IconBox name={icon} tone={tone} size={44} iconSize={22} radius={14} />
      <Text style={{ flex: 1, fontFamily: F.medium, fontSize: 14, color: warna }}>{label}</Text>
      {panah ? (
        <View style={{ transform: [{ rotate: buka ? '90deg' : '0deg' }] }}>
          <Icon name="chevron-right" size={20} color={C.muted} />
        </View>
      ) : null}
    </Pressable>
  );
}

export function AkunScreen({ navigation }) {
  const { auth, logout } = useAuth();
  const u = auth.user;
  const [jumlah, setJumlah] = useState({ anak: '-', ukur: '-' });
  const [tentang, setTentang] = useState(false);

  useFocusEffect(useCallback(() => {
    let aktif = true;
    Promise.all([Api.getChildren(auth.token), Api.countMeasurements(auth.token)])
      .then(([anak, ukur]) => aktif && setJumlah({ anak: anak.length, ukur }))
      .catch(() => {});
    return () => { aktif = false; };
  }, [auth.token]));

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.tabContent}>
        <Text style={[s.h1, { marginBottom: 16 }]}>Profil</Text>
        <Card style={{ alignItems: 'center', padding: 18, paddingTop: 30, borderRadius: 28, overflow: 'hidden' }}>
          <View style={{
            position: 'absolute', top: -170, width: 560, height: 240, borderRadius: 280, backgroundColor: C.orangeLight,
          }} />
          <View style={{ borderWidth: 4, borderColor: C.white, borderRadius: 42 }}>
            <Avatar name={u.name || u.email} size={76} />
          </View>
          <Text style={[s.h2, { marginTop: 10 }]}>{u.name || '-'}</Text>
          <Text style={[s.muted, { fontSize: 13, marginTop: 4 }]}>{u.email}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, alignSelf: 'stretch' }}>
            <View style={[s.row, { flex: 1, gap: 12, height: 44, borderRadius: 16, paddingHorizontal: 14, backgroundColor: C.blueLight }]}>
              <Text style={{ fontFamily: F.judul, fontSize: 18, color: '#2563B8' }}>{jumlah.anak}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 11, color: '#2563B8' }}>Anak terdaftar</Text>
            </View>
            <View style={[s.row, { flex: 1, gap: 12, height: 44, borderRadius: 16, paddingHorizontal: 14, backgroundColor: C.greenLight }]}>
              <Text style={{ fontFamily: F.judul, fontSize: 18, color: C.greenText }}>{jumlah.ukur}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 11, color: C.greenText }}>Pengukuran</Text>
            </View>
          </View>
        </Card>

        <Card style={{ padding: 10, borderRadius: 28 }}>
          <Menu icon="baby" tone="green" label="Data anak" onPress={() => navigation.navigate('Anakku')} />
          <Menu icon="check" tone="yellow" label="Kuis Gizi" onPress={() => navigation.navigate('KuisGizi')} />
          <Menu icon="info" tone="red" label="Tentang JejakTumbuh" buka={tentang} onPress={() => setTentang((v) => !v)} />
          {tentang ? (
            <View style={{ paddingHorizontal: 8, paddingBottom: 8, paddingTop: 4 }}>
              <Text style={[s.muted, { lineHeight: 18 }]}>
                Pemantauan tumbuh kembang anak usia 0 sampai 18 tahun. Status gizi dihitung dengan standar WHO
                dan Permenkes No. 2 Tahun 2020.
              </Text>
              <Text style={[s.small, { marginTop: 10 }]}>Versi aplikasi</Text>
              <Text style={[s.body, { fontSize: 12, lineHeight: 18 }]}>{VERSI_APP}</Text>
              <Text style={[s.small, { marginTop: 6 }]}>JejakTumbuh API</Text>
              <Text style={[s.body, { fontSize: 12, lineHeight: 18 }]}>{Api.API_URL}</Text>
              {Api.MITRA.filter((m) => m.baseUrl).map((m) => (
                <View key={m.key} style={{ marginTop: 6 }}>
                  <Text style={s.small}>{m.nama}</Text>
                  <Text style={[s.body, { fontSize: 12, lineHeight: 18 }]}>{m.baseUrl ? m.baseUrl + m.path : 'belum diatur'}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </Card>

        <View style={{ alignItems: 'flex-end', marginTop: 2, marginRight: 24, marginBottom: 8 }}>
          <Maskot pose="halo" size={64} />
        </View>
        <Button title="Keluar" variant="danger" onPress={logout} />
        <Text style={[s.small, { textAlign: 'center', marginTop: 14 }]}>JejakTumbuh versi {VERSI_APP}</Text>
      </ScrollView>
    </Screen>
  );
}
