import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTransaksi } from '../context/TransaksiContext';
import { KATEGORI_KELUAR, KATEGORI_MASUK, hariIni } from '../utils';

export default function Tambah({ navigation, route }) {
  const { tambah, ubah, ambilById } = useTransaksi();
  const id = route?.params?.id;
  const modeEdit = id !== undefined && id !== null;

  const [jenis, setJenis] = useState('keluar');
  const [jumlah, setJumlah] = useState('');
  const [kategori, setKategori] = useState(KATEGORI_KELUAR[0]);
  const [catatan, setCatatan] = useState('');
  const [tanggal, setTanggal] = useState(hariIni());
  const [memuatTransaksi, setMemuatTransaksi] = useState(modeEdit);
  const [kesalahanMuat, setKesalahanMuat] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    if (!modeEdit) return undefined;

    let aktif = true;
    setMemuatTransaksi(true);
    setKesalahanMuat('');
    ambilById(id)
      .then((transaksi) => {
        if (!aktif) return;
        if (!transaksi) {
          setKesalahanMuat('Transaksi tidak ditemukan.');
          return;
        }
        setJenis(transaksi.jenis);
        setJumlah(String(transaksi.jumlah));
        setKategori(transaksi.kategori);
        setCatatan(transaksi.catatan ?? '');
        setTanggal(transaksi.tanggal);
      })
      .catch((error) => {
        if (aktif) setKesalahanMuat(`Gagal memuat transaksi: ${String(error)}`);
      })
      .finally(() => {
        if (aktif) setMemuatTransaksi(false);
      });

    return () => {
      aktif = false;
    };
  }, [ambilById, id, modeEdit]);

  const daftarKategori = jenis === 'keluar' ? KATEGORI_KELUAR : KATEGORI_MASUK;

  function pilihJenis(j) {
    setJenis(j);
    // Kategori ikut diganti karena daftarnya berbeda
    setKategori(j === 'keluar' ? KATEGORI_KELUAR[0] : KATEGORI_MASUK[0]);
  }

  async function simpan() {
    if (memuatTransaksi || kesalahanMuat) return;

    // Validasi input: hapus semua yang bukan digit, lalu ubah ke angka
    const angka = Number(jumlah.replace(/\D/g, ''));
    if (!Number.isSafeInteger(angka) || angka <= 0) {
      Alert.alert('Jumlah tidak valid', 'Masukkan jumlah lebih dari 0.');
      return;
    }
    const cocokTanggal = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
    const tanggalValid = cocokTanggal && (() => {
      const [, tahun, bulan, hari] = cocokTanggal.map(Number);
      const tanggalUji = new Date(Date.UTC(tahun, bulan - 1, hari));
      return tanggalUji.getUTCFullYear() === tahun
        && tanggalUji.getUTCMonth() === bulan - 1
        && tanggalUji.getUTCDate() === hari;
    })();
    if (!tanggalValid) {
      Alert.alert('Tanggal tidak valid', 'Gunakan format YYYY-MM-DD, contoh 2026-11-30.');
      return;
    }

    setMenyimpan(true);
    try {
      const data = { jenis, jumlah: angka, kategori, catatan: catatan.trim(), tanggal };
      if (modeEdit) await ubah(id, data);
      else await tambah(data);
      navigation.goBack();
    } catch (e) {
      Alert.alert(modeEdit ? 'Gagal memperbarui' : 'Gagal menyimpan', String(e));
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
      {memuatTransaksi && (
        <View style={styles.status}>
          <ActivityIndicator color="#1B2A41" />
          <Text style={styles.teksStatus}>Memuat transaksi...</Text>
        </View>
      )}
      {!!kesalahanMuat && <Text style={styles.kesalahan}>{kesalahanMuat}</Text>}

      {/* Pilih jenis */}
      <View style={styles.baris}>
        {[['keluar', 'Pengeluaran'], ['masuk', 'Pemasukan']].map(([nilai, label]) => (
          <TouchableOpacity
            key={nilai}
            style={[styles.pilihan, jenis === nilai && styles.pilihanAktif]}
            onPress={() => pilihJenis(nilai)}
          >
            <Text style={[styles.teksPilihan, jenis === nilai && styles.teksPilihanAktif]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Jumlah (Rp)</Text>
      <TextInput style={styles.input} value={jumlah} onChangeText={setJumlah} keyboardType="numeric" placeholder="Contoh: 25000" />

      <Text style={styles.label}>Kategori</Text>
      <View style={[styles.baris, { flexWrap: 'wrap' }]}>
        {daftarKategori.map((k) => (
          <TouchableOpacity key={k} style={[styles.chip, kategori === k && styles.pilihanAktif]} onPress={() => setKategori(k)}>
            <Text style={[styles.teksPilihan, kategori === k && styles.teksPilihanAktif]}>{k}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Catatan (opsional)</Text>
      <TextInput style={styles.input} value={catatan} onChangeText={setCatatan} placeholder="Contoh: makan siang" />

      <Text style={styles.label}>Tanggal (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={tanggal} onChangeText={setTanggal} placeholder="2026-11-30" />

      <TouchableOpacity
        style={[styles.simpan, (menyimpan || memuatTransaksi || !!kesalahanMuat) && styles.simpanNonaktif]}
        onPress={simpan}
        disabled={menyimpan || memuatTransaksi || !!kesalahanMuat}
      >
        <Text style={styles.teksSimpan}>
          {menyimpan ? 'Menyimpan...' : modeEdit ? 'Simpan Perubahan' : 'Simpan'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F7F5' },
  baris: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  pilihan: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 8, backgroundColor: '#E4E7EB' },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#E4E7EB' },
  pilihanAktif: { backgroundColor: '#1B2A41' },
  teksPilihan: { color: '#1B2A41', fontWeight: '600' },
  teksPilihanAktif: { color: '#FFFFFF' },
  label: { fontSize: 14, color: '#52606D', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD2D9',
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    padding: 14,
    fontSize: 16,
    marginBottom: 20,
  },
  simpan: { backgroundColor: '#1B2A41', borderRadius: 8, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  simpanNonaktif: { opacity: 0.6 },
  teksSimpan: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  teksStatus: { color: '#52606D' },
  kesalahan: { color: '#B42318', marginBottom: 16 },
});
