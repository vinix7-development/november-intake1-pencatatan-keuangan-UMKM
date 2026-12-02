// pesan berhasil/gagal dari server action (dibawa lewat ?ok= atau ?err= di URL)
export default function Flash({ sp }) {
  if (sp?.err) return <div className="flash err" role="alert">{sp.err}</div>;
  if (sp?.ok) return <div className="flash ok" role="status">{sp.ok}</div>;
  return null;
}
