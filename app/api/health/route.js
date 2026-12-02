import { one } from "@/lib/db";

// selalu dijalankan saat diminta (bukan halaman statis hasil build)
export const dynamic = "force-dynamic";

// cek cepat setelah deploy: buka /api/health di browser
export async function GET() {
  const body = {
    app: "umkm-keuangan",
    time: new Date().toISOString(),
    env: {
      DATABASE_URL: process.env.DATABASE_URL ? "terisi" : "KOSONG",
      SESSION_SECRET: (process.env.SESSION_SECRET?.length ?? 0) >= 32 ? "terisi" : "KOSONG / kurang dari 32 karakter",
    },
    db: "belum dicek",
  };
  try {
    const r = await one("SELECT current_setting('server_version') AS version, (SELECT COUNT(*) FROM businesses)::int AS usaha");
    body.db = `ok (PostgreSQL ${r.version}, ${r.usaha} usaha terdaftar)`;
  } catch (err) {
    body.db = "GAGAL: " + err.message;
    console.error("[health] koneksi database gagal:", err);
  }
  const ok = body.db.startsWith("ok") && body.env.SESSION_SECRET === "terisi";
  return Response.json({ status: ok ? "ok" : "error", ...body }, { status: ok ? 200 : 503 });
}
