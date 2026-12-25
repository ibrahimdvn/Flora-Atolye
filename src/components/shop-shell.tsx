"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Menu, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Brand } from "./brand";
import { Modal } from "./modal";
import { money, type CartItem, type Product } from "@/lib/types";
type Shop = {
  catalog: Product[]; cart: CartItem[]; add: (id: string, quantity?: number) => void;
  change: (id: string, quantity: number) => void; clear: () => void; openCart: () => void;
};
const ShopContext = createContext<Shop | null>(null);
export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("Shop provider missing");
  return value;
}
export function ShopShell({ children, catalog: initialCatalog }: { children: ReactNode; catalog: Product[] }) {
  const [catalog, setCatalog] = useState(initialCatalog);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  useEffect(() => {
    let cancelled = false;
    const refresh = () => {
      fetch("/api/products", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
        .then((result: Product[] | null) => { if (!cancelled && Array.isArray(result)) setCatalog(result); })
        .catch(() => { /* Keep the current catalog if refresh fails. */ });
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("flora-catalog-updated", refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      cancelled = true; window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("flora-catalog-updated", refresh);
    };
  }, [path]);
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const saved: unknown = JSON.parse(localStorage.getItem("flora-cart") || "[]");
        if (Array.isArray(saved)) setCart(saved.filter((x): x is CartItem => x && typeof x.productId === "string" && Number.isInteger(x.quantity) && x.quantity > 0 && x.quantity <= 10));
      } catch { /* An invalid saved cart can be discarded. */ }
      setReady(true);
    });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("flora-cart", JSON.stringify(cart)); }, [cart, ready]);
  const change = (id: string, quantity: number) => setCart(prev => quantity <= 0 ? prev.filter(i => i.productId !== id) : prev.map(i => i.productId === id ? { ...i, quantity: Math.min(10, quantity) } : i));
  const add = (id: string, quantity = 1) => {
    setCart(prev => {
      const existing = prev.find(i => i.productId === id);
      const max = Math.min(10, catalog.find(p => p.id === id)?.stock || 0);
      if (!max) return prev;
      return existing ? prev.map(i => i.productId === id ? { ...i, quantity: Math.min(max, i.quantity + quantity) } : i) : [...prev, { productId: id, quantity: Math.min(max, quantity) }];
    });
    setDrawer(true);
  };
  const count = cart.reduce((n, i) => n + i.quantity, 0);
  const total = cart.reduce((n, i) => n + (catalog.find(p => p.id === i.productId)?.price || 0) * i.quantity, 0);
  const admin = path.startsWith("/admin");
  return <ShopContext.Provider value={{ catalog, cart, add, change, clear: () => setCart([]), openCart: () => setDrawer(true) }}>
    {!admin && <header className="site-header">
      <div className="header-inner">
        <Link href="/" aria-label="Flora Atölye ana sayfa" className="brand-link"><Brand /></Link>
        <nav className={menu ? "main-nav expanded" : "main-nav"} aria-label="Ana menü">
          <Link onClick={() => setMenu(false)} href="/#koleksiyon">Koleksiyonlar</Link>
          <Link onClick={() => setMenu(false)} href="/#atolye">Atölyemiz</Link>
          <Link onClick={() => setMenu(false)} href="/takip">Sipariş Takibi</Link>
        </nav>
        <div className="header-actions">
          <button className="cart-trigger" onClick={() => setDrawer(true)} aria-label={`Sepet, ${count} ürün`}><ShoppingBag size={20} strokeWidth={1.6} /><span>Sepet</span><b>{count}</b></button>
          <button className="icon-button mobile-menu" onClick={() => setMenu(!menu)} aria-label="Menüyü aç veya kapat">{menu ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>}
    {children}
    {!admin && <footer className="site-footer"><div className="footer-inner">
      <Link href="/" className="brand-link"><Brand /></Link>
      <p>İstanbul’da özenle hazırlanan çiçekler ve hediyeler.</p>
      <div className="footer-links"><Link href="/takip">Sipariş takibi</Link><Link href="/admin">İşletme paneli</Link></div>
    </div><div className="footer-bottom">© Flora Atölye · Butik çiçek & hediye atölyesi</div></footer>}
    {drawer && <Modal title="Sepetiniz" drawer onClose={() => setDrawer(false)}>
      <p className="eyebrow">ALIŞVERİŞ</p><h2 className="modal-heading">Sepetiniz <span className="muted">({count})</span></h2>
      {cart.length === 0 ? <div className="empty-state"><ShoppingBag size={30} /><p>Sepetiniz henüz boş.</p><button className="button primary" onClick={() => setDrawer(false)}>Koleksiyona dön <ArrowRight size={17} /></button></div> :
        <><div className="cart-lines">{cart.map(item => {
          const p = catalog.find(x => x.id === item.productId);
          return <div className="cart-line" key={item.productId}>
            {p && <img src={p.image} alt="" />}
            <div className="cart-line-content"><strong>{p?.name || "Ürün artık mevcut değil"}</strong><span>{p ? money(p.price) : "Sepetten kaldırın"}</span>
              <div className="quantity"><button onClick={() => change(item.productId, item.quantity - 1)} aria-label="Adedi azalt"><Minus size={14} /></button><span>{item.quantity}</span><button onClick={() => change(item.productId, item.quantity + 1)} disabled={!p || item.quantity >= Math.min(10, p.stock)} aria-label="Adedi artır"><Plus size={14} /></button></div>
            </div><button className="icon-button" onClick={() => change(item.productId, 0)} aria-label="Ürünü kaldır"><Trash2 size={17} /></button>
          </div>;
        })}</div><div className="cart-total"><span>Ara toplam</span><strong>{money(total)}</strong></div>
        <Link href="/checkout" className="button primary full" onClick={() => setDrawer(false)}>Teslimat bilgilerine geç <ArrowRight size={18} /></Link></>}
    </Modal>}
  </ShopContext.Provider>;
}
