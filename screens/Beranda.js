import { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Sharing from 'expo-sharing';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTransaksi } from '../context/TransaksiContext';
import { KATEGORI_KELUAR, labelBulan, rupiah } from '../utils';

const WARNA_GRAFIK = ['#2F80ED', '#F2994A', '#27AE60', '#9B51E0', '#EB5757', '#56CCF2'];

function titikLingkaran(sudut) {
  const radian = (sudut * Math.PI) / 180;
  return {
    x: 100 + 90 * Math.cos(radian),
    y: 100 + 90 * Math.sin(radian),
  };
}

function jalurPie(sudutMulai, besarSudut) {
  const awal = titikLingkaran(sudutMulai);
  const akhir = titikLingkaran(sudutMulai + besarSudut);
  const busurBesar = besarSudut > 180 ? 1 : 0;
  return `M 100 100 L ${awal.x} ${awal.y} A 90 90 0 ${busurBesar} 1 ${akhir.x} ${akhir.y} Z`;
}

function kolomCsv(nilai) {
  const teks = String(nilai ?? '');
  const aman = /^[\t\r ]*[=+\-@]/.test(teks) ? `'${teks}` : teks;
  return `"${aman.replace(/"/g, '""')}"`;
}

export default function Beranda({ navigation }) {
  const {
    bulan,
    daftar,
    anggaran,
    hapus,
    simpanAnggaran,
    bulanLalu,
    bulanDepan,
  } = useTransaksi();
  const [inputAnggaran, setInputAnggaran] = useState({});
  const [mengekspor, setMengekspor] = useState(false);

  useEffect(() => {
    setInputAnggaran(Object.fromEntries(anggaran.map((item) => [item.kategori, String(item.jumlah)])));
  }, [anggaran]);

  const pengeluaran = daftar.filter((t) => t.jenis === 'keluar');
  const totalMasuk = daftar.filter((t) => t.jenis === 'masuk').reduce((s, t) => s + t.jumlah, 0);
  const totalKeluar = pengeluaran.reduce((s, t) => s + t.jumlah, 0);
  const perKategori = {};
  pengeluaran.forEach((t) => {
    perKategori[t.kategori] = (perKategori[t.kategori] ?? 0) + t.jumlah;
  });
  const dataGrafik = Object.entries(perKategori).sort((a, b) => b[1] - a[1]);
  const totalGrafik = dataGrafik.reduce((total, [, nilai]) => total + nilai, 0);
  const anggaranPerKategori = Object.fromEntries(anggaran.map((item) => [item.kategori, item.jumlah]));

  async function simpanBatasAnggaran(kategori) {
    const teks = inputAnggaran[kategori] ?? '';
    const jumlah = teks.trim() === '' ? 0 : Number(teks);
    if (!Number.isSafeInteger(jumlah) || jumlah < 0) {
      Alert.alert('Anggaran tidak valid', 'Masukkan bilangan bulat positif atau 0 untuk menghapus anggaran.');
      return;
    }

    try {
      await simpanAnggaran(kategori, jumlah);
    } catch (error) {
      Alert.alert('Gagal menyimpan anggaran', String(error));
    }
  }

  async function eksporCsv() {
    setMengekspor(true);
    try {
      const baris = [
        ['Tanggal', 'Jenis', 'Kategori', 'Jumlah', 'Catatan'],
        ...daftar.map((item) => [
          item.tanggal,
          item.jenis,
          item.kategori,
          item.jumlah,
          item.catatan,
        ]),
      ];
      const isiCsv = `\uFEFF${baris.map((kolom) => kolom.map(kolomCsv).join(',')).join('\r\n')}`;
      const namaFile = `transaksi-${bulan}.csv`;

      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([isiCsv], { type: 'text/csv;charset=utf-8' }));
        const tautan = document.createElement('a');
        tautan.href = url;
        tautan.download = namaFile;
        document.body.appendChild(tautan);
        tautan.click();
        tautan.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
        return;
      }

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Berbagi tidak tersedia', 'Perangkat ini tidak mendukung fitur berbagi CSV.');
        return;
      }

      const { File, Paths } = await import('expo-file-system');
      const file = new File(Paths.cache, namaFile);
      await file.write(isiCsv);
      await Sharing.shareAsync(file.uri, {
        dialogTitle: `Ekspor transaksi ${labelBulan(bulan)}`,
        mimeType: 'text/csv',
      });
    } catch (error) {
      Alert.alert('Gagal mengekspor CSV', String(error));
    } finally {
      setMengekspor(false);
    }
  }

  function konfirmasiHapus(item) {
    Alert.alert('Hapus transaksi?', `${item.kategori} - ${rupiah(item.jumlah)}`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          hapus(item.id).catch((error) => Alert.alert('Gagal menghapus transaksi', String(error)));
        },
      },
    ]);
  }

  const header = (
    <View>
      <View style={styles.filter}>
        <TouchableOpacity onPress={bulanLalu} style={styles.panah}>
          <Text style={styles.teksPanah}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.bulan}>{labelBulan(bulan)}</Text>
        <TouchableOpacity onPress={bulanDepan} style={styles.panah}>
          <Text style={styles.teksPanah}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.ringkasan}>
        <Text style={styles.labelKecil}>Saldo bulan ini</Text>
        <Text style={styles.saldo}>{rupiah(totalMasuk - totalKeluar)}</Text>
        <View style={styles.baris}>
          <Text style={styles.masuk}>Masuk {rupiah(totalMasuk)}</Text>
          <Text style={styles.keluar}>Keluar {rupiah(totalKeluar)}</Text>
        </View>
      </View>

      <Text style={styles.judulBagian}>Pengeluaran per kategori</Text>
      {dataGrafik.length === 0 ? (
        <Text style={styles.kosong}>Belum ada pengeluaran bulan ini.</Text>
      ) : (
        <View style={styles.pieContainer}>
          <Svg width={200} height={200} viewBox="0 0 200 200">
            {dataGrafik.length === 1 ? (
              <Circle cx="100" cy="100" r="90" fill={WARNA_GRAFIK[0]} />
            ) : (
              dataGrafik.map(([nama, nilai], index) => {
                const sudutMulai = -90 + (360 * dataGrafik
                  .slice(0, index)
                  .reduce((total, [, nilaiSebelumnya]) => total + nilaiSebelumnya, 0)) / totalGrafik;
                const besarSudut = (360 * nilai) / totalGrafik;
                return (
                  <Path
                    key={nama}
                    d={jalurPie(sudutMulai, besarSudut)}
                    fill={WARNA_GRAFIK[index % WARNA_GRAFIK.length]}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                );
              })
            )}
          </Svg>
          <View style={styles.legend}>
            {dataGrafik.map(([nama, nilai], index) => (
              <View key={nama} style={styles.itemLegend}>
                <View style={[styles.titikLegend, { backgroundColor: WARNA_GRAFIK[index % WARNA_GRAFIK.length] }]} />
                <Text style={styles.teksLegend}>
                  {nama}: {rupiah(nilai)} ({Math.round((nilai / totalGrafik) * 100)}%)
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      <Text style={styles.judulBagian}>Anggaran pengeluaran per kategori</Text>
      <View style={styles.kartuAnggaran}>
        {KATEGORI_KELUAR.map((kategori) => {
          const batas = anggaranPerKategori[kategori] ?? 0;
          const terpakai = perKategori[kategori] ?? 0;
          return (
            <View key={kategori} style={styles.barisAnggaran}>
              <Text style={styles.namaAnggaran}>{kategori}</Text>
              <View style={styles.kontrolAnggaran}>
                <TextInput
                  style={styles.inputAnggaran}
                  value={inputAnggaran[kategori] ?? (batas ? String(batas) : '')}
                  onChangeText={(teks) => setInputAnggaran((sebelumnya) => ({
                    ...sebelumnya,
                    [kategori]: teks.replace(/\D/g, ''),
                  }))}
                  keyboardType="numeric"
                  placeholder="Jumlah (Rp)"
                  accessibilityLabel={`Anggaran ${kategori}`}
                />
                <TouchableOpacity style={styles.tombolSimpanAnggaran} onPress={() => simpanBatasAnggaran(kategori)}>
                  <Text style={styles.teksSimpanAnggaran}>Simpan</Text>
                </TouchableOpacity>
              </View>
              {batas > 0 ? (
                <Text style={terpakai > batas ? styles.peringatanAnggaran : styles.detailAnggaran}>
                  {terpakai > batas
                    ? `Anggaran terlampaui sebesar ${rupiah(terpakai - batas)}`
                    : `Terpakai ${rupiah(terpakai)} dari ${rupiah(batas)}`}
                </Text>
              ) : (
                <Text style={styles.detailAnggaran}>
                  {terpakai > 0 ? `Terpakai ${rupiah(terpakai)} · anggaran belum diatur` : 'Anggaran belum diatur'}
                </Text>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.judulDanEkspor}>
        <Text style={styles.judulBagian}>Transaksi</Text>
        <TouchableOpacity style={styles.tombolEkspor} onPress={eksporCsv} disabled={mengekspor}>
          <Text style={styles.teksEkspor}>{mengekspor ? 'Menyiapkan...' : 'Ekspor CSV'}</Text>
        </TouchableOpacity>
      </View>
      {daftar.length > 0 && <Text style={styles.petunjuk}>Tekan untuk mengedit, tekan lama untuk menghapus</Text>}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={daftar}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={<Text style={styles.kosong}>Belum ada transaksi.</Text>}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => navigation.navigate('Tambah', { id: item.id })}
            onLongPress={() => konfirmasiHapus(item)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.kategori}>{item.kategori}</Text>
              <Text style={styles.catatan}>
                {item.tanggal}
                {item.catatan ? `  •  ${item.catatan}` : ''}
              </Text>
            </View>
            <Text style={item.jenis === 'masuk' ? styles.masuk : styles.keluar}>
              {item.jenis === 'masuk' ? '+' : '-'} {rupiah(item.jumlah)}
            </Text>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.tombolTambah} onPress={() => navigation.navigate('Tambah')}>
        <Text style={styles.teksTambah}>+ Tambah</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F7F5' },
  filter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  panah: { paddingHorizontal: 16, paddingVertical: 4 },
  teksPanah: { fontSize: 28, color: '#1B2A41' },
  bulan: { fontSize: 18, fontWeight: '700', color: '#1B2A41' },
  ringkasan: { backgroundColor: '#1B2A41', borderRadius: 12, padding: 20, marginBottom: 24 },
  labelKecil: { color: '#CBD2D9', fontSize: 14 },
  saldo: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', marginVertical: 6 },
  baris: { flexDirection: 'row', justifyContent: 'space-between' },
  masuk: { color: '#1F7A4D', fontWeight: '600' },
  keluar: { color: '#B42318', fontWeight: '600' },
  judulBagian: { fontSize: 17, fontWeight: '700', color: '#1B2A41', marginBottom: 10, marginTop: 8 },
  pieContainer: { alignItems: 'center', marginBottom: 16 },
  legend: { alignSelf: 'stretch', marginTop: 8 },
  itemLegend: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  titikLegend: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  teksLegend: { color: '#52606D', flexShrink: 1 },
  kartuAnggaran: { backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 14, marginBottom: 16 },
  barisAnggaran: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#E4E7EB' },
  namaAnggaran: { color: '#1B2A41', fontWeight: '600', marginBottom: 8 },
  kontrolAnggaran: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inputAnggaran: { flex: 1, borderWidth: 1, borderColor: '#CBD2D9', borderRadius: 7, paddingHorizontal: 10, paddingVertical: 8 },
  tombolSimpanAnggaran: { backgroundColor: '#1B2A41', borderRadius: 7, paddingHorizontal: 12, paddingVertical: 10 },
  teksSimpanAnggaran: { color: '#FFFFFF', fontWeight: '600' },
  detailAnggaran: { color: '#52606D', fontSize: 12, marginTop: 6 },
  peringatanAnggaran: { color: '#B42318', fontSize: 12, fontWeight: '700', marginTop: 6 },
  judulDanEkspor: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tombolEkspor: { backgroundColor: '#E4E7EB', borderRadius: 7, paddingHorizontal: 12, paddingVertical: 9 },
  teksEkspor: { color: '#1B2A41', fontWeight: '600' },
  petunjuk: { fontSize: 12, color: '#7B8794', marginBottom: 8 },
  kosong: { color: '#52606D', marginBottom: 16 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 8, padding: 14, marginBottom: 8 },
  kategori: { fontSize: 16, fontWeight: '600', color: '#1B2A41' },
  catatan: { fontSize: 12, color: '#7B8794', marginTop: 2 },
  tombolTambah: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    backgroundColor: '#1B2A41',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  teksTambah: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
