import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";

const T = "Aplikasi Pencatatan Keuangan untuk Bisnis UMKM";
const FITUR = [
  ["💰", "Pemasukan & pengeluaran", "Pisahkan penjualan, modal, belanja bahan, dan biaya operasional."],
  ["🎯", "Anggaran", "Peringatan saat belanja mendekati atau melewati batas."],
  ["📈", "Laba rugi", "Laba kotor dan laba bersih dihitung otomatis."],
  ["💡", "Rekomendasi", "Saran dari catatan usaha Anda sendiri."],
];
const LANGKAH = ["Daftar dengan nama usaha dan email", "Isi saldo awal kas dan rekening", "Catat transaksi, lalu baca laporannya"];

export default async function Home() {
  // pengguna yang sudah login langsung ke dasbor
  if (await getSession().catch(() => null)) redirect("/dasbor");

  return (
    <>
      <header>
        <h1>{T}</h1>
        <div className="acts">
          <Link className="btn alt" href="/masuk">Masuk</Link>
          <Link className="btn" href="/daftar">Daftar</Link>
        </div>
      </header>
      <section className="hero">
        <h2>Tahu untung atau rugi usaha Anda setiap bulan</h2>
        <p>Catat pemasukan dan pengeluaran, atur anggaran, dan lihat laporan laba rugi dalam satu tempat.</p>
        <p><Link className="btn alt" href="/daftar">Daftarkan UMKM Anda</Link></p>
      </section>
      <section className="feat">
        {FITUR.map(([i, h, d]) => (
          <div className="card" key={h}><div className="ic">{i}</div><h3>{h}</h3><p className="k">{d}</p></div>
        ))}
      </section>
      <section className="steps">
        <h2>Cara memulai</h2>
        <div className="feat">
          {LANGKAH.map((s, i) => <div className="card" key={s}><div className="v">{i + 1}</div><p>{s}</p></div>)}
        </div>
      </section>
      <footer>{T} · VINIX7 November Intake 1</footer>
    </>
  );
}
