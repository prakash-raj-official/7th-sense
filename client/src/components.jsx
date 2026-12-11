import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { api, inr, imgFor } from "./api";
import { useApp } from "./store";

export function HashLink({ to, children }) {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { refresh } = useApp();
  const id = to.split("#")[1];
  const go = (e) => {
    e.preventDefault();
    if (pathname === "/") {
      const same = window.location.hash === "#" + id;
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      window.history.replaceState(window.history.state, "", "/#" + id);
      if (same) refresh();
    } else nav(to);
  };
  return <a href={to} onClick={go}>{children}</a>;
}

export function ReloadLink({ to, children }) {
  const loc = useLocation();
  const active = loc.pathname + loc.search === to;
  return <Link to={to} className={active ? "on" : ""} onClick={(e) => { if (active) { e.preventDefault(); window.location.reload(); } }}>{children}</Link>;
}

export function Header() {
  const { user, cart, setDrawer, setAuthOpen, refresh } = useApp();
  const [s, setS] = useState(false);
  const nav = useNavigate();
  const n = cart.reduce((a, c) => a + c.qty, 0);
  return (<>
    <div className="bar">Free shipping over ₹1,999 &nbsp;|&nbsp; Code 7TH10 for 10% off your first order</div>
    <header>
      <div className="wrap hd">
        <a className="logo g" href="/" onClick={(e) => { e.preventDefault(); if (window.location.pathname === "/" && !window.location.hash && !window.location.search) { window.location.reload(); } else { nav("/"); window.scrollTo({ top: 0 }); } }}>7TH SENSE</a>
        <nav><ReloadLink to="/shop?tag=new-arrivals">New Arrivals</ReloadLink><ReloadLink to="/shop?tag=trending-now">Trending Now</ReloadLink><ReloadLink to="/shop?category=hoodies">Hoodies</ReloadLink><ReloadLink to="/shop?category=t-shirts">T-Shirts</ReloadLink><ReloadLink to="/shop?category=shirts">Shirts</ReloadLink><ReloadLink to="/shop?category=bottoms">Bottoms</ReloadLink><ReloadLink to="/stores">Visit Us</ReloadLink><ReloadLink to="/shop?sort=discount">Best Offers</ReloadLink></nav>
        <div className="ic">
          <button onClick={() => setS(!s)} aria-label="Search">Search</button>
          <button onClick={() => (user ? nav("/account") : setAuthOpen(true))} aria-label="Account">Account</button>
          <button onClick={() => setDrawer(true)} aria-label="Cart"><span>Cart</span><b className="cnt">{n}</b></button>
        </div>
      </div>
      <div className={"srch" + (s ? " on" : "")}><div className="wrap">
        <form onSubmit={(e) => { e.preventDefault(); nav(`/shop?q=${encodeURIComponent(e.target.q.value)}`); setS(false); }}>
          <input name="q" placeholder="Search hoodies, tees, jackets" aria-label="Search products" />
        </form></div></div>
    </header>
  </>);
}

export function Footer() {
  return (<footer><div className="wrap">
    <div className="fg">
      <div><div className="logo g" style={{ fontSize: 40 }}>7TH SENSE</div><p>Urban apparel and streetwear. Dark, loud and made to last.</p></div>
      <div><h4>Shop</h4><HashLink to="/#drops">New arrivals</HashLink><HashLink to="/#shop">Collections</HashLink></div>
      <div><h4>Help</h4><Link to="/account?tab=orders">Track order</Link><Link to="/policy/shipping">Shipping and returns</Link><Link to="/policy/size">Size guide</Link><Link to="/contact">Contact</Link></div>
      <div><h4>Company</h4><HashLink to="/#story">Brand story</HashLink><Link to="/policy/privacy">Privacy policy</Link><Link to="/policy/terms">Terms</Link><a href="#">Instagram</a></div>
    </div>
    <div className="cp"><span>© 2026 7TH SENSE. All rights reserved.</span><span>Cash on Delivery · UPI · Cards · Razorpay</span></div>
  </div></footer>);
}

export function ProductCard({ p }) {
  const { wish, toggleWish, add, say } = useApp();
  const nav = useNavigate();
  const col = p.colors?.[0];
  const vs = (p.variants || []).filter((v) => v.color === col);
  const [size, setSize] = useState(() => (vs.find((v) => v.size === "M" && v.stock > 0) || vs.find((v) => v.stock > 0))?.size || "");
  const on = wish.includes(p.id);
  const tags = p.tags || "";
  const tag = tags.includes("new-arrivals") ? "New" : tags.includes("trending-now") ? "Best" : p.discountPercent > 0 ? `-${p.discountPercent}%` : "";
  const addIt = () => {
    const v = vs.find((x) => x.size === size);
    if (!v) return say("Choose a size first");
    add({ variantId: v.id, name: p.name, slug: p.slug, color: col, size, price: p.price, image: imgFor(p) });
  };
  return (<article className="pc">
    <div className="pi" style={{ backgroundImage: `url(${imgFor(p)})`, cursor: "pointer" }} onClick={() => nav(`/product/${p.slug}`)}>
      {tag && <span className="tag">{tag}</span>}
      <button className={"wl" + (on ? " on" : "")} onClick={(e) => { e.stopPropagation(); toggleWish(p.id); }} aria-label="Wishlist">{on ? "♥" : "♡"}</button>
    </div>
    <div className="pb">
      <small>{p.category?.name || ""}</small>
      <Link to={`/product/${p.slug}`}><h3>{p.name}</h3></Link>
      <div className="pr">{inr(p.price)}{p.mrp > p.price && <s>{inr(p.mrp)}</s>}</div>
      {vs.length > 0 ? <>
        <div className="sz">{vs.map((v) => <button key={v.id} disabled={v.stock < 1} className={v.size === size ? "on" : ""} onClick={() => setSize(v.size)}>{v.size}</button>)}</div>
        <button className="add" onClick={addIt}>Add to cart</button>
      </> : <Link className="add" style={{ textAlign: "center" }} to={`/product/${p.slug}`}>View product</Link>}
    </div>
  </article>);
}

export function CartDrawer() {
  const { drawer, setDrawer, cart, setQty, coupon, setCoupon, pay, setPay, say } = useApp();
  const [code, setCode] = useState("");
  const [t, setT] = useState(null);
  const nav = useNavigate();
  const items = cart.map(({ variantId, qty }) => ({ variantId, qty }));
  useEffect(() => {
    if (!cart.length) { setT(null); return; }
    api("/cart/price", { method: "POST", body: { items, coupon: coupon || undefined } }).then(setT).catch(() => setT(null));
  }, [cart, coupon]);
  const apply = async () => {
    try { await api("/cart/price", { method: "POST", body: { items, coupon: code } }); setCoupon(code); say("Coupon applied"); }
    catch (e) { say(e.message); }
  };
  const sub = cart.reduce((a, c) => a + c.price * c.qty, 0);
  const disc = t ? t.discount : 0;
  const ship = sub && sub < 1999 ? 149 : 0;
  return (<>
    <div className={"sc" + (drawer ? " on" : "")} onClick={() => setDrawer(false)} />
    <aside className={"dr" + (drawer ? " on" : "")} aria-label="Cart">
      <div className="dh g">Your cart<button onClick={() => setDrawer(false)} aria-label="Close cart">×</button></div>
      <div className="di">
        {cart.length === 0 && <p style={{ color: "var(--mut)" }}>Your cart is empty. Add a piece from the drops.</p>}
        {cart.map((c) => (<div className="it" key={c.variantId}>
          <i style={{ backgroundImage: `url(${c.image})` }} />
          <div>{c.name}<small>{c.color} · Size {c.size} · {inr(c.price)}</small></div>
          <button onClick={() => setQty(c.variantId, c.qty - 1)} aria-label="Less">−</button><span>{c.qty}</span><button onClick={() => setQty(c.variantId, c.qty + 1)} aria-label="More">+</button>
        </div>))}
      </div>
      <div className="df">
        <div className="cp2"><input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" aria-label="Coupon code" /><button onClick={apply}>Apply</button></div>
        <div className="pay">
          <label><input type="radio" name="p" checked={pay === "COD"} onChange={() => setPay("COD")} /> Cash on delivery</label>
          <label><input type="radio" name="p" checked={pay === "RAZORPAY"} onChange={() => setPay("RAZORPAY")} /> Razorpay</label>
        </div>
        <div className="row"><span>Subtotal</span><span>{inr(sub)}</span></div>
        <div className="row"><span>Discount</span><span>−{inr(disc)}</span></div>
        <div className="row"><b>Total</b><b>{inr(sub - disc + ship)}{ship ? " (incl. ₹149 shipping)" : ""}</b></div>
        <button className="btn" style={{ width: "100%", marginTop: 8 }} onClick={() => { if (!cart.length) return say("Add something first"); setDrawer(false); nav("/checkout"); }}>Checkout</button>
      </div>
    </aside>
  </>);
}

export function AuthModal() {
  const { authOpen, setAuthOpen, login, say } = useApp();
  const [mode, setMode] = useState("password"); // password | register | otp | forgot
  const [f, setF] = useState({}); const [sent, setSent] = useState(false); const [err, setErr] = useState("");
  if (!authOpen) return null;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = (fn) => async (e) => { e.preventDefault(); setErr(""); try { await fn(); } catch (x) { setErr(x.message); } };
  const submit = go(async () => {
    if (mode === "password") login(await api("/auth/login", { method: "POST", body: { email: f.email, password: f.password } }));
    else if (mode === "register") login(await api("/auth/register", { method: "POST", body: { name: f.name, email: f.email, password: f.password } }));
    else if (mode === "forgot") { await api("/auth/forgot", { method: "POST", body: { email: f.email } }); say("If that email exists, a reset link is on its way"); setAuthOpen(false); }
    else if (!sent) { await api("/auth/otp/request", { method: "POST", body: { phone: f.phone } }); setSent(true); say("Code sent"); }
    else login(await api("/auth/otp/verify", { method: "POST", body: { phone: f.phone, code: f.code } }));
  });
  return (<div className="modal" onClick={() => setAuthOpen(false)}><form className="mc" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
    <div className="dh g">{mode === "register" ? "Create account" : mode === "forgot" ? "Reset password" : "Login"}<button type="button" onClick={() => setAuthOpen(false)} aria-label="Close">×</button></div>
    {(mode === "password" || mode === "otp") && <div className="tabs"><button type="button" className={mode === "password" ? "on" : ""} onClick={() => { setMode("password"); setSent(false); }}>Password</button><button type="button" className={mode === "otp" ? "on" : ""} onClick={() => setMode("otp")}>Login with OTP</button></div>}
    {mode === "register" && <input placeholder="Full name" required onChange={set("name")} />}
    {mode !== "otp" && <input type="email" placeholder="Email" required onChange={set("email")} />}
    {(mode === "password" || mode === "register") && <input type="password" placeholder="Password (8+ characters)" required minLength={8} onChange={set("password")} />}
    {mode === "otp" && <><input inputMode="numeric" placeholder="10-digit mobile number" required onChange={set("phone")} />{sent && <input inputMode="numeric" placeholder="6-digit code" required onChange={set("code")} />}</>}
    {err && <p className="err">{err}</p>}
    <button className="btn full">{mode === "otp" ? (sent ? "Verify and login" : "Send code") : mode === "register" ? "Sign up" : mode === "forgot" ? "Send reset link" : "Login"}</button>
    <p className="mut sm links">
      {mode === "password" && <><a onClick={() => setMode("forgot")}>Lost your password?</a> · <a onClick={() => setMode("register")}>Sign up</a></>}
      {mode !== "password" && mode !== "otp" && <a onClick={() => setMode("password")}>Back to login</a>}
    </p>
  </form></div>);
}
