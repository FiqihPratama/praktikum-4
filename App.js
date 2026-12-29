import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SQLiteProvider } from 'expo-sqlite';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { initDb } from './db';
import { TransaksiProvider } from './context/TransaksiContext';
import Beranda from './screens/Beranda';
import Tambah from './screens/Tambah';

const Stack = createNativeStackNavigator();

function Memuat() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#1B2A41" />
    </View>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Memuat />}>
      <SQLiteProvider databaseName="keuangan.db" onInit={initDb} useSuspense>
        <TransaksiProvider>
          <NavigationContainer>
            <StatusBar style="dark" />
            <Stack.Navigator>
              <Stack.Screen name="Beranda" component={Beranda} options={{ title: 'Catatan Keuangan' }} />
              <Stack.Screen
                name="Tambah"
                component={Tambah}
                options={({ route }) => ({
                  title: route.params?.id ? 'Edit Transaksi' : 'Tambah Transaksi',
                })}
              />
            </Stack.Navigator>
          </NavigationContainer>
        </TransaksiProvider>
      </SQLiteProvider>
    </Suspense>
  );
}
