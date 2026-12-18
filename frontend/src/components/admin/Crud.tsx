"use client";
import { useCallback, useEffect, useState } from "react";
import api from "@/lib/api";

export type Field = {
  k: string; l: string;
  t?: "text" | "number" | "textarea" | "check" | "select" | "file" | "datetime" | "password";
  o?: string | [string, string][]; // لیست ثابت یا نام منبع
  hide?: boolean; // در جدول نمایش داده نشود
  labelField?: string; // فیلد منبع برای نمایش در انتخاب-layer (پیش‌فرض: name)
};
type Props = { title: string; res: string; fields: Field[]; noCreate?: boolean; noDelete?: boolean };

const box = "w-full p-2 rounded bg-[#171A20] border border-[#4A4C47] text-sm";

export default function Crud({ title, res, fields, noCreate, noDelete }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [opts, setOpts] = useState<Record<string, [string, string][]>>({});
  const [form, setForm] = useState<any>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fail = (e: any) => setError(JSON.stringify(e?.response?.data?.error ?? e?.response?.data?.detail ?? e.message));
  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/admin/${res}/`);
      setRows(data.results ?? data);
      for (const f of fields) {
        if (typeof f.o === "string") {
          const { data: optData } = await api.get(`/admin/${f.o}/`);
          const items = optData.results ?? optData;
          const labelField = f.labelField ?? "name";
          setOpts((p) => ({ ...p, [f.k]: items.map((r: any) => [String(r.id), String(r[labelField] ?? r.label ?? r.name ?? r.title ?? r.code ?? "")]) }));
        }
      }
    } catch (e) { fail(e); }
  }, [res]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const options = (f: Field) => (Array.isArray(f.o) ? f.o : opts[f.k] ?? []);

  const save = async () => {
    setBusy(true); setError("");
    const body: any = {};
    for (const f of fields) {
      const v = form[f.k];
      if (f.t === "file") { if (v instanceof File) body[f.k] = v; continue; }
      if (f.t === "password" && !v) continue;
      if (f.t === "check") body[f.k] = !!v;
      else if ((f.t === "number" || f.t === "select") && (v === "" || v == null)) {
        if (form.id) body[f.k] = null;
      } else body[f.k] = v ?? "";
    }
    let payload: any = body;
    let config = {};
    if (Object.values(body).some((v) => v instanceof File)) {
      payload = new FormData();
      Object.entries(body).forEach(([k, v]: any) => payload.append(k, v ?? ""));
      config = { headers: { "Content-Type": "multipart/form-data" } };
    }
    try {
      if (form.id) await api.patch(`/admin/${res}/${form.id}/`, payload, config);
      else await api.post(`/admin/${res}/`, payload, config);
      setForm(null); load();
    } catch (e: any) {
      fail(e);
    } finally { setBusy(false); }
  };

  const remove = async (id: number) => {
    if (!confirm("حذف شود؟")) return;
    setError("");
    try { await api.delete(`/admin/${res}/${id}/`); load(); } catch (e: any) { fail(e); }
  };

  const open = (row: any) => {
    const next = { ...row };
    fields.forEach((f) => {
      if (f.t === "datetime" && next[f.k]) next[f.k] = next[f.k].slice(0, 16);
    });
    setError(""); setForm(next);
  };

  const cell = (row: any, f: Field) => {
    const v = row[f.k];
    if (f.t === "check") return v ? "✓" : "✗";
    if (f.t === "select") return options(f).find((o) => o[0] === String(v))?.[1] ?? "—";
    if (f.t === "file") return v ? <img src={v} alt="" className="w-12 h-12 object-cover" /> : "—";
    if (f.t === "datetime") return v ? new Date(v).toLocaleDateString("fa-IR") : "—";
    return v;
  };

  const cols = fields.filter((f) => !f.hide && f.t !== "password");

  return (
    <div className="space-y-4 mb-10">
      <div className="flex justify-between">
        <h1 className="text-xl font-bold">{title}</h1>
        {!noCreate && (
          <button onClick={() => open(Object.fromEntries(fields.filter((f) => f.k === "is_active").map((f) => [f.k, true])))}
            className="px-4 py-2 bg-[#D6A45F] text-[#171A20] font-bold rounded">+ جدید</button>
          )}
      </div>
      {error && <p className="p-3 rounded bg-[#8D3548]/30 text-sm">{error}</p>}
      {form && (
        <div className="grid md:grid-cols-2 gap-3 p-4 bg-[#292B27] rounded-xl">
          {fields.map((f) => {
            const set = (v: any) => setForm((p: any) => ({ ...p, [f.k]: v }));
            return (
              <label key={f.k} className="text-xs space-y-1">
                <span className="block">{f.l}</span>
                {f.t === "textarea" ? (
                  <textarea className={box} value={form[f.k] ?? ""} onChange={(e) => set(e.target.value)} />
                ) : f.t === "select" ? (
                  <select className={box} value={form[f.k] ?? ""} onChange={(e) => set(e.target.value)}>
                    <option value="">—</option>
                    {options(f).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                ) : f.t === "check" ? (
                  <input type="checkbox" checked={!!form[f.k]} onChange={(e) => set(e.target.checked)} />
                ) : f.t === "file" ? (
                  <input type="file" accept="image/*" className={box} onChange={(e) => set(e.target.files?.[0])} />
                ) : (
                  <input className={box} type={f.t === "datetime" ? "datetime-local" : f.t ?? "text"}
                    value={form[f.k] ?? ""} onChange={(e) => set(e.target.value)} />
                )}
              </label>
            );
          })}
          <div className="md:col-span-2 flex gap-2">
            <button disabled={busy} onClick={save} className="px-4 py-2 bg-[#D6A45F] text-[#171A20] rounded font-bold">ذخیره</button>
            <button onClick={() => setForm(null)} className="px-4 py-2 border rounded">انصراف</button>
          </div>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-right">
          <thead><tr>{cols.map((f) => <th key={f.k} className="p-2">{f.l}</th>)}<th>عملیات</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-[#3A3A37]">
                {cols.map((f) => <td key={f.k} className="p-2">{cell(r, f)}</td>)}
                <td className="whitespace-nowrap">
                  <button onClick={() => open(r)} className="p-2 text-[#D6A45F]">ویرایش</button>
                  {!noDelete && <button onClick={() => remove(r.id)} className="p-2 text-red-400">حذف</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
