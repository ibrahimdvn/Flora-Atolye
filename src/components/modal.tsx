"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
export function Modal({ children, onClose, title, drawer = false }: {
  children: ReactNode; onClose: () => void; title: string; drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { dialog?.close(); document.body.style.overflow = old; };
  }, []);
  return <dialog ref={ref} className={drawer ? "dialog drawer" : "dialog"} onCancel={onClose}
    onClick={e => { if (e.target === e.currentTarget) onClose(); }} aria-label={title}>
    <div className="dialog-inner">
      <button className="icon-button dialog-close" onClick={onClose} aria-label="Kapat"><X size={20} /></button>
      {children}
    </div>
  </dialog>;
}
