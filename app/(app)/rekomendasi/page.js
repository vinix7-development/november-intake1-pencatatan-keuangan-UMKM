import { Rec } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { recommendations, thisMonth, monthName } from "@/lib/finance";

export const metadata = { title: "Rekomendasi" };

export default async function Rekomendasi() {
  const me = await requireUser();
  const month = thisMonth();
  const recs = await recommendations(me.business_id, month);
  return (
    <>
      <h2>Rekomendasi {monthName(month)}</h2>
      <div className="card">
        {recs.map((r) => <Rec key={r[1]} rec={r} />)}
        <p className="k">Dihitung otomatis dari catatan usaha. Bukan nasihat keuangan profesional.</p>
      </div>
    </>
  );
}
