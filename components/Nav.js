"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  ["/dasbor", "Dasbor"], ["/pemasukan", "Pemasukan"], ["/pengeluaran", "Pengeluaran"],
  ["/anggaran", "Anggaran"], ["/laba-rugi", "Laba rugi"], ["/rekomendasi", "Rekomendasi"],
  ["/pengaturan", "Pengaturan"],
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav id="nav">
      {PAGES.map(([href, label]) => (
        <Link key={href} href={href} className={path === href ? "on" : ""}>{label}</Link>
      ))}
    </nav>
  );
}
