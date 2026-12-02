import Flash from "@/components/Flash";
import { Empty } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { query } from "@/lib/db";
import { addTransaction, deleteTransaction, addCategory } from "@/app/actions";
import { categories, accounts, LABEL, GROUPS_MASUK, GROUPS_KELUAR, validMonth, monthName, today, rp } from "@/lib/finance";

// dipakai halaman Pemasukan (jenis="masuk") dan Pengeluaran (jenis="keluar")
export default async function Ledger({ jenis, sp }) {
  const me = await requireUser();
  const masuk = jenis === "masuk";
  const groups = masuk ? GROUPS_MASUK : GROUPS_KELUAR;
  const month = validMonth(sp?.bulan);
  const path = masuk ? "/pemasukan" : "/pengeluaran";

  const [cats, acc, rows] = await Promise.all([
    categories(me.business_id),
    accounts(me.business_id),
    query(
      `SELECT t.id, t.occurred_on, t.amount, t.note, c.name AS category, c.grp, a.name AS account
         FROM ${masuk ? "incomes" : "expenses"} t
         JOIN categories c ON c.id = t.category_id
         JOIN accounts a ON a.id = t.account_id
        WHERE t.business_id = $1 AND t.occurred_on >= $2::date AND t.occurred_on < $2::date + interval '1 month'
        ORDER BY t.occurred_on DESC, t.id DESC`,
      [me.business_id, `${month}-01`],
    ),
  ]);
  const total = rows.reduce((t, r) => t + r.amount, 0);

  return (
    <>
      <h2>{masuk ? "Pemasukan" : "Pengeluaran"}</h2>
      <Flash sp={sp} />
      <div className="card">
        <h3>Catat {masuk ? "pemasukan" : "pengeluaran"}</h3>
        <form action={addTransaction}>
          <input type="hidden" name="jenis" value={jenis} />
          <label>Tanggal<input type="date" name="tanggal" defaultValue={today()} required /></label>
          <label>Kategori
            <select name="kategori" required>
              {groups.map((g) => (
                <optgroup key={g} label={LABEL[g]}>
                  {cats.filter((c) => c.grp === g).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label>Nominal<input type="number" name="nominal" min="1" step="1" required /></label>
          <label>{masuk ? "Masuk ke" : "Dibayar dari"}
            <select name="akun">{acc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          </label>
          <label>Catatan<input name="catatan" maxLength={200} /></label>
          <button className="btn">Simpan</button>
        </form>
      </div>

      <div className="card">
        <div className="row">
          <h3>{monthName(month)} · total {rp(total)}</h3>
          <form method="get" className="row-form">
            <label>Bulan<input type="month" name="bulan" defaultValue={month} /></label>
            <button className="btn alt sm">Tampilkan</button>
          </form>
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th>Tanggal</th><th>Kategori</th><th>Kelompok</th><th>Akun</th><th>Catatan</th><th>Nominal</th><th></th></tr></thead>
            <tbody>
              {rows.length ? rows.map((t) => (
                <tr key={t.id}>
                  <td>{t.occurred_on}</td><td>{t.category}</td><td>{LABEL[t.grp]}</td><td>{t.account}</td>
                  <td>{t.note}</td><td>{rp(t.amount)}</td>
                  <td>
                    <form action={deleteTransaction} className="inline">
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="jenis" value={jenis} />
                      <input type="hidden" name="back" value={`${path}?bulan=${month}`} />
                      <button className="btn danger sm">Hapus</button>
                    </form>
                  </td>
                </tr>
              )) : <Empty cols={7} />}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h3>Tambah kategori</h3>
        <form action={addCategory}>
          <input type="hidden" name="back" value={path} />
          <label>Nama<input name="nama" required maxLength={60} /></label>
          <label>Kelompok
            <select name="kelompok">{groups.map((g) => <option key={g} value={g}>{LABEL[g]}</option>)}</select>
          </label>
          <button className="btn alt">Tambah</button>
        </form>
      </div>
    </>
  );
}
