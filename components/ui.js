import { rp } from "@/lib/finance";

export function Stat({ k, v, s }) {
  return (
    <div className="card">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      {s ? <div className="k">{s}</div> : null}
    </div>
  );
}

export function Bar({ label, right, pct, tone = "" }) {
  return (
    <>
      <div className="row"><span>{label}</span><span className="k">{right}</span></div>
      <div className="bar"><i className={tone} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} /></div>
    </>
  );
}

export function Rec({ rec: [tone, head, msg] }) {
  return <div className={`rec ${tone}`}><b>{head}</b><div>{msg}</div></div>;
}

export function BudgetBar({ b }) {
  const pct = (b.spent / b.limit_amount) * 100;
  const tone = pct > 100 ? "r" : pct >= 80 ? "y" : "";
  return (
    <Bar
      label={<>{b.name} <span className={`tag ${tone || "g"}`}>{Math.round(pct)}%</span></>}
      right={`${rp(b.spent)} dari ${rp(b.limit_amount)}`}
      pct={pct}
      tone={tone}
    />
  );
}

export function Empty({ cols }) {
  return <tr><td colSpan={cols} className="k">Belum ada data.</td></tr>;
}
