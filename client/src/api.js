const BASE = import.meta.env.VITE_API_URL || "";
export async function api(path, { method = "GET", body } = {}) {
  const t = localStorage.getItem("t");
  const r = await fetch(`${BASE}/api${path}`, { method, headers: { "Content-Type": "application/json", ...(t && { Authorization: `Bearer ${t}` }) }, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && t) { localStorage.removeItem("t"); localStorage.removeItem("user"); window.dispatchEvent(new Event("auth-expired")); }
    throw new Error(d.detail ? `${d.error}: ${String(d.detail).slice(0, 200)}` : d.error || "Something went wrong");
  }
  return d;
}
export const orderNo = (id) => "7S-" + String(id).padStart(5, "0");
export const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");
const IMGS = ["tiger", "oni", "wall", "skate", "dragon", "statue", "city"];
export const imgFor = (p) => p.image || `/img/${IMGS[p.id % IMGS.length]}.jpg`;
