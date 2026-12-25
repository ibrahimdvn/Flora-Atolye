"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Mail } from "lucide-react";
import { districts, displayDate, displaySlot, istanbulDay, money } from "@/lib/types";
import { api, errorMessage } from "@/lib/client";
import { useShop } from "./shop-shell";
import { CopyCode } from "./copy-code";
export function Checkout() {
  const { cart, catalog, clear, openCart } = useShop();
  const [date, setDate] = useState(() => istanbulDay(1));
  const [slot, setSlot] = useState("");
  const [times, setTimes] = useState<{ slot: string; remaining: number }[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const requestKey = useRef("");
  useEffect(() => {
    let cancelled = false;
    api<{ slot: string; remaining: number }[]>("availability?date=" + date).then(result => {
      if (!cancelled) { setTimes(result); setSlot(result.find(t => t.remaining > 0)?.slot || ""); }
    }).catch(e => { if (!cancelled) { setTimes([]); setError(errorMessage(e)); } });
    return () => { cancelled = true; };
  }, [date]);
  const total = cart.reduce((n, i) => n + (catalog.find(p => p.id === i.productId)?.price || 0) * i.quantity, 0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    if (!slot) { setError("Lütfen uygun bir teslimat saati seçin."); return; }
    setBusy(true); setError("");
    if (!requestKey.current) requestKey.current = crypto.randomUUID();
    const form = new FormData(e.currentTarget);
    try {
      const result = await api<{ code: string }>("orders", {
        requestKey: requestKey.current, items: cart, name: form.get("name"), phone: form.get("phone"),
        address: form.get("address"), district: form.get("district"), date, slot, note
      });
      setCode(result.code); clear(); window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  if (code) return <main className="narrow-page success-page"><div className="success-icon"><Check /></div>
    <p className="eyebrow">SİPARİŞ ONAYI</p><h1>Siparişiniz alındı.</h1><p>Atölyemiz siparişinizi hazırlamaya başlayacak. Aşamaları takip kodunuzla görebilirsiniz.</p>
    <div className="code-box"><span>Takip kodunuz</span><CopyCode code={code} /></div>
    <Link href={"/takip?code=" + code} className="button primary">Siparişi takip et <ArrowRight size={18} /></Link>
    <Link href="/" className="text-link">Vitrine dön</Link>
  </main>;
  if (!cart.length) return <main className="narrow-page"><p className="eyebrow">TESLİMAT</p><h1>Sepetiniz boş.</h1><p>Devam etmek için koleksiyonumuzdan bir ürün seçin.</p><Link href="/" className="button primary">Koleksiyona dön <ArrowRight size={18} /></Link></main>;
  return <main className="page-wrap checkout-page">
    <Link href="/" className="back-link"><ArrowLeft size={16} /> Vitrine dön</Link>
    <p className="eyebrow">SİPARİŞ</p><h1>Teslimat bilgileri</h1>
    <div className="checkout-layout"><form onSubmit={submit} className="checkout-form">
      <section className="form-section"><h2><span>01</span> Alıcı bilgileri</h2>
        <div className="field-row"><label>Ad soyad<input name="name" required minLength={3} maxLength={100} autoComplete="name" placeholder="Alıcının adı ve soyadı" /></label>
        <label>Telefon<input name="phone" required type="tel" autoComplete="tel" placeholder="05xx xxx xx xx" maxLength={20} /></label></div>
        <label>İlçe<select name="district" aria-label="İlçe" required defaultValue=""><option value="" disabled>İlçe seçin</option>{districts.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>Açık adres<textarea name="address" required minLength={10} maxLength={400} autoComplete="street-address" placeholder="Mahalle, sokak, bina ve daire bilgileri" rows={3} /></label>
      </section>
      <section className="form-section"><h2><span>02</span> Teslimat zamanı</h2>
        <label>Gün<input type="date" required value={date} min={istanbulDay(1)} max={istanbulDay(30)} onChange={e => { setDate(e.target.value); setTimes([]); setSlot(""); setError(""); }} /></label>
        <fieldset className="slot-field"><legend>Saat aralığı</legend><div className="slot-options">
          {times.map(t => <label className={slot === t.slot ? "slot chosen" : "slot"} key={t.slot}><input type="radio" name="slot" value={t.slot} checked={slot === t.slot} disabled={!t.remaining} onChange={() => setSlot(t.slot)} />{displaySlot(t.slot)}{!t.remaining && " · Dolu"}</label>)}
        </div>{!times.length && <p className="muted">Uygun saatler yükleniyor.</p>}</fieldset>
      </section>
      <section className="form-section"><h2><span>03</span> Not kartı</h2>
        <label>Mesajınız <textarea value={note} maxLength={200} rows={3} onChange={e => setNote(e.target.value)} placeholder="Sevdiklerinize birkaç içten söz..." /></label>
        <div className="note-preview"><Mail size={20} /><div><small>KART ÖNİZLEMESİ · {note.length}/200</small><p>{note || "Mesajınız burada görünecek."}</p></div></div>
      </section>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary full" disabled={busy || !slot}>{busy ? "Sipariş oluşturuluyor…" : "Siparişi oluştur"} <ArrowRight size={18} /></button>
      <p className="form-hint">Ödeme teslimat sırasında alınır. Siparişiniz oluşturulduğunda bir takip kodu verilir.</p>
    </form>
    <aside className="order-summary"><div className="summary-heading"><h2>Sipariş özeti</h2><button className="text-link" onClick={openCart}>Düzenle</button></div>
      {cart.map(i => { const p = catalog.find(x => x.id === i.productId); return <div className="cart-line" key={i.productId}>
        {p && <img src={p.image} alt="" />}<div className="cart-line-content"><strong>{p?.name || "Mevcut değil"}</strong><span>{i.quantity} adet</span></div><b>{money((p?.price || 0) * i.quantity)}</b>
      </div>; })}
      <div className="cart-total"><span>Toplam</span><strong>{money(total)}</strong></div>
      <p className="form-hint">Teslimat ücreti fiyata dahildir.</p>
    </aside></div>
  </main>;
}
