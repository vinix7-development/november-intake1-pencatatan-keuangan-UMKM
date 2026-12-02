import { query, one } from "./db";

export const LABEL = {
  penjualan: "Penjualan",
  pendapatan_lain: "Pendapatan lain",
  modal: "Setoran modal",
  hpp: "HPP (bahan/barang)",
  operasional: "Operasional",
  prive: "Prive (diambil pemilik)",
};
export const GROUPS_MASUK = ["penjualan", "pendapatan_lain", "modal"];
export const GROUPS_KELUAR = ["hpp", "operasional", "prive"];

export const DEFAULT_CATEGORIES = [
  ["Penjualan toko", "penjualan"], ["Pendapatan lain", "pendapatan_lain"], ["Modal pemilik", "modal"],
  ["Bahan baku", "hpp"], ["Gaji", "operasional"], ["Sewa", "operasional"], ["Listrik & air", "operasional"],
  ["Transport", "operasional"], ["Promosi", "operasional"], ["Ambil pribadi", "prive"],
];

const NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
  "Agustus", "September", "Oktober", "November", "Desember"];

export const rp = (n) => (n < 0 ? "-" : "") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID");

// server bisa berjalan di zona waktu UTC (Vercel), jadi tanggal dihitung di zona WIB
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}
export const thisMonth = () => today().slice(0, 7);

export function validMonth(m) {
  return typeof m === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? m : thisMonth();
}
export function shiftMonth(m, delta) {
  const [y, n] = m.split("-").map(Number);
  const d = new Date(Date.UTC(y, n - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}
export function monthName(m, withYear = true) {
  const [y, n] = m.split("-").map(Number);
  return NAMA_BULAN[n - 1] + (withYear ? ` ${y}` : "");
}

export async function categories(businessId) {
  return query(`SELECT id, name, grp, kind FROM categories WHERE business_id = $1 ORDER BY grp, name`, [businessId]);
}

export async function accounts(businessId) {
  return query(
    `SELECT a.id, a.name, a.initial_balance, s.saldo
       FROM accounts a JOIN v_saldo_akun s ON s.account_id = a.id
      WHERE a.business_id = $1 ORDER BY a.id`,
    [businessId],
  );
}

// laba rugi satu bulan, dari view v_laba_rugi + prive
export async function profitLoss(businessId, month) {
  const r = await one(
    `SELECT penjualan, hpp, beban_operasional, pendapatan_lain, laba_bersih
       FROM v_laba_rugi WHERE business_id = $1 AND bulan = $2::date`,
    [businessId, `${month}-01`],
  );
  const prive = await one(
    `SELECT COALESCE(SUM(e.amount), 0) AS total FROM expenses e
       JOIN categories c ON c.id = e.category_id
      WHERE e.business_id = $1 AND c.grp = 'prive'
        AND e.occurred_on >= $2::date AND e.occurred_on < ($2::date + interval '1 month')`,
    [businessId, `${month}-01`],
  );
  const s = r?.penjualan ?? 0, h = r?.hpp ?? 0, o = r?.beban_operasional ?? 0, l = r?.pendapatan_lain ?? 0;
  return { penjualan: s, hpp: h, operasional: o, lain: l, kotor: s - h, bersih: r?.laba_bersih ?? 0, prive: prive.total };
}

export function plRows(p) {
  return [
    ["Penjualan", p.penjualan], ["HPP", -p.hpp], ["Laba kotor", p.kotor],
    ["Beban operasional", -p.operasional], ["Pendapatan lain", p.lain], ["Laba bersih", p.bersih],
  ];
}

// anggaran bulan tertentu + berapa yang sudah terpakai
export async function budgetUsage(businessId, month) {
  return query(
    `SELECT b.id, b.category_id, c.name, b.limit_amount,
            COALESCE((SELECT SUM(e.amount) FROM expenses e
                       WHERE e.category_id = b.category_id AND e.business_id = b.business_id
                         AND e.occurred_on >= b.month AND e.occurred_on < b.month + interval '1 month'), 0) AS spent
       FROM budgets b JOIN categories c ON c.id = b.category_id
      WHERE b.business_id = $1 AND b.month = $2::date
      ORDER BY c.name`,
    [businessId, `${month}-01`],
  );
}

// aturan rekomendasi sesuai PRD bagian 6. warna: r = bahaya, y = peringatan, g = aman, n = info
export async function recommendations(businessId, month) {
  const count = await one(
    `SELECT (SELECT COUNT(*) FROM incomes WHERE business_id = $1 AND occurred_on >= $2::date AND occurred_on < $2::date + interval '1 month')
          + (SELECT COUNT(*) FROM expenses WHERE business_id = $1 AND occurred_on >= $2::date AND occurred_on < $2::date + interval '1 month') AS n`,
    [businessId, `${month}-01`],
  );
  if (!count.n) {
    return [["n", "Mulai mencatat", "Catat penjualan dan pengeluaran bulan ini agar rekomendasi bisa dihitung."]];
  }
  const p = await profitLoss(businessId, month);
  const q = await profitLoss(businessId, shiftMonth(month, -1));
  const out = [];

  if (p.bersih < 0) out.push(["r", "Usaha rugi bulan ini", `Rugi ${rp(-p.bersih)}. Periksa pengeluaran terbesar.`]);
  else if (p.penjualan && p.bersih / p.penjualan < 0.1)
    out.push(["y", "Margin laba tipis", `Laba bersih hanya ${((p.bersih / p.penjualan) * 100).toFixed(1)}% dari penjualan. Tinjau harga jual dan HPP.`]);

  for (const b of await budgetUsage(businessId, month)) {
    const x = b.spent / b.limit_amount;
    if (x > 1) out.push(["r", `Anggaran ${b.name} terlewati`, `Terpakai ${Math.round(x * 100)}%. Tahan belanja kategori ini.`]);
    else if (x >= 0.8) out.push(["y", `Anggaran ${b.name} hampir habis`, `Terpakai ${Math.round(x * 100)}%.`]);
  }

  if (q.operasional && p.operasional > q.operasional * 1.2)
    out.push(["y", "Beban operasional naik", `Naik ${Math.round((p.operasional / q.operasional - 1) * 100)}% dari bulan lalu. Cek kategori yang naik.`]);
  if (p.prive > 0 && p.prive > p.bersih)
    out.push(["r", "Prive melebihi laba", `Diambil ${rp(p.prive)}, laba bersih ${rp(p.bersih)}. Kurangi pengambilan pribadi.`]);

  return out.length ? out : [["g", "Kondisi aman", "Tidak ada aturan peringatan yang terpicu bulan ini."]];
}
