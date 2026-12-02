import { getSession } from "@/lib/session";
import { profitLoss, plRows, validMonth } from "@/lib/finance";

export const dynamic = "force-dynamic";

// cegah formula injection saat CSV dibuka di Excel
const cell = (v) => {
  let s = String(v);
  if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function GET(request) {
  const s = await getSession();
  if (!s) return new Response("Harus login", { status: 401 });
  const month = validMonth(new URL(request.url).searchParams.get("bulan"));
  const p = await profitLoss(s.businessId, month);
  const rows = [["pos", "nominal"], ...plRows(p), ["Prive (tidak mengurangi laba)", p.prive]];
  const csv = rows.map((r) => r.map(cell).join(",")).join("\n");
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="laba-rugi-${month}.csv"`,
    },
  });
}
