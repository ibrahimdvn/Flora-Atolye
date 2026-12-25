"use client";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, PackageSearch } from "lucide-react";
import { api, errorMessage } from "@/lib/client";
import { displayDate, displaySlot, statuses, type Tracking as TrackingData } from "@/lib/types";
import { CopyCode } from "./copy-code";
export function Tracking({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode);
  const [order, setOrder] = useState<TrackingData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!initialCode) return;
    let cancelled = false;
    api<TrackingData>("track?code=" + encodeURIComponent(initialCode)).then(o => { if (!cancelled) setOrder(o); }).catch(e => { if (!cancelled) setError(errorMessage(e)); });
    return () => { cancelled = true; };
  }, [initialCode]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setOrder(null);
    try { setOrder(await api<TrackingData>("track?code=" + encodeURIComponent(code.trim()))); }
    catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  return <main className="narrow-page tracking-page">
    <p className="eyebrow">SİPARİŞLERİNİZ</p><h1>Sipariş takibi</h1>
    <p>Sipariş oluştururken verilen takip kodunu girerek teslimatınızın durumunu görebilirsiniz.</p>
    <form onSubmit={submit} className="tracking-form"><label>Takip kodu<input required value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="FL-XXXXXXXXXXXX" maxLength={30} /></label>
      <button className="button primary" disabled={busy}>{busy ? "Sorgulanıyor…" : "Sorgula"} <ArrowRight size={18} /></button></form>
    {error && <p className="error" role="alert">{error}</p>}
    {order && <section className="tracking-result"><div className="tracking-title"><PackageSearch /><div><p className="eyebrow">SİPARİŞ DURUMU</p><h2>{order.status}</h2></div></div>
      <CopyCode code={order.code} />
      <p>Teslimat · {displayDate(order.date)} · {displaySlot(order.slot)}</p>
      <ol className="timeline">{statuses.map((s, i) => {
        const event = order.history.find(e => e.status === s);
        return <li className={event ? "done" : ""} key={s}><span className="timeline-dot">{event ? <Check size={15} /> : i + 1}</span><div><strong>{s}</strong>{event && <small>{displayDate(event.at)}</small>}</div></li>;
      })}</ol>
    </section>}
  </main>;
}
