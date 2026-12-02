import { requireUser } from "@/lib/session";
import { profitLoss, plRows, validMonth, monthName, rp } from "@/lib/finance";

export const metadata = { title: "Laba rugi" };

export default async function LabaRugi({ searchParams }) {
  const sp = await searchParams;
  const me = await requireUser();
  const month = validMonth(sp?.bulan);
  const p = await profitLoss(me.business_id, month);

  return (
    <>
      <h2>Laba rugi</h2>
      <div className="card">
        <div className="row">
          <form method="get" className="row-form">
            <label>Bulan<input type="month" name="bulan" defaultValue={month} /></label>
            <button className="btn alt sm">Tampilkan</button>
          </form>
          {/* unduhan CSV dibuat oleh route handler app/api/laba-rugi/route.js */}
          <a className="btn alt" href={`/api/laba-rugi?bulan=${month}`} download>Ekspor CSV</a>
        </div>
      </div>
      <div className="card">
        <h3>{monthName(month)}</h3>
        <div className="scroll"><table>
          <thead><tr><th>Pos</th><th>Nominal</th></tr></thead>
          <tbody>{plRows(p).map(([k, v]) => k.startsWith("Laba")
            ? <tr key={k}><td><b>{k}</b></td><td><b>{rp(v)}</b></td></tr>
            : <tr key={k}><td>{k}</td><td>{rp(v)}</td></tr>)}
          </tbody>
        </table></div>
        <p className="k">Prive {rp(p.prive)} dan setoran modal tidak dihitung dalam laba.</p>
      </div>
    </>
  );
}
