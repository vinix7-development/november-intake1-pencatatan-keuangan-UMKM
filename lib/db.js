import pg from "pg";

// BIGINT (20), NUMERIC (1700) -> number; DATE (1082) -> teks "YYYY-MM-DD" (tanpa geser zona waktu)
pg.types.setTypeParser(20, (v) => Number(v));
pg.types.setTypeParser(1700, (v) => Number(v));
pg.types.setTypeParser(1082, (v) => v);

function makePool() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL belum diisi. Lihat .env.example.");
  }
  const url = new URL(raw);
  // sslmode di URL akan menimpa pengaturan ssl di bawah, jadi dibuang
  url.searchParams.delete("sslmode");
  const local = ["localhost", "127.0.0.1", "db"].includes(url.hostname);

  return new pg.Pool({
    connectionString: url.toString(),
    // Supabase wajib SSL; Postgres di Docker lokal tidak
    ssl: local ? false : { rejectUnauthorized: false },
    // fungsi serverless: koneksi sedikit saja, pooler Supabase yang mengatur sisanya
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
}

// simpan pool di globalThis supaya tidak dibuat ulang setiap hot-reload saat development
export function pool() {
  if (!globalThis.__umkmPool) globalThis.__umkmPool = makePool();
  return globalThis.__umkmPool;
}

export async function query(text, params = []) {
  const res = await pool().query(text, params);
  return res.rows;
}

export async function one(text, params = []) {
  const rows = await query(text, params);
  return rows[0] ?? null;
}

// jalankan beberapa query sebagai satu transaksi: berhasil semua atau batal semua
export async function transaction(fn) {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
