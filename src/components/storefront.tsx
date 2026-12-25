"use client";
import { useState } from "react";
import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Plus, Truck, Flower2, MessageSquareText } from "lucide-react";
import { categories, money, type Product } from "@/lib/types";
import { useShop } from "./shop-shell";
import { Modal } from "./modal";
import { BotanicalMark } from "./brand";
const slides = [
  { title: <>Her çiçeğin bir<br />hikâyesi var.</>, description: "Özel günler ve içten gelen anlar için, İstanbul’da özenle hazırlanan çiçekler ve hediyeler.", image: "/images/1563241527-3004b7be0ffd.webp", label: "Pembe Sabah" },
  { title: <>Mevsimin en<br />güzel renkleri.</>, description: "Taze lalelerden mevsim buketlerine, sevdiklerinize renkli bir sürpriz gönderin.", image: "/images/1561181286-d3fee7d55364.webp", label: "Lale Mevsimi" },
  { title: <>Bir buketle<br />iyi ki varsın.</>, description: "Derin renkler ve doğal dokularla hazırlanan buketlerimizle duygularınızı paylaşın.", image: "/images/1457089328109-e5d9bd499191.webp", label: "Bordo Bahçe" }
];
export function Storefront() {
  const { catalog, add } = useShop();
  const [slide, setSlide] = useState(0);
  const [filter, setFilter] = useState("Tümü");
  const [selected, setSelected] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const current = slides[slide];
  const filtered = catalog.filter(p => filter === "Tümü" || p.category === filter);
  const visible = filtered;
  function move(by: number) { setSlide((slide + by + slides.length) % slides.length); }
  function explore() { document.getElementById("koleksiyon")?.scrollIntoView({ behavior: "smooth" }); }
  return <main>
    <section className="hero" aria-label="Flora Atölye seçkisi">
      <div className="hero-copy">
        <div className="hero-content">
          <p className="eyebrow hero-eyebrow"><span className="eyebrow-line" /> İSTANBUL’DA BUTİK ÇİÇEK ATÖLYESİ</p>
          <h1>{current.title}</h1>
          <p className="hero-description">{current.description}</p>
          <button className="button primary hero-cta" onClick={explore}>Koleksiyonu keşfet <ArrowUpRight size={19} strokeWidth={1.7} /></button>
        </div>
        <div className="slide-controls">
          <span className="slide-number">0{slide + 1}</span><div className="slide-dots" aria-label="Seçkiler">{slides.map((s, i) => <button key={s.label} className={i === slide ? "current" : ""} onClick={() => setSlide(i)} aria-label={s.label + " seçkisini göster"} aria-current={i === slide ? "true" : undefined} />)}</div><span className="slide-end">0{slides.length}</span>
          <div className="slide-arrows"><button onClick={() => move(-1)} aria-label="Önceki seçki"><ArrowLeft size={17} /></button><button onClick={() => move(1)} aria-label="Sonraki seçki"><ArrowRight size={17} /></button></div>
        </div>
      </div>
      <div className="hero-photo">
        <img src={current.image} alt={current.label + " çiçek aranjmanı"} fetchPriority="high" />
        <div className="photo-caption"><span>0{slide + 1} / ATÖLYE SEÇKİSİ</span><strong>{current.label}</strong></div>
      </div>
    </section>
    <section className="collection section-wrap" id="koleksiyon">
      <div className="section-top">
        <div><p className="eyebrow section-kicker"><span className="eyebrow-line" /> KOLEKSİYON</p><h2>Atölyeden seçkiler</h2></div>
        <span className="catalog-count">{filtered.length} ürün</span>
      </div>
      <div className="filters" aria-label="Kategori filtresi">
        {["Tümü", ...categories].map(c => <button key={c} className={filter === c ? "filter active" : "filter"} onClick={() => setFilter(c)}>{c}</button>)}
      </div>
      <div className="product-grid">
        {visible.map(p => <article className="product-card" key={p.id}>
          <div className="product-image">
            <button className="image-button" onClick={() => { setSelected(p); setQuantity(1); }} aria-label={p.name + " detayları"}><img src={p.image} alt={p.name} loading="lazy" /></button>
            <button className="quick-add" disabled={!p.stock} onClick={() => add(p.id)} aria-label={p.name + " sepete ekle"}><Plus size={20} strokeWidth={1.5} /></button>
          </div>
          <div className="product-meta"><span>{p.category}</span>{!p.stock && <span>Tükendi</span>}</div>
          <button className="product-name" onClick={() => { setSelected(p); setQuantity(1); }}>{p.name}</button>
          <p className="product-price">{money(p.price)}</p>
        </article>)}
      </div>
    </section>
    <section className="studio section-wrap" id="atolye">
      <div className="studio-intro"><p className="eyebrow"><span className="eyebrow-line" /> ATÖLYEMİZ</p><h2>Özen her detayda.</h2><p>Flora Atölye’de her aranjmanı mevsimin çiçekleriyle elde hazırlıyoruz. Mesaj kartınızdan teslimat saatine kadar her ayrıntıyı sizinle birlikte düşünüyoruz.</p></div>
      <div className="studio-points">
        <div><Flower2 /><span>Mevsim çiçekleri</span></div>
        <div><MessageSquareText /><span>Size özel not kartı</span></div>
        <div><Truck /><span>Planlı teslimat</span></div>
      </div>
      <BotanicalMark size={100} />
    </section>
    {selected && <Modal title={selected.name} onClose={() => setSelected(null)}>
      <div className="detail-layout"><img src={selected.image} alt={selected.name} /><div className="detail-copy">
        <p className="eyebrow">{selected.category}</p><h2>{selected.name}</h2><p>{selected.description}</p><strong className="detail-price">{money(selected.price)}</strong>
        <div className="quantity"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Adedi azalt">-</button><span>{quantity}</span><button onClick={() => setQuantity(Math.min(10, selected.stock, quantity + 1))} aria-label="Adedi artır">+</button></div>
        <button className="button primary full" disabled={!selected.stock} onClick={() => { add(selected.id, quantity); setSelected(null); }}>Sepete ekle <ArrowUpRight size={18} /></button>
      </div></div>
    </Modal>}
    <a href="#koleksiyon" className="mobile-scroll-hint" aria-label="Koleksiyona git"><ArrowDownRight size={16} /></a>
  </main>;
}
