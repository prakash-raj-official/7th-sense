import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, imgFor } from "./api";
const Ctx = createContext();
export const useApp = () => useContext(Ctx);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => load("user", null));
  const [cart, setCart] = useState(() => load("cart", []));
  const [coupon, setCoupon] = useState("");
  const [pay, setPay] = useState("COD");
  const [wish, setWish] = useState([]);
  const [drawer, setDrawer] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [rk, setRk] = useState(0);
  const refresh = useCallback(() => setRk((v) => v + 1), []);
  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(""), 2400); }, []);

  useEffect(() => {
    const f = () => { setUser(null); setAuthOpen(true); say("Your session expired. Please log in again"); };
    window.addEventListener("auth-expired", f);
    return () => window.removeEventListener("auth-expired", f);
  }, []);
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
    if (user) api("/cart", { method: "PUT", body: { items: cart.map(({ variantId, qty }) => ({ variantId, qty })) } }).catch(() => {});
  }, [cart]);
  useEffect(() => { user ? api("/wishlist").then((r) => setWish(r.map((x) => x.productId))).catch(() => {}) : setWish([]); }, [user]);

  const login = async ({ token, user }) => {
    localStorage.setItem("t", token); localStorage.setItem("user", JSON.stringify(user)); setUser(user); setAuthOpen(false);
    try {
      const server = (await api("/cart")).map((c) => ({ variantId: c.variantId, qty: c.qty, name: c.variant.product.name, slug: c.variant.product.slug, color: c.variant.color, size: c.variant.size, price: c.variant.product.price, image: imgFor(c.variant.product) }));
      setCart((local) => [...local, ...server.filter((s) => !local.some((l) => l.variantId === s.variantId))]);
    } catch {}
    say(`Welcome, ${user.name}`);
  };
  const logout = () => { localStorage.removeItem("t"); localStorage.removeItem("user"); setUser(null); setCart([]); say("Logged out"); };
  const add = (item) => { setCart((c) => c.some((x) => x.variantId === item.variantId) ? c.map((x) => x.variantId === item.variantId ? { ...x, qty: x.qty + 1 } : x) : [...c, { ...item, qty: 1 }]); say("Added to cart"); };
  const setQty = (id, q) => setCart((c) => q < 1 ? c.filter((x) => x.variantId !== id) : c.map((x) => x.variantId === id ? { ...x, qty: q } : x));
  const toggleWish = async (id) => {
    if (!user) { setAuthOpen(true); return; }
    await api(`/wishlist/${id}`, { method: "POST" }).catch((e) => say(e.message));
    setWish((w) => w.includes(id) ? w.filter((x) => x !== id) : [...w, id]);
  };
  return <Ctx.Provider value={{ user, login, logout, cart, setCart, add, setQty, coupon, setCoupon, pay, setPay, wish, toggleWish, drawer, setDrawer, authOpen, setAuthOpen, toast, say, rk, refresh }}>{children}</Ctx.Provider>;
}
