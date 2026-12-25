import { createHmac, timingSafeEqual, createHash, randomBytes } from "node:crypto";
import { StoreError } from "./store";
const cookieName = "flora_session";
export { cookieName };
function config() {
  const password = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== "production" ? "flora-demo-2026" : "");
  const secret = process.env.SESSION_SECRET || (process.env.NODE_ENV !== "production" ? "local-development-only-flora-secret" : "");
  if (!password || secret.length < 32) throw new StoreError("Yönetici oturumu yapılandırılmadı.", 503);
  return { password, secret };
}
function equal(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}
function sign(value: string, secret: string) { return createHmac("sha256", secret).update(value).digest("hex"); }
export function login(password: string) {
  const c = config();
  if (!equal(password, c.password)) throw new StoreError("Parola hatalı.", 401);
  const value = Math.floor(Date.now() / 1000 + 8 * 3600) + "." + randomBytes(16).toString("hex");
  return value + "." + sign(value, c.secret);
}
export function authorized(token?: string) {
  if (!token) return false;
  try {
    const { secret } = config();
    const parts = token.split(".");
    if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || Number(parts[0]) < Date.now() / 1000) return false;
    return equal(parts[2], sign(parts[0] + "." + parts[1], secret));
  } catch { return false; }
}
const limits = new Map<string, { count: number; until: number }>();
export function rateLimit(key: string, max: number, duration = 60000) {
  const now = Date.now();
  if (limits.size > 10000) for (const [k, v] of limits) if (v.until < now) limits.delete(k);
  let entry = limits.get(key);
  if (!entry || entry.until < now) { entry = { count: 0, until: now + duration }; limits.set(key, entry); }
  if (++entry.count > max) throw new StoreError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.", 429);
}
