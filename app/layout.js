import "./globals.css";

export const metadata = {
  title: "Aplikasi Pencatatan Keuangan untuk Bisnis UMKM",
  description: "Catat pemasukan dan pengeluaran, atur anggaran, dan lihat laba rugi usaha Anda.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
