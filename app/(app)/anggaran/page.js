import Flash from "@/components/Flash";
import { BudgetBar } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { setBudget, deleteBudget } from "@/app/actions";
import { budgetUsage, categories, validMonth, monthName, rp } from "@/lib/finance";

export const metadata = { title: "Anggaran" };

export default async function Anggaran({ searchParams }) {
  const sp = await searchParams;
  const me = await requireUser();
  const month = validMonth(sp?.bulan);
  const [budgets, cats] = await Promise.all([budgetUsage(me.business_id, month), categories(me.business_id)]);
  const usable = cats.filter((c) => c.grp === "hpp" || c.grp === "operasional");

  return (
    <>
      <h2>Anggaran</h2>
      <Flash sp={sp} />
      <div className="card">
        <div className="row">
          <h3>Anggaran {monthName(month)}</h3>
          <form method="get" className="row-form">
            <label>Bulan<input type="month" name="bulan" defaultValue={month} /></label>
            <button className="btn alt sm">Tampilkan</button>
          </form>
        </div>
        {budgets.length ? budgets.map((b) => (
          <div key={b.id}>
            <BudgetBar b={b} />
          </div>
        )) : <p className="k">Belum ada anggaran untuk bulan ini.</p>}
        <p className="k">Peringatan kuning di 80%, merah di atas 100%.</p>
      </div>
      <div className="card">
        <h3>Atur batas bulanan</h3>
        <form action={setBudget}>
          <input type="hidden" name="bulan" value={month} />
          <label>Kategori
            <select name="kategori">{usable.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          <label>Batas bulanan<input type="number" name="batas" min="1" step="1" required /></label>
          <button className="btn">Atur</button>
        </form>
        <p className="k">Mengatur kategori yang sudah punya anggaran akan mengganti batasnya.</p>
      </div>
      {budgets.length ? (
        <div className="card">
          <h3>Hapus anggaran</h3>
          <div className="scroll"><table>
            <thead><tr><th>Kategori</th><th>Batas</th><th></th></tr></thead>
            <tbody>{budgets.map((b) => (
              <tr key={b.id}><td>{b.name}</td><td>{rp(b.limit_amount)}</td><td>
                <form action={deleteBudget} className="inline">
                  <input type="hidden" name="id" value={b.id} />
                  <input type="hidden" name="back" value={`/anggaran?bulan=${month}`} />
                  <button className="btn danger sm">Hapus</button>
                </form>
              </td></tr>
            ))}</tbody>
          </table></div>
        </div>
      ) : null}
    </>
  );
}
