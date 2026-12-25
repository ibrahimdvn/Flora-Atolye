export async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch("/api/" + path, body === undefined ? { cache: "no-store" } : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "İşlem tamamlanamadı. Tekrar deneyin.");
  return data as T;
}
export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Beklenmeyen bir hata oluştu.";
}
export function notifyCatalog() {
  localStorage.setItem("flora-catalog-updated", String(Date.now()));
  window.dispatchEvent(new Event("flora-catalog-updated"));
}
