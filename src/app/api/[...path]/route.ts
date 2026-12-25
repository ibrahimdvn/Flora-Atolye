import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { allOrders, availability, createOrder, products, trackOrder, advanceOrder, deleteOrder, updateInventory, insertProduct, newProductSchema, claimPaymentSms, finishPaymentSms, StoreError } from "@/lib/store";
import { sendOrderSms } from "@/lib/sms";
import { readImage, saveImage } from "@/lib/media";
import { authorized, cookieName, login, rateLimit } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ path: string[] }> };
function response(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
function fail(error: unknown) {
  if (error instanceof StoreError) return response({ error: error.message }, error.status);
  if (error instanceof ZodError) return response({ error: error.issues[0]?.message || "Bilgileri kontrol edin." }, 400);
  console.error("Flora API:", error);
  return response({ error: "İşlem tamamlanamadı. Lütfen tekrar deneyin." }, 500);
}
function admin(req: NextRequest) {
  if (!authorized(req.cookies.get(cookieName)?.value)) throw new StoreError("Yönetici girişi gerekli.", 401);
}
function ip(req: NextRequest) { return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"; }
export async function GET(req: NextRequest, context: Context) {
  try {
    const path = (await context.params).path;
    const route = path.join("/");
    if (path[0] === "media" && path.length === 2) {
      return new Response(new Uint8Array(readImage(path[1])), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
    }
    if (route === "products") return response(products());
    if (route === "availability") return response(availability(req.nextUrl.searchParams.get("date") || ""));
    if (route === "track") {
      rateLimit("track:" + ip(req), 60);
      return response(trackOrder(req.nextUrl.searchParams.get("code") || ""));
    }
    if (route === "admin") {
      admin(req);
      return response({ orders: allOrders(), products: products(true) });
    }
    throw new StoreError("Adres bulunamadı.", 404);
  } catch (error) { return fail(error); }
}
export async function POST(req: NextRequest, context: Context) {
  try {
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== req.headers.get("host")) throw new StoreError("İstek kaynağı doğrulanamadı.", 403);
    const path = (await context.params).path;
    const route = path.join("/");
    if (route === "admin/products") {
      admin(req);
      if (Number(req.headers.get("content-length") || 0) > 7100000) throw new StoreError("İstek çok büyük.", 413);
      const body = await req.json().catch(() => { throw new StoreError("Geçersiz istek."); });
      const product = newProductSchema.parse(body);
      let image: string;
      if (typeof body.imageData === "string" && body.imageData.length <= 7000000) image = await saveImage(body.imageData);
      else if (typeof body.image === "string" && products(true).some(p => p.image === body.image)) image = body.image;
      else throw new StoreError("Bir ürün görseli seçin.");
      return response({ id: insertProduct(product, image) }, 201);
    }
    if (Number(req.headers.get("content-length") || 0) > 20000) throw new StoreError("İstek çok büyük.", 413);
    if (route === "logout") {
      const res = response({ ok: true });
      res.cookies.set(cookieName, "", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 0 });
      return res;
    }
    const body = await req.json().catch(() => { throw new StoreError("Geçersiz istek."); });
    if (route === "login") {
      rateLimit("login:" + ip(req), 10, 15 * 60000);
      if (typeof body?.password !== "string" || body.password.length > 500) throw new StoreError("Parola gerekli.");
      const token = login(body.password);
      const res = response({ ok: true });
      res.cookies.set(cookieName, token, { httpOnly: true, sameSite: "strict", secure: process.env.COOKIE_SECURE === "true", path: "/", maxAge: 8 * 3600 });
      return res;
    }
    if (route === "orders") {
      rateLimit("order:" + ip(req), 30);
      return response({ code: createOrder(body) }, 201);
    }
    if (route === "admin/status" && path.length === 2) {
      admin(req);
      if (typeof body?.code !== "string" || typeof body?.expected !== "string") throw new StoreError("Geçersiz sipariş.");
      advanceOrder(body.code, body.expected);
      return response({ ok: true });
    }
    if (route === "admin/delete" && path.length === 2) {
      admin(req);
      deleteOrder(body);
      return response({ ok: true });
    }
    if (route === "admin/payment" || route === "admin/payment-retry") {
      admin(req);
      if (typeof body?.code !== "string" || !/^FL-[A-F0-9]{12}$/.test(body.code)) throw new StoreError("Geçersiz sipariş.");
      const phone = claimPaymentSms(body.code, route === "admin/payment");
      const result = await sendOrderSms(body.code, phone);
      finishPaymentSms(body.code, result.status, result.job);
      return response(result);
    }
    if (path[0] === "admin" && path[1] === "inventory" && path.length === 3) {
      admin(req);
      updateInventory(path[2], body);
      return response({ ok: true });
    }
    throw new StoreError("Adres bulunamadı.", 404);
  } catch (error) { return fail(error); }
}
