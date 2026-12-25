export const statuses = ["Alındı", "Hazırlanıyor", "Kuryede", "Teslim Edildi"] as const;
export type OrderStatus = typeof statuses[number];
export const categories = ["Doğum günü", "Teşekkür", "Kutlama", "Hediyelik"] as const;
export const districts = ["Beşiktaş", "Kadıköy", "Şişli", "Üsküdar", "Beyoğlu", "Sarıyer"] as const;
export const slots = ["10:00 – 13:00", "13:00 – 16:00", "16:00 – 19:00"] as const;
export const displaySlot = (slot: string) => slot.replace(" – ", " - ");
export type Product = {
  id: string; name: string; description: string; category: typeof categories[number];
  price: number; stock: number; active: boolean; image: string; featured: boolean;
};
export type CartItem = { productId: string; quantity: number };
export type OrderLine = { productId: string; name: string; price: number; quantity: number; image: string };
export type OrderEvent = { status: OrderStatus; at: string };
export type PaymentReceipt = { paidAt: string; smsStatus: "pending" | "sending" | "accepted" | "failed" | "unknown" | "unconfigured"; smsJob: string | null };
export type Order = {
  code: string; status: OrderStatus; createdAt: string; date: string; slot: string;
  name: string; phone: string; address: string; district: string; note: string;
  total: number; lines: OrderLine[]; history: OrderEvent[];
  payment?: PaymentReceipt;
};
export type Tracking = Pick<Order, "code" | "status" | "createdAt" | "date" | "slot" | "history">;
export const money = (value: number) => new Intl.NumberFormat("tr-TR", {
  style: "currency", currency: "TRY", maximumFractionDigits: 0
}).format(value);
export function displayDate(date: string) {
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(new Date(date.length === 10 ? date + "T12:00:00+03:00" : date));
}
export function istanbulDay(offset = 0) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (type: string) => day.find(p => p.type === type)!.value;
  const date = new Date(Date.UTC(Number(part("year")), Number(part("month")) - 1, Number(part("day")) + offset));
  return date.toISOString().slice(0, 10);
}
