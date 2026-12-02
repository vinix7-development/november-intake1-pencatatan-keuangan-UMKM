import Ledger from "@/components/Ledger";

export const metadata = { title: "Pemasukan" };

export default async function Page({ searchParams }) {
  return <Ledger jenis="masuk" sp={await searchParams} />;
}
