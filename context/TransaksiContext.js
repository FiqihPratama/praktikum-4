import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { bulanIni, geserBulan } from '../utils';

// Context = "papan pengumuman" yang bisa dibaca semua layar,
// jadi data tidak perlu dioper manual dari layar ke layar (props drilling).
const TransaksiContext = createContext(null);

export function TransaksiProvider({ children }) {
  const db = useSQLiteContext();
  const [bulan, setBulan] = useState(bulanIni()); // bulan yang sedang ditampilkan
  const [daftar, setDaftar] = useState([]);       // transaksi pada bulan itu
  const [anggaran, setAnggaran] = useState([]);

  const muat = useCallback(async () => {
    const [baris, daftarAnggaran] = await Promise.all([
      db.getAllAsync(
        'SELECT * FROM transaksi WHERE substr(tanggal, 1, 7) = ? ORDER BY tanggal DESC, id DESC',
        [bulan]
      ),
      db.getAllAsync('SELECT kategori, jumlah FROM anggaran WHERE bulan = ?', [bulan]),
    ]);
    setDaftar(baris);
    setAnggaran(daftarAnggaran);
  }, [db, bulan]);

  // Muat ulang setiap kali bulan berubah
  useEffect(() => {
    muat();
  }, [muat]);

  async function tambah({ jenis, jumlah, kategori, catatan, tanggal }) {
    await db.runAsync(
      'INSERT INTO transaksi (jenis, jumlah, kategori, catatan, tanggal) VALUES (?, ?, ?, ?, ?)',
      [jenis, jumlah, kategori, catatan, tanggal]
    );
    // Pindah ke bulan transaksi baru agar langsung terlihat
    const bulanBaru = tanggal.slice(0, 7);
    if (bulanBaru === bulan) await muat();
    else setBulan(bulanBaru);
  }

  const ambilById = useCallback(
    (id) => db.getFirstAsync('SELECT * FROM transaksi WHERE id = ?', [id]),
    [db]
  );

  async function ubah(id, { jenis, jumlah, kategori, catatan, tanggal }) {
    const hasil = await db.runAsync(
      'UPDATE transaksi SET jenis = ?, jumlah = ?, kategori = ?, catatan = ?, tanggal = ? WHERE id = ?',
      [jenis, jumlah, kategori, catatan, tanggal, id]
    );
    if (hasil.changes === 0) throw new Error('Transaksi tidak ditemukan.');

    const bulanBaru = tanggal.slice(0, 7);
    if (bulanBaru === bulan) await muat();
    else setBulan(bulanBaru);
  }

  async function hapus(id) {
    await db.runAsync('DELETE FROM transaksi WHERE id = ?', [id]);
    await muat();
  }

  async function simpanAnggaran(kategori, jumlah) {
    if (!Number.isSafeInteger(jumlah) || jumlah < 0) {
      throw new Error('Anggaran harus berupa bilangan bulat positif atau nol.');
    }

    if (jumlah === 0) {
      await db.runAsync('DELETE FROM anggaran WHERE bulan = ? AND kategori = ?', [bulan, kategori]);
    } else {
      await db.runAsync(
        `INSERT INTO anggaran (bulan, kategori, jumlah) VALUES (?, ?, ?)
         ON CONFLICT (bulan, kategori) DO UPDATE SET jumlah = excluded.jumlah`,
        [bulan, kategori, jumlah]
      );
    }
    await muat();
  }

  const nilai = {
    bulan,
    daftar,
    anggaran,
    tambah,
    ubah,
    hapus,
    ambilById,
    simpanAnggaran,
    bulanLalu: () => setBulan(geserBulan(bulan, -1)),
    bulanDepan: () => setBulan(geserBulan(bulan, 1)),
  };

  return <TransaksiContext.Provider value={nilai}>{children}</TransaksiContext.Provider>;
}

// Hook buatan sendiri agar layar cukup menulis: const { daftar } = useTransaksi();
export function useTransaksi() {
  return useContext(TransaksiContext);
}
