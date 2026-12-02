import Link from "next/link";
import Flash from "@/components/Flash";
import { login } from "@/app/actions";

export const metadata = { title: "Masuk" };

export default async function Masuk({ searchParams }) {
  const sp = await searchParams;
  return (
    <div className="auth">
      <div className="card">
        <Link className="link" href="/">← Halaman utama</Link>
        <h2>Masuk</h2>
        <Flash sp={sp} />
        <form className="stack" action={login}>
          <label>Email<input type="email" name="email" required autoComplete="email" /></label>
          <label>Kata sandi<input type="password" name="pass" required autoComplete="current-password" /></label>
          <button className="btn">Masuk</button>
        </form>
        <p className="k">
          Belum punya akun? <Link className="link" href="/daftar">Daftar</Link>.<br />
          Akun demo (jika seed-demo.sql dijalankan): demo@umkm.test / demo1234
        </p>
      </div>
    </div>
  );
}
