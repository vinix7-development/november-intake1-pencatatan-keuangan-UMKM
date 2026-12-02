"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { query, one, transaction } from "@/lib/db";
import { startSession, endSession, requireUser } from "@/lib/session";
import { DEFAULT_CATEGORIES, GROUPS_MASUK, GROUPS_KELUAR, today } from "@/lib/finance";

const text = (f, k) => String(f.get(k) ?? "").trim();
const int = (f, k) => {
  const n = Number(f.get(k));
  return Number.isSafeInteger(n) ? n : NaN;
};

// kembali ke halaman asal dengan pesan. Hanya path internal yang diizinkan.
function back(path, msg) {
  const safe = typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/dasbor";
  const url = new URL(safe, "http://x");
  url.searchParams.delete("ok");
  url.searchParams.delete("err");
  for (const [k, v] of Object.entries(msg)) url.searchParams.set(k, v);
  redirect(url.pathname + url.search);
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

// ---------- akun pengguna ----------

export async function register(form) {
  const biz = text(form, "biz"), owner = text(form, "owner");
  const email = text(form, "email").toLowerCase(), pass = String(form.get("pass") ?? ""), pass2 = String(form.get("pass2") ?? "");

  if (!biz || !owner) back("/daftar", { err: "Nama usaha dan nama pemilik wajib diisi." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back("/daftar", { err: "Format email tidak valid." });
  if (pass.length < 8) back("/daftar", { err: "Kata sandi minimal 8 karakter." });
  if (pass !== pass2) back("/daftar", { err: "Konfirmasi kata sandi tidak sama." });

  const hash = await bcrypt.hash(pass, 10);
  let user;
  try {
    // PRD: usaha + pemilik dibuat dalam satu transaksi database
    user = await transaction(async (db) => {
      const b = (await db.query(`INSERT INTO businesses (name) VALUES ($1) RETURNING id`, [biz])).rows[0];
      const u = (await db.query(
        `INSERT INTO users (business_id, name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, business_id`,
        [b.id, owner, email, hash],
      )).rows[0];
      await db.query(`INSERT INTO accounts (business_id, name) VALUES ($1, 'Kas'), ($1, 'Rekening')`, [b.id]);
      for (const [name, grp] of DEFAULT_CATEGORIES) {
        await db.query(`INSERT INTO categories (business_id, name, grp) VALUES ($1, $2, $3)`, [b.id, name, grp]);
      }
      return u;
    });
  } catch (err) {
    if (err.code === "23505") back("/daftar", { err: "Email sudah terdaftar." });
    throw err;
  }
  await startSession(user.id, user.business_id);
  redirect("/dasbor?ok=" + encodeURIComponent("Pendaftaran berhasil. Isi saldo awal di menu Pengaturan."));
}

export async function login(form) {
  const email = text(form, "email").toLowerCase(), pass = String(form.get("pass") ?? "");

  // PRD: batasi percobaan login. Maksimal 5 gagal dalam 15 menit per email.
  const fails = await one(
    `SELECT COUNT(*)::int AS n FROM login_attempts WHERE lower(email) = $1 AND attempted_at > now() - interval '15 minutes'`,
    [email],
  );
  if (fails.n >= 5) back("/masuk", { err: "Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi." });

  const u = await one(`SELECT id, business_id, password_hash FROM users WHERE lower(email) = $1`, [email]);
  const ok = u && (await bcrypt.compare(pass, u.password_hash));
  if (!ok) {
    await query(`INSERT INTO login_attempts (email) VALUES ($1)`, [email]);
    back("/masuk", { err: "Email atau kata sandi salah." });
  }
  await query(`DELETE FROM login_attempts WHERE lower(email) = $1`, [email]);
  await startSession(u.id, u.business_id);
  redirect("/dasbor");
}

export async function logout() {
  await endSession();
  redirect("/");
}

// ---------- transaksi ----------

export async function addTransaction(form) {
  const me = await requireUser();
  const jenis = text(form, "jenis") === "masuk" ? "masuk" : "keluar";
  const page = jenis === "masuk" ? "/pemasukan" : "/pengeluaran";
  const tanggal = text(form, "tanggal") || today();
  const amount = int(form, "nominal"), categoryId = int(form, "kategori"), accountId = int(form, "akun");

  if (!isDate(tanggal)) back(page, { err: "Tanggal tidak valid." });
  if (!(amount > 0)) back(page, { err: "Nominal harus bilangan bulat lebih dari 0." });

  const table = jenis === "masuk" ? "incomes" : "expenses";
  try {
    // foreign key komposit menolak kategori/akun milik usaha lain atau kategori jenis yang salah
    await query(
      `INSERT INTO ${table} (business_id, account_id, category_id, user_id, amount, note, occurred_on)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [me.business_id, accountId, categoryId, me.id, amount, text(form, "catatan") || null, tanggal],
    );
  } catch (err) {
    if (err.code === "23503") back(page, { err: "Kategori atau akun tidak valid." });
    throw err;
  }
  back(page, { ok: "Transaksi tersimpan." });
}

export async function deleteTransaction(form) {
  const me = await requireUser();
  const jenis = text(form, "jenis") === "masuk" ? "masuk" : "keluar";
  const table = jenis === "masuk" ? "incomes" : "expenses";
  await query(`DELETE FROM ${table} WHERE id = $1 AND business_id = $2`, [int(form, "id"), me.business_id]);
  back(text(form, "back"), { ok: "Transaksi dihapus." });
}

// ---------- kategori, akun, anggaran ----------

export async function addCategory(form) {
  const me = await requireUser();
  const name = text(form, "nama"), grp = text(form, "kelompok"), from = text(form, "back");
  if (!name) back(from, { err: "Nama kategori wajib diisi." });
  if (![...GROUPS_MASUK, ...GROUPS_KELUAR].includes(grp)) back(from, { err: "Kelompok kategori tidak valid." });
  try {
    await query(`INSERT INTO categories (business_id, name, grp) VALUES ($1, $2, $3)`, [me.business_id, name, grp]);
  } catch (err) {
    if (err.code === "23505") back(from, { err: "Nama kategori sudah ada." });
    throw err;
  }
  back(from, { ok: "Kategori ditambahkan." });
}

export async function addAccount(form) {
  const me = await requireUser();
  const name = text(form, "nama"), saldo = int(form, "saldo") || 0;
  if (!name) back("/pengaturan", { err: "Nama akun wajib diisi." });
  try {
    await query(`INSERT INTO accounts (business_id, name, initial_balance) VALUES ($1, $2, $3)`, [me.business_id, name, saldo]);
  } catch (err) {
    if (err.code === "23505") back("/pengaturan", { err: "Nama akun sudah ada." });
    throw err;
  }
  back("/pengaturan", { ok: "Akun ditambahkan." });
}

export async function setInitialBalance(form) {
  const me = await requireUser();
  const saldo = int(form, "saldo");
  if (Number.isNaN(saldo)) back("/pengaturan", { err: "Saldo awal harus bilangan bulat." });
  await query(`UPDATE accounts SET initial_balance = $1 WHERE id = $2 AND business_id = $3`, [saldo, int(form, "id"), me.business_id]);
  back("/pengaturan", { ok: "Saldo awal disimpan." });
}

export async function setBudget(form) {
  const me = await requireUser();
  const month = text(form, "bulan"), limit = int(form, "batas"), from = `/anggaran?bulan=${month}`;
  if (!/^\d{4}-\d{2}$/.test(month)) back("/anggaran", { err: "Bulan tidak valid." });
  if (!(limit > 0)) back(from, { err: "Batas anggaran harus lebih dari 0." });
  // hanya kategori pengeluaran usaha (HPP/operasional) milik usaha ini
  const cat = await one(
    `SELECT id FROM categories WHERE id = $1 AND business_id = $2 AND grp IN ('hpp', 'operasional')`,
    [int(form, "kategori"), me.business_id],
  );
  if (!cat) back(from, { err: "Kategori tidak valid." });
  await query(
    `INSERT INTO budgets (business_id, category_id, month, limit_amount) VALUES ($1, $2, $3::date, $4)
     ON CONFLICT (business_id, category_id, month) DO UPDATE SET limit_amount = EXCLUDED.limit_amount`,
    [me.business_id, cat.id, `${month}-01`, limit],
  );
  back(from, { ok: "Anggaran disimpan." });
}

export async function deleteBudget(form) {
  const me = await requireUser();
  await query(`DELETE FROM budgets WHERE id = $1 AND business_id = $2`, [int(form, "id"), me.business_id]);
  back(text(form, "back"), { ok: "Anggaran dihapus." });
}
