import type { Metadata } from "next";
import { ShopShell } from "@/components/shop-shell";
import { products } from "@/lib/store";
import "./globals.css";
export const metadata: Metadata = {
  title: { default: "Flora Atölye | Butik Çiçek & Hediye", template: "%s | Flora Atölye" },
  description: "İstanbul’da özenle hazırlanan butik çiçek aranjmanları ve hediyeler. Teslimatınızı seçin, notunuzu ekleyin."
};
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="tr" data-scroll-behavior="smooth"><body><ShopShell catalog={products()}>{children}</ShopShell></body></html>;
}
