import Flash from "@/components/Flash";
import { requireUser } from "@/lib/session";
import { addAccount, setInitialBalance, addCategory } from "@/app/actions";
import { accounts, categories, LABEL, rp } from "@/lib/finance";

export const metadata = { title: "Pengaturan" };

export default async function Pengaturan({ searchParams }) {
  const sp = await searchParams;
  const me = await requireUser();
  const [acc, cats] = await Promise.all([accounts(me.business_id), categories(me.business_id)]);

  return (
    <>
      <h2>Pengaturan</h2>
      <Flash sp={sp} />
      <div className="card">
        <h3>Akun kas, rekening, e-wallet</h3>
        <div className="scroll"><table>
          <thead><tr><th>Akun</th><th>Saldo sekarang</th><th>Saldo awal</th></tr></thead>
          <tbody>{acc.map((a) => (
            <tr key={a.id}>
              <td>{a.name}</td><td>{rp(a.saldo)}</td>
              <td>
                <form action={setInitialBalance} className="row-form">
                  <input type="hidden" name="id" value={a.id} />
                  <input type="number" name="saldo" step="1" defaultValue={a.initial_balance} aria-label={`Saldo awal ${a.name}`} />
                  <button className="btn alt sm">Simpan</button>
                </form>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
      <div className="card">
        <h3>Tambah akun</h3>
        <form action={addAccount}>
          <label>Nama akun<input name="nama" required maxLength={60} placeholder="mis. GoPay" /></label>
          <label>Saldo awal<input type="number" name="saldo" step="1" defaultValue={0} /></label>
          <button className="btn">Tambah</button>
        </form>
      </div>
      <div className="card">
        <h3>Kategori</h3>
        <div className="scroll"><table>
          <thead><tr><th>Nama</th><th>Kelompok</th><th>Jenis</th></tr></thead>
          <tbody>{cats.map((c) => <tr key={c.id}><td>{c.name}</td><td>{LABEL[c.grp]}</td><td>{c.kind}</td></tr>)}</tbody>
        </table></div>
        <form action={addCategory} style={{ marginTop: 12 }}>
          <input type="hidden" name="back" value="/pengaturan" />
          <label>Nama<input name="nama" required maxLength={60} /></label>
          <label>Kelompok
            <select name="kelompok">{Object.entries(LABEL).map(([g, l]) => <option key={g} value={g}>{l}</option>)}</select>
          </label>
          <button className="btn alt">Tambah kategori</button>
        </form>
      </div>
    </>
  );
}
