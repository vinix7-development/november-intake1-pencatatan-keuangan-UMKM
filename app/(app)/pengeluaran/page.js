import Ledger from "@/components/Ledger";

export const metadata = { title: "Pengeluaran" };

export default async function Page({ searchParams }) {
  return <Ledger jenis="keluar" sp={await searchParams} />;
}
