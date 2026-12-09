// JejakTumbuh: aplikasi pemantauan tumbuh kembang anak
// Navigasi: Stack (login, detail, form) + Bottom Tab (Beranda, Anak, Fasilitas, Profil)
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
import { LoginScreen, RegisterScreen } from './src/screens/auth';
import { CekJajanScreen } from './src/screens/jajan';
import { KuisGiziScreen } from './src/screens/kuis';
import {
  ArtikelDetailScreen, ArtikelScreen, BerandaScreen, FasilitasDetailScreen, LayananScreen,
} from './src/screens/info';
import {
  AnakDetailScreen, AnakkuScreen, HasilPengukuranScreen, TambahAnakScreen, TambahPengukuranScreen,
} from './src/screens/anak';
import { AkunScreen } from './src/screens/akun';
import { Icon } from './src/components/icons';
import { C, F, Loading, s } from './src/components/ui';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Warna ikon tab yang tidak aktif mengikuti desain Bottom Nav v2
const TAB = {
  Beranda: { label: 'Beranda', icon: 'home', warna: C.blue },
  Anakku: { label: 'Anak', icon: 'baby', warna: C.green },
  Layanan: { label: 'Fasilitas', icon: 'map-pin', warna: C.blue },
  Akun: { label: 'Profil', icon: 'user', warna: C.danger },
};

// Bottom nav melayang: tab aktif berupa pil kuning berisi ikon + label,
// tab lain berupa lingkaran krem berisi ikon berwarna
function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{
      position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 12) + 12,
      height: 68, borderRadius: 34, backgroundColor: C.white, paddingHorizontal: 12,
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
              flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44,
              minWidth: 44, paddingHorizontal: fokus ? 16 : 0, borderRadius: 22,
              backgroundColor: fokus ? C.primary : C.bg,
            }}
          >
            <Icon name={t.icon} size={22} color={fokus ? C.text : t.warna} />
            {fokus ? <Text style={{ fontFamily: F.judulSemi, fontSize: 14, color: C.text }}>{t.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Beranda" component={BerandaScreen} />
      <Tab.Screen name="Anakku" component={AnakkuScreen} />
      <Tab.Screen name="Layanan" component={LayananScreen} />
      <Tab.Screen name="Akun" component={AkunScreen} />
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
          <Stack.Screen name="AnakDetail" component={AnakDetailScreen} />
          <Stack.Screen name="TambahAnak" component={TambahAnakScreen} />
          <Stack.Screen name="TambahPengukuran" component={TambahPengukuranScreen} />
          <Stack.Screen name="HasilPengukuran" component={HasilPengukuranScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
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
        <NavigationContainer>
          <StatusBar style="dark" />
          {fontSiap ? <Root /> : <Loading />}
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
