import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { one } from "./db";

const COOKIE = "umkm_sesi";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET belum diisi atau kurang dari 32 karakter. Lihat .env.example.");
  }
  return s;
}

const sign = (data) => crypto.createHmac("sha256", secret()).update(data).digest("base64url");

// isi cookie: userId.businessId.kedaluwarsa.tanda-tangan
export async function startSession(userId, businessId) {
  const data = `${userId}.${businessId}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  const store = await cookies();
  store.set(COOKIE, `${data}.${sign(data)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getSession() {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [userId, businessId, exp, sig] = parts;
  const expected = sign(`${userId}.${businessId}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return { userId: Number(userId), businessId: Number(businessId) };
}

// dipakai di halaman yang wajib login
export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/masuk");
  const me = await one(
    `SELECT u.id, u.name, u.email, u.role, b.id AS business_id, b.name AS business_name
       FROM users u JOIN businesses b ON b.id = u.business_id
      WHERE u.id = $1 AND u.business_id = $2`,
    [s.userId, s.businessId],
  );
  if (!me) redirect("/masuk");
  return me;
}
