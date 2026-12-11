// JejakTumbuh: aplikasi pemantauan tumbuh kembang anak
// Tamu (belum login): beranda tamu, artikel, fasilitas, Cek Jajanan, Kuis Gizi, Masuk, Daftar.
// Navigasi setelah login: Stack (detail, form) + Bottom Tab yang berbeda per peran akun:
// - orang tua: Beranda, Anakku, Fasilitas, Agenda, Akun
// - petugas:   Jadwal, Layanan, Anak, Akun
// - dokter:    Home Service, Konsultasi, Pasien, Akun
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold,
} from '@expo-google-fonts/poppins';
import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AnakProvider } from './src/context/AnakContext';
import { AjakMasukScreen, LoginScreen, RegisterScreen, StatusAkunScreen } from './src/screens/auth';
import { FITUR_BUTUH_AKUN } from './src/utils/menu';
import { CekJajanScreen, SimpanJajanScreen } from './src/screens/jajan';
import { KuisGiziScreen } from './src/screens/kuis';
import {
  ArtikelDetailScreen, ArtikelScreen, BerandaScreen, BerandaTamuScreen, FasilitasDetailScreen, FasilitasScreen,
} from './src/screens/info';
import {
  AnakDetailScreen, AnakkuScreen, HasilPengukuranScreen, TambahAnakScreen, TambahPengukuranScreen,
} from './src/screens/anak';
import { AkunScreen, EditProfilScreen, GantiPasswordScreen } from './src/screens/akun';
import { AgendaScreen, BuatJadwalScreen, JadwalDetailScreen } from './src/screens/agenda';
import { HomeServiceDetailScreen, PesanHomeServiceScreen } from './src/screens/homeService';
import { BukaKonsultasiScreen, KonsultasiDetailScreen } from './src/screens/konsultasi';
import {
  AnakDasarScreen, AnakPetugasScreen, FormLayananScreen, JadwalPetugasScreen, LayananPetugasScreen,
} from './src/screens/petugas';
import { HomeDokterScreen, KonsulDokterScreen, PasienScreen } from './src/screens/dokter';
import { FormJamScreen, JamLayananScreen, JamPraktikScreen, ProfilDokterScreen } from './src/screens/jamPraktik';
import { Icon } from './src/components/icons';
import { C, F, Loading, TAB_BAR, posisiTabBar, s } from './src/components/ui';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Warna ikon tab yang tidak aktif mengikuti desain Bottom Nav v2
const TAB = {
  // orang tua
  Beranda: { label: 'Beranda', icon: 'home', warna: C.blue, component: BerandaScreen },
  Anakku: { label: 'Anakku', icon: 'baby', warna: C.green, component: AnakkuScreen },
  Fasilitas: { label: 'Fasilitas', icon: 'map-pin', warna: C.blue, component: FasilitasScreen },
  Agenda: { label: 'Agenda', icon: 'calendar', warna: C.orange, component: AgendaScreen },
  // petugas
  JadwalPetugas: { label: 'Jadwal', icon: 'calendar', warna: C.blue, component: JadwalPetugasScreen },
  LayananPetugas: { label: 'Layanan', icon: 'activity', warna: C.green, component: LayananPetugasScreen },
  AnakPetugas: { label: 'Anak', icon: 'baby', warna: C.orange, component: AnakPetugasScreen },
  // dokter
  HomeDokter: { label: 'Home Service', icon: 'home', warna: C.green, component: HomeDokterScreen },
  KonsulDokter: { label: 'Konsultasi', icon: 'mail', warna: C.orange, component: KonsulDokterScreen },
  Pasien: { label: 'Pasien', icon: 'baby', warna: C.blue, component: PasienScreen },
  // semua peran
  Akun: { label: 'Akun', icon: 'user', warna: C.danger, component: AkunScreen },
  StatusAkun: { label: 'Status', icon: 'clock', warna: C.orange, component: StatusAkunScreen },
};

const TAB_PERAN = {
  orang_tua: ['Beranda', 'Anakku', 'Fasilitas', 'Agenda', 'Akun'],
  // Dokter dan petugas yang belum diverifikasi admin (atau ditolak): aksi peran dikunci
  belum_aktif: ['StatusAkun', 'Akun'],
  petugas: ['JadwalPetugas', 'LayananPetugas', 'AnakPetugas', 'Akun'],
  dokter: ['HomeDokter', 'KonsulDokter', 'Pasien', 'Akun'],
};

// Bottom nav melayang: tab aktif berupa pil kuning berisi ikon + label,
// tab lain berupa lingkaran krem berisi ikon berwarna
function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const banyak = state.routes.length > 4; // 5 tab: sedikit lebih rapat supaya muat di layar kecil
  const ukuran = banyak ? 40 : 44;
  return (
    <View style={[{
      position: 'absolute', left: banyak ? 14 : 20, right: banyak ? 14 : 20, bottom: posisiTabBar(insets.bottom),
      height: TAB_BAR.tinggi, borderRadius: 34, backgroundColor: C.white, paddingHorizontal: banyak ? 10 : 12,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    }, s.shadowCard]}>
      {state.routes.map((route, i) => {
        const fokus = state.index === i;
        const t = TAB[route.name];
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: fokus }}
            accessibilityLabel={t.label}
            onPress={() => {
              const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!fokus && !e.defaultPrevented) navigation.navigate(route.name, route.params);
            }}
            style={{
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: ukuran,
              minWidth: ukuran, paddingHorizontal: fokus ? (banyak ? 12 : 16) : 0, borderRadius: ukuran / 2,
              backgroundColor: fokus ? C.primary : C.bg, flexShrink: 1,
            }}
          >
            <Icon name={t.icon} size={banyak ? 20 : 22} color={fokus ? C.text : t.warna} />
            {fokus ? (
              <Text style={{ fontFamily: F.judulSemi, fontSize: banyak ? 13 : 14, color: C.text }} numberOfLines={1}>{t.label}</Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function Tabs() {
  const { role, statusAkun } = useAuth();
  const kunci = statusAkun === 'aktif' ? role : 'belum_aktif';
  const daftar = TAB_PERAN[kunci] || TAB_PERAN.orang_tua;
  return (
    // backBehavior firstRoute: tombol kembali Android dari tab mana pun pulang ke tab pertama (Beranda untuk orang tua)
    <Tab.Navigator key={kunci} backBehavior="firstRoute" tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      {daftar.map((nama) => <Tab.Screen key={nama} name={nama} component={TAB[nama].component} />)}
    </Tab.Navigator>
  );
}

function Root() {
  const { auth, loading } = useAuth();
  if (loading) return <Loading />;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
      {auth ? (
        <>
          <Stack.Screen name="Tabs" component={Tabs} />
          <Stack.Screen name="Artikel" component={ArtikelScreen} />
          <Stack.Screen name="ArtikelDetail" component={ArtikelDetailScreen} />
          <Stack.Screen name="FasilitasDetail" component={FasilitasDetailScreen} />
          <Stack.Screen name="KuisGizi" component={KuisGiziScreen} />
          <Stack.Screen name="CekJajan" component={CekJajanScreen} />
          <Stack.Screen name="SimpanJajan" component={SimpanJajanScreen} />
          <Stack.Screen name="AnakDetail" component={AnakDetailScreen} />
          <Stack.Screen name="TambahAnak" component={TambahAnakScreen} />
          <Stack.Screen name="TambahPengukuran" component={TambahPengukuranScreen} />
          <Stack.Screen name="HasilPengukuran" component={HasilPengukuranScreen} />
          <Stack.Screen name="EditProfil" component={EditProfilScreen} />
          <Stack.Screen name="GantiPassword" component={GantiPasswordScreen} />
          <Stack.Screen name="BuatJadwal" component={BuatJadwalScreen} />
          <Stack.Screen name="JadwalDetail" component={JadwalDetailScreen} />
          <Stack.Screen name="PesanHomeService" component={PesanHomeServiceScreen} />
          <Stack.Screen name="HomeServiceDetail" component={HomeServiceDetailScreen} />
          <Stack.Screen name="BukaKonsultasi" component={BukaKonsultasiScreen} />
          <Stack.Screen name="KonsultasiDetail" component={KonsultasiDetailScreen} />
          <Stack.Screen name="FormLayanan" component={FormLayananScreen} />
          <Stack.Screen name="AnakDasar" component={AnakDasarScreen} />
          <Stack.Screen name="JamPraktik" component={JamPraktikScreen} />
          <Stack.Screen name="JamLayanan" component={JamLayananScreen} />
          <Stack.Screen name="FormJam" component={FormJamScreen} />
          <Stack.Screen name="ProfilDokter" component={ProfilDokterScreen} />
        </>
      ) : (
        <>
          {/* Tamu: beranda khusus tamu dengan fitur yang tidak butuh akun */}
          <Stack.Screen name="BerandaTamu" component={BerandaTamuScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="Artikel" component={ArtikelScreen} />
          <Stack.Screen name="ArtikelDetail" component={ArtikelDetailScreen} />
          <Stack.Screen name="Fasilitas" component={FasilitasScreen} initialParams={{ kembali: true }} />
          <Stack.Screen name="FasilitasDetail" component={FasilitasDetailScreen} />
          <Stack.Screen name="CekJajan" component={CekJajanScreen} />
          <Stack.Screen name="KuisGizi" component={KuisGiziScreen} />
          {/* Layar yang butuh akun diganti ajakan masuk */}
          {Object.keys(FITUR_BUTUH_AKUN).map((nama) => <Stack.Screen key={nama} name={nama} component={AjakMasukScreen} />)}
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  const [fontSiap] = useFonts({
    Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, Fredoka_600SemiBold, Fredoka_700Bold,
  });
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AnakProvider>
          <NavigationContainer>
            <StatusBar style="dark" />
            {fontSiap ? <Root /> : <Loading />}
          </NavigationContainer>
        </AnakProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
