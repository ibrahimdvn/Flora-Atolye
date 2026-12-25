"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
export function CopyCode({ code }: { code: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(code);
      else {
        const field = document.createElement("textarea");
        field.value = code; field.style.position = "fixed"; field.style.opacity = "0";
        document.body.appendChild(field); field.select();
        const ok = document.execCommand("copy"); field.remove();
        if (!ok) throw new Error("copy");
      }
      setMessage("Kopyalandı");
    } catch { setMessage("Kopyalanamadı. Kodu seçip elle kopyalayın."); }
  }
  return <div className="copy-code">
    <div className="copy-code-row"><strong>{code}</strong><button type="button" className="outline-button" onClick={copy}>{message === "Kopyalandı" ? <Check size={16} /> : <Copy size={16} />} Kopyala</button></div>
    <small>Kodu kaydedin. Siparişinizi bu kodla takip edebilirsiniz.</small>
    <span role="status" className="copy-feedback">{message}</span>
  </div>;
}
