import Link from "next/link";
import Flash from "@/components/Flash";
import { Stat, Rec, BudgetBar } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { accounts, profitLoss, recommendations, budgetUsage, thisMonth, shiftMonth, monthName, rp } from "@/lib/finance";

export const metadata = { title: "Dasbor" };

export default async function Dasbor({ searchParams }) {
  const sp = await searchParams;
  const me = await requireUser();
  const now = thisMonth();
  const months = [shiftMonth(now, -2), shiftMonth(now, -1), now];

  const [acc, trend, recs, budgets] = await Promise.all([
    accounts(me.business_id),
    Promise.all(months.map((m) => profitLoss(me.business_id, m))),
    recommendations(me.business_id, now),
    budgetUsage(me.business_id, now),
  ]);
  const p = trend[2];
  const total = acc.reduce((t, a) => t + a.saldo, 0);
  const max = Math.max(1, ...trend.flatMap((x) => [x.penjualan, x.hpp + x.operasional]));

  return (
    <>
      <h2>Dasbor</h2>
      <Flash sp={sp} />
      <div className="grid">
        <Stat k="Saldo kas & rekening" v={rp(total)} s={acc.map((a) => `${a.name} ${rp(a.saldo)}`).join(" · ")} />
        <Stat k={`Penjualan ${monthName(now, false)}`} v={rp(p.penjualan)} />
        <Stat k="Pengeluaran usaha" v={rp(p.hpp + p.operasional)} s="HPP + operasional" />
        <div className={`card profit ${p.bersih < 0 ? "loss" : ""}`}>
          <div>{p.bersih < 0 ? "Rugi bersih" : "Laba bersih"} {monthName(now, false)}</div>
          <div className="v">{rp(p.bersih)}</div>
        </div>
      </div>
      <div className="split">
        <div className="card">
          <h3>Penjualan (biru) vs pengeluaran usaha (oranye)</h3>
          <div className="cols">
            {months.map((m, i) => {
              const x = trend[i];
              return (
                <div className="col" key={m}>
                  <div>
                    <i style={{ height: `${(x.penjualan / max) * 100}%` }} title={rp(x.penjualan)} />
                    <i className="y" style={{ height: `${((x.hpp + x.operasional) / max) * 100}%` }} title={rp(x.hpp + x.operasional)} />
                  </div>
                  {monthName(m, false)}
                </div>
              );
            })}
          </div>
        </div>
        <div className="card">
          <h3>Rekomendasi</h3>
          {recs.slice(0, 3).map((r) => <Rec key={r[1]} rec={r} />)}
          <Link className="btn alt sm" href="/rekomendasi">Lihat semua</Link>
        </div>
      </div>
      <div className="card">
        <h3>Anggaran {monthName(now)}</h3>
        {budgets.length ? budgets.map((b) => <BudgetBar key={b.id} b={b} />) : <p className="k">Belum ada anggaran. Atur di menu Anggaran.</p>}
      </div>
    </>
  );
}
