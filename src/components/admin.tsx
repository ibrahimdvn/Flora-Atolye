"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Boxes, ClipboardList, Clock3, LayoutDashboard, LogOut, Package, Plus, RefreshCw, Search, Trash2, Truck } from "lucide-react";
import { Brand } from "./brand";
import { Modal } from "./modal";
import { ProductCreate } from "./product-create";
import { api, errorMessage, notifyCatalog } from "@/lib/client";
import { displayDate, displaySlot, istanbulDay, money, statuses, type Order, type Product } from "@/lib/types";
type Data = { orders: Order[]; products: Product[] };
export function Admin({ demo }: { demo: boolean }) {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<"orders" | "inventory">("orders");
  const [filter, setFilter] = useState("Tümü");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [restoreStock, setRestoreStock] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [creating, setCreating] = useState(false);
  const refresh = useCallback(async () => {
    try { setData(await api<Data>("admin")); }
    catch (e) { setData(null); if (errorMessage(e) !== "Yönetici girişi gerekli.") setError(errorMessage(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let cancelled = false;
    api<Data>("admin").then(result => { if (!cancelled) setData(result); })
      .catch(e => { if (!cancelled && errorMessage(e) !== "Yönetici girişi gerekli.") setError(errorMessage(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);
  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const password = new FormData(e.currentTarget).get("password");
    try { await api("login", { password }); await refresh(); }
    catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  async function signOut() {
    try { await api("logout", {}); setData(null); setSelected(null); setError(""); }
    catch (e) { setError(errorMessage(e)); }
  }
  async function advance(order: Order) {
    setBusy(true); setError("");
    try {
      await api("admin/status", { code: order.code, expected: order.status });
      setSelected(null); await refresh();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  async function payment(order: Order, retry = false) {
    setBusy(true); setError("");
    try {
      await api(retry ? "admin/payment-retry" : "admin/payment", { code: order.code });
      setSelected(null); await refresh();
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  async function inventory(p: Product, stock: number, active: boolean) {
    setBusy(true); setError("");
    try { await api("admin/inventory/" + p.id, { stock, active }); notifyCatalog(); await refresh(); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  }
  function confirmDelete(order: Order) {
    setDeleteError("");
    setRestoreStock(order.status === "Alındı");
    setDeleteTarget(order);
  }
  async function removeOrder() {
    if (!deleteTarget || busy) return;
    setBusy(true); setDeleteError("");
    try {
      await api("admin/delete", { code: deleteTarget.code, expected: deleteTarget.status, restoreStock });
      setDeleteTarget(null);
      await refresh();
    } catch (e) { setDeleteError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  if (loading) return <main className="admin-login"><p>Panel yükleniyor…</p></main>;
  if (!data) return <main className="admin-login"><Link href="/" className="brand-link"><Brand /></Link>
    <div className="login-card"><p className="eyebrow">İŞLETME PANELİ</p><h1>Atölye girişi</h1>
      <p>Siparişleri ve ürün stoklarını yönetmek için giriş yapın.</p>
      <form onSubmit={signIn}><label>Yönetici parolası<input name="password" type="password" required autoComplete="current-password" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary full" disabled={busy}>Giriş yap <ArrowRight size={18} /></button>
      </form>{demo && <p className="form-hint">Yerel demo parolası <strong>flora-demo-2026</strong></p>}
    </div><Link href="/" className="text-link">Vitrine dön <ArrowUpRight size={16} /></Link>
  </main>;
  const orders = data.orders;
  const visible = orders.filter(o => (filter === "Tümü" || o.status === filter) &&
    (o.code + " " + o.name).toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR")));
  const pending = orders.filter(o => o.status === "Alındı" || o.status === "Hazırlanıyor").length;
  const today = orders.filter(o => o.date === istanbulDay() && o.status !== "Teslim Edildi").length;
  const courier = orders.filter(o => o.status === "Kuryede").length;
  return <main className="admin-layout">
    <aside className="admin-sidebar"><Link href="/" className="brand-link"><Brand /></Link>
      <p className="eyebrow">YÖNETİM</p><nav>
        <button className={view === "orders" ? "side-active" : ""} onClick={() => setView("orders")}><LayoutDashboard size={19} /> Siparişler</button>
        <button className={view === "inventory" ? "side-active" : ""} onClick={() => setView("inventory")}><Boxes size={19} /> Ürün ve stok</button>
      </nav><div className="side-bottom"><Link href="/"><ArrowUpRight size={18} /> Vitrine git</Link><button onClick={signOut}><LogOut size={18} /> Çıkış yap</button></div>
    </aside>
    <div className="admin-main"><div className="admin-heading"><div><p className="eyebrow">FLORA ATÖLYE / OPERASYON</p><h1>{view === "orders" ? "Sipariş yönetimi" : "Ürün ve stok"}</h1></div>
      <button className="outline-button" onClick={() => { setError(""); void refresh(); }}><RefreshCw size={16} /> Yenile</button></div>
      {error && <p className="error" role="alert">{error}</p>}
      {view === "orders" ? <>
        <div className="metrics">
          <div><ClipboardList /><span>Toplam sipariş</span><strong>{orders.length}</strong></div>
          <div><Clock3 /><span>Hazırlık bekleyen</span><strong>{pending}</strong></div>
          <div><Package /><span>Bugün teslimat</span><strong>{today}</strong></div>
          <div><Truck /><span>Kuryede</span><strong>{courier}</strong></div>
        </div>
        <section className="admin-panel"><div className="panel-title"><h2>Gelen siparişler</h2><span>{visible.length} kayıt</span></div>
          <div className="admin-filters"><label className="search-input"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Kod veya alıcı ara" aria-label="Sipariş ara" /></label>
          <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Duruma göre filtrele">{["Tümü", ...statuses].map(s => <option key={s}>{s}</option>)}</select></div>
          <div className="table-scroll"><table><thead><tr><th>Sipariş</th><th>Alıcı</th><th>Teslimat</th><th>Durum</th><th>Tutar</th><th></th></tr></thead>
          <tbody>{visible.map(o => <tr key={o.code}><td className="code-cell">{o.code}</td><td>{o.name}</td><td>{displayDate(o.date)}<small>{displaySlot(o.slot)}</small></td><td><span className="status-badge">{o.status}</span></td><td>{money(o.total)}</td><td><div className="row-actions"><button className="table-action" onClick={() => setSelected(o)}>Detay <ArrowRight size={15} /></button><button className="table-action delete-action" onClick={() => confirmDelete(o)} aria-label={o.code + " siparişini sil"}><Trash2 size={15} /> Sil</button></div></td></tr>)}</tbody></table></div>
          {!visible.length && <div className="empty-state"><ClipboardList /><p>{orders.length ? "Filtreye uygun sipariş bulunamadı." : "Henüz sipariş yok. Vitrinden oluşturulan siparişler burada görünecek."}</p><Link href="/" className="text-link">Vitrine git <ArrowUpRight size={16} /></Link></div>}
        </section>
      </> : <section className="admin-panel"><div className="panel-title"><h2>Ürün envanteri</h2><span>{data.products.length} ürün</span><button className="button primary" onClick={() => setCreating(true)}><Plus size={17} /> Ürün ekle</button></div>
        {data.products.map(p => <InventoryRow key={p.id} product={p} busy={busy} save={inventory} />)}
      </section>}
    </div>
    {creating && <ProductCreate products={data.products} onClose={() => setCreating(false)} onCreated={refresh} />}
    {selected && <Modal title="Sipariş detayı" onClose={() => setSelected(null)}><div className="order-detail">
      <p className="eyebrow">{selected.code}</p><h2>Sipariş detayı</h2><span className="status-badge">{selected.status}</span>
      <div className="detail-block"><h3>Teslimat</h3><p>{selected.name} · {selected.phone}</p><p>{selected.address}, {selected.district}</p><p>{displayDate(selected.date)} · {displaySlot(selected.slot)}</p></div>
      <div className="detail-block"><h3>Ürünler</h3>{selected.lines.map(l => <p key={l.productId}>{l.quantity} × {l.name} <strong>{money(l.price * l.quantity)}</strong></p>)}<p><strong>Toplam {money(selected.total)}</strong></p></div>
      <div className="note-preview"><div><small>NOT KARTI</small><p>{selected.note || "Not eklenmedi."}</p></div></div>
      <div className="detail-block"><h3>Ödeme ve SMS</h3>
        {selected.payment ? <>
          <p>Ödeme alındı · {displayDate(selected.payment.paidAt)}</p>
          <p>SMS {({ pending: "bekliyor", sending: "gönderiliyor", accepted: "sağlayıcı tarafından kabul edildi", failed: "gönderilemedi", unknown: "sonucu belirsiz", unconfigured: "yapılandırılmadı" })[selected.payment.smsStatus]}</p>
          {["failed", "unconfigured", "pending"].includes(selected.payment.smsStatus) && <button className="outline-button" disabled={busy} onClick={() => payment(selected, true)}>SMS gönderimini tekrar dene</button>}
          {selected.payment.smsStatus === "unknown" && <p>Tekrar göndermeden önce sağlayıcı raporunu kontrol edin.</p>}
        </> : <button className="outline-button" disabled={busy} onClick={() => payment(selected)}>Ödemeyi alındı olarak işaretle</button>}
      </div>
      {selected.status !== "Teslim Edildi" && <button className="button primary full" disabled={busy} onClick={() => advance(selected)}>Durumu ilerlet <ArrowRight size={17} /></button>}
      {error && <p className="error" role="alert">{error}</p>}
    </div></Modal>}
    {deleteTarget && <Modal title="Siparişi silme onayı" onClose={() => { if (!busy) setDeleteTarget(null); }}>
      <div className="delete-confirm">
        <div className="delete-icon"><Trash2 size={22} strokeWidth={1.6} /></div>
        <p className="eyebrow">SİPARİŞ İŞLEMİ</p>
        <h2>Sipariş silinsin mi?</h2>
        <p><strong>{deleteTarget.code}</strong> kodlu, {deleteTarget.name} adına oluşturulan sipariş kalıcı olarak silinecek. Takip kodu da geçersiz olacak.</p>
        <label className="delete-stock"><input type="checkbox" checked={restoreStock} onChange={e => setRestoreStock(e.target.checked)} /> Ürün adetlerini stoğa geri ekle</label>
        {deleteError && <p className="error" role="alert">{deleteError}</p>}
        <div className="confirm-actions">
          <button className="outline-button" disabled={busy} onClick={() => setDeleteTarget(null)}>Vazgeç</button>
          <button className="button danger-button" disabled={busy} onClick={removeOrder}><Trash2 size={16} /> {busy ? "Siliniyor…" : "Siparişi sil"}</button>
        </div>
      </div>
    </Modal>}
  </main>;
}
function InventoryRow({ product, busy, save }: { product: Product; busy: boolean; save: (p: Product, stock: number, active: boolean) => void }) {
  const [stock, setStock] = useState(product.stock);
  const [active, setActive] = useState(product.active);
  return <form className="inventory-row" onSubmit={e => { e.preventDefault(); save(product, stock, active); }}>
    <img src={product.image} alt="" /><div className="inventory-name"><strong>{product.name}</strong><small>{money(product.price)} · {product.category}</small></div>
    <label>Stok<input type="number" min={0} max={100000} required value={stock} onChange={e => setStock(Number(e.target.value))} /></label>
    <label className="check-label"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /> Yayında</label>
    <button className="outline-button" disabled={busy || (stock === product.stock && active === product.active)}>Kaydet</button>
  </form>;
}
