type SmsResult = { status: "accepted" | "failed" | "unknown" | "unconfigured"; job: string | null };
let token = "";
let expires = 0;
let refresh: Promise<string> | null = null;
let refreshKey = "";
async function accessToken() {
  if (token && Date.now() < expires) return token;
  if (!refresh) refresh = (async () => {
    const res = await fetch("https://ext-api.netgsm.com.tr/auth/v3/token/refresh", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshKey || process.env.NETGSM_API_KEY }),
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) throw new Error("SMS authorization failed");
    const data = await res.json();
    if (!data.access_token || !data.refresh_token || !data.expires_in) throw new Error("Invalid token response");
    refreshKey = data.refresh_token; token = data.access_token;
    expires = Date.now() + Math.max(0, data.expires_in - 60) * 1000;
    return token;
  })().finally(() => { refresh = null; });
  return refresh;
}
export async function sendOrderSms(code: string, phone: string): Promise<SmsResult> {
  if (!process.env.NETGSM_API_KEY || !process.env.NETGSM_SENDER) return { status: "unconfigured", job: null };
  let bearer: string;
  try { bearer = await accessToken(); }
  catch { return { status: "failed", job: null }; }
  const digits = phone.replace(/\D/g, "");
  const recipient = "+90" + digits.slice(-10);
  try {
    const res = await fetch("https://ext-api.netgsm.com.tr/sms/v3/send", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + bearer },
      body: JSON.stringify({ sender: process.env.NETGSM_SENDER, encoding: "TURKISH",
        referenceId: code, messages: [{ recipient, text: `Flora Atölye: Ödemeniz alındı. Sipariş takip kodunuz ${code}. Lütfen kodu kaydedin.` }] }),
      signal: AbortSignal.timeout(15000)
    });
    if (res.status === 202) {
      const data = await res.json();
      return { status: data.rejectedItems?.length ? "failed" : "accepted", job: data.jobId ? String(data.jobId) : null };
    }
    return { status: res.status >= 500 ? "unknown" : "failed", job: null };
  } catch { return { status: "unknown", job: null }; }
}
