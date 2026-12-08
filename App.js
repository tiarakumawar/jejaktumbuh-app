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

const TAB = {
  Beranda: { label: 'Beranda', icon: 'home' },
  Anakku: { label: 'Anak', icon: 'baby' },
  Layanan: { label: 'Fasilitas', icon: 'map-pin' },
  Akun: { label: 'Profil', icon: 'user' },
};

// Bottom nav melayang: tab aktif berupa pil biru berisi ikon + label
function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{
      position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 12) + 8,
      height: 72, borderRadius: 36, backgroundColor: C.white, paddingHorizontal: 10,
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
              flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12,
              paddingHorizontal: fokus ? 18 : 14, borderRadius: 999,
              backgroundColor: fokus ? C.primary : 'transparent',
            }}
          >
            <Icon name={t.icon} size={22} color={fokus ? C.white : C.muted} />
            {fokus ? <Text style={{ fontFamily: F.semibold, fontSize: 13, color: C.white }}>{t.label}</Text> : null}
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
  const [fontSiap] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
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
