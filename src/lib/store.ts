import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { seedProducts } from "./seed";
import { categories, districts, slots, statuses, istanbulDay, type Product, type Order, type OrderStatus, type Tracking } from "./types";

export class StoreError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
const globalDb = globalThis as typeof globalThis & { floraDb?: DatabaseSync };
function expandCatalog(database: DatabaseSync) {
  database.exec(`CREATE TABLE IF NOT EXISTS payment_receipts (
    order_code TEXT PRIMARY KEY REFERENCES orders(code), paid_at TEXT NOT NULL,
    sms_status TEXT NOT NULL, sms_job TEXT
  )`);
  if (database.prepare("SELECT value FROM settings WHERE key='catalog-20-v1'").get()) return;
  database.exec("BEGIN IMMEDIATE");
  try {
    if (!database.prepare("SELECT value FROM settings WHERE key='catalog-20-v1'").get()) {
      const insert = database.prepare("INSERT OR IGNORE INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      const updateStock = database.prepare("UPDATE products SET stock=100 WHERE id=?");
      for (const p of seedProducts) {
        insert.run(p.id, p.name, p.description, p.category, p.price, p.stock, Number(p.active), p.image, Number(p.featured));
        updateStock.run(p.id);
      }
      database.prepare("INSERT INTO settings VALUES ('catalog-20-v1', '1')").run();
    }
    database.exec("COMMIT");
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export function db() {
  if (globalDb.floraDb) { expandCatalog(globalDb.floraDb); return globalDb.floraDb; }
  const path = process.env.DATABASE_PATH || resolve("data/flora.sqlite");
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  database.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, category TEXT NOT NULL,
      price INTEGER NOT NULL CHECK(price > 0), stock INTEGER NOT NULL CHECK(stock >= 0),
      active INTEGER NOT NULL, image TEXT NOT NULL, featured INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      code TEXT PRIMARY KEY, request_key TEXT UNIQUE NOT NULL, status TEXT NOT NULL,
      created_at TEXT NOT NULL, delivery_date TEXT NOT NULL, slot TEXT NOT NULL,
      name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, district TEXT NOT NULL,
      note TEXT NOT NULL, total INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS orders_delivery ON orders(delivery_date, slot);
    CREATE TABLE IF NOT EXISTS order_lines (
      order_code TEXT NOT NULL REFERENCES orders(code), product_id TEXT NOT NULL,
      name TEXT NOT NULL, price INTEGER NOT NULL, quantity INTEGER NOT NULL, image TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, order_code TEXT NOT NULL REFERENCES orders(code),
      status TEXT NOT NULL, at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  database.exec("BEGIN IMMEDIATE");
  try {
    if (!database.prepare("SELECT value FROM settings WHERE key='seeded'").get()) {
      const insert = database.prepare("INSERT OR IGNORE INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      for (const p of seedProducts) insert.run(p.id, p.name, p.description, p.category, p.price, p.stock, Number(p.active), p.image, Number(p.featured));
      database.prepare("INSERT INTO settings VALUES ('seeded', '1')").run();
    }
    database.exec("COMMIT");
  } catch (error) { database.exec("ROLLBACK"); throw error; }
  globalDb.floraDb = database;
  expandCatalog(database);
  return database;
}
type Row = Record<string, string | number | null>;
function product(row: Row): Product {
  return { id: String(row.id), name: String(row.name), description: String(row.description),
    category: row.category as Product["category"], price: Number(row.price), stock: Number(row.stock),
    active: Boolean(row.active), image: String(row.image), featured: Boolean(row.featured) };
}
export function products(includeInactive = false): Product[] {
  return (db().prepare("SELECT * FROM products ORDER BY rowid").all() as Row[])
    .map(product).filter(p => includeInactive || p.active);
}
export const checkoutSchema = z.object({
  requestKey: z.string().uuid(),
  items: z.array(z.object({ productId: z.string().min(1).max(80), quantity: z.number().int().min(1).max(10) })).min(1).max(20),
  name: z.string().trim().min(3, "Ad soyad en az 3 karakter olmalı.").max(100),
  phone: z.string().trim().refine(s => /^(?:\+90|0)?5\d{9}$/.test(s.replace(/[\s()-]/g, "")), "Geçerli bir Türkiye cep telefonu girin."),
  address: z.string().trim().min(10, "Adres en az 10 karakter olmalı.").max(400),
  district: z.enum(districts),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(slots),
  note: z.string().trim().max(200, "Not en fazla 200 karakter olabilir.")
});
export function availability(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < istanbulDay(1) || date > istanbulDay(30) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
    throw new StoreError("Teslimat için yarından itibaren 30 gün içinde bir tarih seçin.");
  const rows = db().prepare("SELECT slot, COUNT(*) AS count FROM orders WHERE delivery_date=? GROUP BY slot").all(date) as Row[];
  return slots.map(slot => ({ slot, remaining: Math.max(0, 8 - Number(rows.find(r => r.slot === slot)?.count || 0)) }));
}
export function createOrder(input: unknown): string {
  const data = checkoutSchema.parse(input);
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const existing = database.prepare("SELECT code FROM orders WHERE request_key=?").get(data.requestKey) as Row | undefined;
    if (existing) { database.exec("COMMIT"); return String(existing.code); }
    if (!availability(data.date).find(s => s.slot === data.slot && s.remaining > 0)) throw new StoreError("Bu teslimat aralığı doldu. Başka bir saat seçin.", 409);
    const quantities = new Map<string, number>();
    for (const item of data.items) quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    const catalog = products(true);
    const lines = [...quantities].map(([id, quantity]) => {
      const p = catalog.find(p => p.id === id);
      if (!p || !p.active || quantity > 10 || p.stock < quantity) throw new StoreError("Sepetteki bir ürünün stoğu değişti. Sepeti güncelleyin.", 409);
      return { ...p, quantity };
    });
    const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    const code = "FL-" + randomBytes(6).toString("hex").toUpperCase();
    const now = new Date().toISOString();
    database.prepare("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(code, data.requestKey, statuses[0], now, data.date, data.slot, data.name, data.phone, data.address, data.district, data.note, total);
    const lineInsert = database.prepare("INSERT INTO order_lines VALUES (?, ?, ?, ?, ?, ?)");
    const decrement = database.prepare("UPDATE products SET stock=stock-? WHERE id=?");
    for (const l of lines) {
      lineInsert.run(code, l.id, l.name, l.price, l.quantity, l.image);
      decrement.run(l.quantity, l.id);
    }
    database.prepare("INSERT INTO order_events(order_code,status,at) VALUES (?,?,?)").run(code, statuses[0], now);
    database.exec("COMMIT");
    return code;
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
function hydrate(row: Row): Order {
  const code = String(row.code);
  const lines = db().prepare("SELECT * FROM order_lines WHERE order_code=?").all(code) as Row[];
  const events = db().prepare("SELECT status, at FROM order_events WHERE order_code=? ORDER BY id").all(code) as Row[];
  const payment = db().prepare("SELECT * FROM payment_receipts WHERE order_code=?").get(code) as Row | undefined;
  return {
    code, status: row.status as OrderStatus, createdAt: String(row.created_at), date: String(row.delivery_date),
    slot: String(row.slot), name: String(row.name), phone: String(row.phone), address: String(row.address),
    district: String(row.district), note: String(row.note), total: Number(row.total),
    lines: lines.map(l => ({ productId: String(l.product_id), name: String(l.name), price: Number(l.price), quantity: Number(l.quantity), image: String(l.image) })),
    history: events.map(e => ({ status: e.status as OrderStatus, at: String(e.at) })),
    payment: payment ? { paidAt: String(payment.paid_at), smsStatus: payment.sms_status as NonNullable<Order["payment"]>["smsStatus"], smsJob: payment.sms_job ? String(payment.sms_job) : null } : undefined
  };
}
export function claimPaymentSms(code: string, markPaid: boolean): string {
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const order = database.prepare("SELECT phone FROM orders WHERE code=?").get(code) as Row | undefined;
    if (!order) throw new StoreError("Sipariş bulunamadı.", 404);
    const receipt = database.prepare("SELECT sms_status FROM payment_receipts WHERE order_code=?").get(code) as Row | undefined;
    if (markPaid && receipt) throw new StoreError("Ödeme zaten kaydedildi.", 409);
    if (!markPaid && (!receipt || !["failed", "unconfigured", "pending"].includes(String(receipt.sms_status))))
      throw new StoreError("SMS yeniden gönderime uygun değil.", 409);
    if (markPaid) database.prepare("INSERT INTO payment_receipts VALUES (?, ?, 'sending', NULL)").run(code, new Date().toISOString());
    else database.prepare("UPDATE payment_receipts SET sms_status='sending' WHERE order_code=?").run(code);
    database.exec("COMMIT");
    return String(order.phone);
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export function finishPaymentSms(code: string, status: string, job: string | null) {
  db().prepare("UPDATE payment_receipts SET sms_status=?, sms_job=? WHERE order_code=?").run(status, job, code);
}
export function allOrders(): Order[] {
  return (db().prepare("SELECT * FROM orders ORDER BY created_at DESC").all() as Row[]).map(hydrate);
}
export function trackOrder(code: string): Tracking {
  const row = db().prepare("SELECT * FROM orders WHERE code=?").get(code.trim().toUpperCase()) as Row | undefined;
  if (!row) throw new StoreError("Bu takip koduyla bir sipariş bulunamadı.", 404);
  const { status, createdAt, date, slot, history } = hydrate(row);
  return { code: String(row.code), status, createdAt, date, slot, history };
}
export function advanceOrder(code: string, expected: string) {
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const row = database.prepare("SELECT status FROM orders WHERE code=?").get(code) as Row | undefined;
    if (!row) throw new StoreError("Sipariş bulunamadı.", 404);
    if (row.status !== expected) throw new StoreError("Sipariş başka bir oturumda güncellendi. Listeyi yenileyin.", 409);
    const next = statuses[statuses.indexOf(row.status as OrderStatus) + 1];
    if (!next) throw new StoreError("Teslim edilmiş sipariş güncellenemez.");
    database.prepare("UPDATE orders SET status=? WHERE code=?").run(next, code);
    database.prepare("INSERT INTO order_events(order_code,status,at) VALUES (?,?,?)").run(code, next, new Date().toISOString());
    database.exec("COMMIT");
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export const deleteOrderSchema = z.object({
  code: z.string().regex(/^FL-[A-F0-9]{12}$/),
  expected: z.enum(statuses),
  restoreStock: z.boolean()
});
export function deleteOrder(input: unknown) {
  const data = deleteOrderSchema.parse(input);
  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const row = database.prepare("SELECT status FROM orders WHERE code=?").get(data.code) as Row | undefined;
    if (!row) throw new StoreError("Sipariş bulunamadı.", 404);
    if (row.status !== data.expected) throw new StoreError("Sipariş başka bir oturumda güncellendi. Listeyi yenileyin.", 409);
    if (data.restoreStock) {
      const lines = database.prepare("SELECT product_id, quantity FROM order_lines WHERE order_code=?").all(data.code) as Row[];
      const restore = database.prepare("UPDATE products SET stock=stock+? WHERE id=?");
      for (const line of lines) restore.run(Number(line.quantity), String(line.product_id));
    }
    database.prepare("DELETE FROM payment_receipts WHERE order_code=?").run(data.code);
    database.prepare("DELETE FROM order_events WHERE order_code=?").run(data.code);
    database.prepare("DELETE FROM order_lines WHERE order_code=?").run(data.code);
    database.prepare("DELETE FROM orders WHERE code=?").run(data.code);
    database.exec("COMMIT");
  } catch (error) { database.exec("ROLLBACK"); throw error; }
}
export const inventorySchema = z.object({ stock: z.number().int().min(0).max(100000), active: z.boolean() });
export const newProductSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(600),
  category: z.enum(categories),
  price: z.number().int().min(1).max(1000000),
  stock: z.number().int().min(0).max(100000),
  active: z.boolean()
});
export function insertProduct(input: z.infer<typeof newProductSchema>, image: string) {
  const p = newProductSchema.parse(input);
  const id = randomBytes(12).toString("hex");
  db().prepare("INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
    id, p.name, p.description, p.category, p.price, p.stock, Number(p.active), image, 1
  );
  return id;
}
export function updateInventory(id: string, input: unknown) {
  const data = inventorySchema.parse(input);
  const result = db().prepare("UPDATE products SET stock=?, active=? WHERE id=?").run(data.stock, Number(data.active), id);
  if (!result.changes) throw new StoreError("Ürün bulunamadı.", 404);
}
