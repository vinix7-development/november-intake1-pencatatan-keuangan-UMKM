import Link from "next/link";
import Flash from "@/components/Flash";
import { register } from "@/app/actions";

export const metadata = { title: "Daftar UMKM" };

export default async function Daftar({ searchParams }) {
  const sp = await searchParams;
  return (
    <div className="auth">
      <div className="card">
        <Link className="link" href="/">← Halaman utama</Link>
        <h2>Daftar UMKM</h2>
        <Flash sp={sp} />
        <form className="stack" action={register}>
          <label>Nama usaha<input name="biz" required /></label>
          <label>Nama pemilik<input name="owner" required /></label>
          <label>Email<input type="email" name="email" required autoComplete="email" /></label>
          <label>Kata sandi (minimal 8)<input type="password" name="pass" minLength={8} required autoComplete="new-password" /></label>
          <label>Ulangi kata sandi<input type="password" name="pass2" required autoComplete="new-password" /></label>
          <button className="btn">Daftar</button>
        </form>
        <p className="k">Sudah punya akun? <Link className="link" href="/masuk">Masuk</Link>.</p>
      </div>
    </div>
  );
}
