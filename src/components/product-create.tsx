"use client";
import { useState, type FormEvent } from "react";
import { ImagePlus, Plus, Upload } from "lucide-react";
import { categories, type Product } from "@/lib/types";
import { api, errorMessage, notifyCatalog } from "@/lib/client";
import { Modal } from "./modal";
function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Görsel okunamadı."));
    reader.readAsDataURL(file);
  });
}
export function ProductCreate({ products, onClose, onCreated }: {
  products: Product[]; onClose: () => void; onCreated: () => Promise<void>;
}) {
  const [image, setImage] = useState(products[0]?.image || "");
  const [imageData, setImageData] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  async function chooseFile(file?: File) {
    setError(""); setImageData(""); setFileName("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("En fazla 5 MB boyutunda JPEG, PNG veya WebP seçin."); return;
    }
    setReading(true);
    try { setImageData(await readFile(file)); setFileName(file.name); }
    catch (e) { setError(errorMessage(e)); }
    finally { setReading(false); }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    try {
      await api("admin/products", {
        name: f.get("name"), description: f.get("description"), category: f.get("category"),
        price: Number(f.get("price")), stock: Number(f.get("stock")), active: f.get("active") === "on",
        ...(imageData ? { imageData } : { image })
      });
      notifyCatalog(); await onCreated(); onClose();
    } catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }
  return <Modal title="Yeni ürün" onClose={() => { if (!busy) onClose(); }}>
    <div className="product-create">
      <p className="eyebrow">ÜRÜN ENVANTERİ</p><h2>Yeni ürün ekle</h2>
      <p className="muted">Ürün bilgilerini ve vitrin görselini belirleyin.</p>
      <form onSubmit={submit}>
        <label>Ürün adı<input name="name" required minLength={2} maxLength={80} placeholder="Örneğin Lavanta Buketi" /></label>
        <label>Açıklama<textarea name="description" required minLength={10} maxLength={600} rows={3} placeholder="Ürünün içeriğini ve sunumunu anlatın" /></label>
        <div className="field-row">
          <label>Kategori<select name="category" defaultValue={categories[0]}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Fiyat (₺)<input name="price" type="number" required min={1} max={1000000} step={1} /></label>
        </div>
        <label>Stok adedi<input name="stock" type="number" required min={0} max={100000} step={1} defaultValue={100} /></label>
        <div className="image-picker">
          {imageData || image ? <img src={imageData || image} alt="Ürün görseli önizlemesi" /> : <div className="image-placeholder"><ImagePlus /></div>}
          <div><label className="file-picker-label">Görsel yükle
            <span className="file-picker-control"><span className="file-picker-button"><Upload size={15} /> Görsel seç</span>
              <input type="file" aria-label="Görsel yükle" accept="image/jpeg,image/png,image/webp" onChange={e => void chooseFile(e.target.files?.[0])} />
            </span>
          </label><span className="file-picker-name" title={fileName}>{fileName || "Dosya seçilmedi"}</span>
            <small>JPEG, PNG veya WebP, en fazla 5 MB</small></div>
        </div>
        <label>Galeriden görsel seç<select value={image} onChange={e => { setImage(e.target.value); setImageData(""); setFileName(""); setError(""); }}>
          {products.map(p => <option key={p.id} value={p.image}>{p.name}</option>)}
        </select></label>
        <label className="check-label"><input type="checkbox" name="active" defaultChecked /> Vitrinde yayınla</label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="confirm-actions"><button type="button" className="outline-button" disabled={busy} onClick={onClose}>Vazgeç</button>
          <button className="button primary" disabled={busy || reading || (!image && !imageData)}><Plus size={17} /> {busy ? "Ekleniyor…" : "Ürünü ekle"}</button></div>
      </form>
    </div>
  </Modal>;
}
