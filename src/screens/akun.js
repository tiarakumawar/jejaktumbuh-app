// Tab Profil: data orang tua, ringkasan, layanan yang terhubung, dan keluar
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import * as Api from '../services/ApiService';
import { Icon } from '../components/icons';
import { Avatar, C, Card, F, IconBox, Screen, s } from '../components/ui';
import appConfig from '../../app.json';

// Versi aplikasi diambil dari app.json, sama dengan versi APK
export const VERSI_APP = appConfig.expo.version;

function Menu({ icon, label, onPress, buka, tone = 'primary', warna = C.text, panah = true }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, { gap: 14, padding: 8, borderRadius: 14 }, pressed && { backgroundColor: C.bg }]}>
      <IconBox name={icon} tone={tone} size={40} iconSize={20} />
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
        <Card style={{ alignItems: 'center', padding: 20 }}>
          <Avatar name={u.name || u.email} size={76} />
          <Text style={[s.h2, { fontSize: 18, marginTop: 8 }]}>{u.name || '-'}</Text>
          <Text style={[s.muted, { fontSize: 13, marginTop: 4 }]}>{u.email}</Text>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, alignSelf: 'stretch' }}>
            <View style={s.stat}>
              <Text style={s.statValue}>{jumlah.anak}</Text>
              <Text style={s.statLabel}>Anak terdaftar</Text>
            </View>
            <View style={s.stat}>
              <Text style={s.statValue}>{jumlah.ukur}</Text>
              <Text style={s.statLabel}>Pengukuran</Text>
            </View>
          </View>
        </Card>

        <Card style={{ padding: 8 }}>
          <Menu icon="baby" label="Data anak" onPress={() => navigation.navigate('Anakku')} />
          <Menu icon="activity" label="Layanan Aiko" onPress={() => navigation.navigate('Mitra', { key: 'mitra2' })} />
          <Menu icon="info" label="Tentang JejakTumbuh" buka={tentang} onPress={() => setTentang((v) => !v)} />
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

        <Card style={{ padding: 8 }}>
          <Menu icon="logout" label="Keluar" tone="red" warna={C.danger} panah={false} onPress={logout} />
        </Card>
        <Text style={[s.small, { textAlign: 'center' }]}>JejakTumbuh versi {VERSI_APP}</Text>
      </ScrollView>
    </Screen>
  );
}
