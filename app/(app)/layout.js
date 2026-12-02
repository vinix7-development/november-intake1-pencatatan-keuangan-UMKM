import Nav from "@/components/Nav";
import { requireUser } from "@/lib/session";
import { logout } from "@/app/actions";

// semua halaman di folder (app) wajib login
export default async function AppLayout({ children }) {
  const me = await requireUser();
  return (
    <>
      <header>
        <h1>Aplikasi Pencatatan Keuangan untuk Bisnis UMKM</h1>
        <div className="acts">
          <span className="k">{me.business_name} · {me.name}</span>
          <form action={logout}><button className="btn alt sm">Keluar</button></form>
        </div>
      </header>
      <div className="menu"><Nav /></div>
      <main>{children}</main>
    </>
  );
}
