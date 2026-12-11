import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { api, inr, imgFor, orderNo } from "./api";
import { useApp } from "./store";
import { ProductCard } from "./components";

const useGet = (path, deps = []) => { const [d, setD] = useState(null); useEffect(() => { api(path).then(setD).catch(() => setD(undefined)); }, deps); return d; };
const Grid = ({ items }) => <div className="rail">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>;

const FILTERS = { Shirts: "&category=shirts", Hoodies: "&category=hoodies", Tees: "&category=t-shirts", Jackets: "&category=jackets", Bottoms: "&category=bottoms" };

export function Home() {
  const loc = useLocation();
  const { rk } = useApp();
  const [fc, setFc] = useState("All"); const [sort, setSort] = useState(""); const [msg, setMsg] = useState("");
  const path = `/products?limit=48${FILTERS[fc] || ""}${sort ? `&sort=${sort}` : ""}`;
  const news = useGet("/products?tag=new-arrivals&limit=4", [loc.key, rk]), best = useGet("/products?tag=trending-now&limit=4", [loc.key, rk]), all = useGet(path, [path, loc.key, rk]), rev = useGet("/reviews/featured", [loc.key, rk]);
  const pick = (f) => { setFc(f); setTimeout(() => { document.getElementById("shop")?.scrollIntoView(); }, 0); };
  const reviews = (rev || []).slice(0, 3).map((r) => ({ id: r.id, rating: r.rating, text: r.text, by: r.user.name + (r.city ? `, ${r.city}` : "") }));
  const tile = (f, cls, img, label) => <a className={"cat torn" + cls} href="#shop" onClick={(e) => { e.preventDefault(); pick(f); }} style={{ backgroundImage: `url(/img/${img}.jpg)` }}><span className="g">{label}</span></a>;
  return (<>
    <div className="hero"><div className="hc"><p>Urban Apparel &amp; Streetwear</p><a className="btn" href="#drops">Shop new drops</a><a className="btn o" href="#story">Our story</a></div></div>
    <div className="tape" />

    <section id="cats"><div className="wrap">
      <div className="hh"><h2 className="g">Shop by category</h2></div>
      <div className="cats">{tile("Hoodies", " a", "tiger", "Hoodies")}{tile("Tees", "", "oni", "Tees")}{tile("Jackets", "", "wall", "Jackets")}{tile("Bottoms", "", "skate", "Bottoms")}{tile("Shirts", "", "dragon", "Shirts")}</div>
    </div></section>

    <section id="drops" style={{ background: "var(--ch)" }}><div className="wrap">
      <div className="hh"><h2 className="g">New drops</h2><a href="#shop">View all</a></div>
      <div className="rail" key={"n" + rk}>{(news?.items || []).map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div></section>

    <section id="trend"><div className="wrap">
      <div className="hh"><h2 className="g">Trending now</h2></div>
      <div className="rail" key={"b" + rk}>{(best?.items || []).map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div></section>

    <section className="promo"><div>
      <h2 className="g">Nobody<br />owns the night</h2>
      <p>The Winter 26 campaign. Heavyweight cotton, hand-distressed prints, limited to 300 pieces per design.</p>
      <a className="btn" href="#shop">Shop the campaign</a></div></section>

    <section id="shop"><div className="wrap">
      <div className="hh"><h2 className="g">Complete collection</h2></div>
      <div className="fl">
        {["All", "Hoodies", "Tees", "Shirts", "Jackets", "Bottoms"].map((c) => <button key={c} className={c === fc ? "on" : ""} onClick={() => setFc(c)}>{c}</button>)}
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort"><option value="">Sort: Featured</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option></select>
      </div>
      <div className="rail" key={"a" + rk}>{(all?.items || []).map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {all?.items?.length === 0 && <p style={{ color: "var(--mut)" }}>No pieces match. Clear the filters or try another search.</p>}
    </div></section>

    <section className="story" id="story"><div className="wrap sg">
      <div className="im torn" role="img" aria-label="Statue of justice, black and white artwork" />
      <div>
        <h2 className="g">Seven senses. One is yours.</h2>
        <p style={{ marginTop: 26 }}>7TH SENSE started in back alleys, gig posters and skate sessions. Every piece is cut from heavyweight cotton, printed with distressed artwork and finished by hand, so no two feel the same.</p>
        <p>We make clothes for people who read the room before they walk in.</p>
        <div className="st"><div><b className="g">300</b><span>Pieces per drop</span></div><div><b className="g">100%</b><span>Heavy cotton</span></div><div><b className="g">Pan-India</b><span>Delivery</span></div></div>
      </div></div></section>

    <section><div className="wrap">
      <div className="hh"><h2 className="g">Customer reviews</h2></div>
      {reviews.length ? <div className="rv">{reviews.map((r) => <blockquote className="torn" key={r.id}><div className="str">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</div><q>{r.text}</q><cite>{r.by}</cite></blockquote>)}</div> : <p className="mut">Customer reviews will appear here after verified purchases.</p>}
    </div></section>

    <section className="nl"><div className="wrap">
      <h2 className="g">Get early access to every drop</h2>
      <form onSubmit={async (e) => { e.preventDefault(); const f = e.target; try { await api("/contact", { method: "POST", body: { name: "Newsletter", email: f.email.value, message: "Newsletter signup" } }); setMsg("You're in. First access to the next drop is yours."); f.reset(); } catch (x) { setMsg(x.message); } }}>
        <input name="email" type="email" required placeholder="Your email" aria-label="Email" /><button>Subscribe</button></form>
      <div className="msg">{msg}</div>
    </div></section>
  </>);
}

export function Shop() {
  const [sp, setSp] = useSearchParams();
  const loc = useLocation();
  const cats = useGet("/categories");
  const data = useGet(`/products?${sp.toString()}`, [sp.toString(), loc.key]);
  const upd = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== "page") n.delete("page"); setSp(n); };
  const flat = (cats || []).flatMap((c) => [c, ...c.children]);
  const catName = flat.find((c) => c.slug === sp.get("category"))?.name;
  const title = sp.get("q") ? `Results for "${sp.get("q")}"` : sp.get("tag") === "new-arrivals" ? "New Arrivals" : sp.get("tag") === "trending-now" ? "Trending Now" : catName || (sp.get("sort") === "discount" ? "Best Offers" : "Complete collection");
  return (<div className="wrap sec"><p className="crumb"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / {title}</p><h1 className="g">{title}</h1>
    <div className="shop">
      <aside className="filters">
        <h4>Categories</h4>
        <a className={!sp.get("category") ? "on" : ""} onClick={() => upd("category", "")}>All</a>
        {(cats || []).map((c) => <div key={c.id}><a className={sp.get("category") === c.slug ? "on" : ""} onClick={() => upd("category", c.slug)}>{c.name}</a>{c.children.map((k) => <a key={k.id} className={"sub" + (sp.get("category") === k.slug ? " on" : "")} onClick={() => upd("category", k.slug)}>{k.name}</a>)}</div>)}
        <h4>Availability</h4><a className={sp.get("instock") ? "on" : ""} onClick={() => upd("instock", sp.get("instock") ? "" : "1")}>In stock only</a>
        <h4>Colour</h4>{["Black", "White", "Red", "Grey", "Navy"].map((c) => <a key={c} className={sp.get("color") === c ? "on" : ""} onClick={() => upd("color", sp.get("color") === c ? "" : c)}>{c}</a>)}
        <h4>Price (₹)</h4><div className="pf"><input type="number" placeholder="Min" defaultValue={sp.get("min") || ""} onBlur={(e) => upd("min", e.target.value)} /><input type="number" placeholder="Max" defaultValue={sp.get("max") || ""} onBlur={(e) => upd("max", e.target.value)} /></div>
      </aside>
      <div>
        <div className="fl"><span className="mut">{data ? (data.total ? `Showing ${(data.page - 1) * 12 + 1}–${Math.min(data.page * 12, data.total)} of ${data.total} results` : "No results") : "Loading"}</span>
          <select value={sp.get("sort") || ""} onChange={(e) => upd("sort", e.target.value)} aria-label="Sort"><option value="">Sort: Newest</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="discount">Biggest discount</option><option value="rand">Shuffle</option></select></div>
        {data?.items?.length === 0 && <p className="mut">No pieces match. Clear a filter or try another search.</p>}
        {data?.items && <Grid items={data.items} />}
        {data?.pages > 1 && <div className="pg">{Array.from({ length: data.pages }, (_, i) => <button key={i} className={data.page === i + 1 ? "on" : ""} onClick={() => upd("page", i + 1)}>{i + 1}</button>)}</div>}
      </div>
    </div></div>);
}

export function Product() {
  const { slug } = useParams();
  const { add, say, user, setAuthOpen, wish, toggleWish } = useApp();
  const p = useGet(`/products/${slug}`, [slug]);
  const [color, setColor] = useState(""); const [size, setSize] = useState("");
  const [rv, setRv] = useState([]); const [form, setForm] = useState({ rating: 5, text: "" });
  useEffect(() => { if (p) { setColor(p.colors[0]); setSize(""); api(`/products/${p.id}/reviews`).then(setRv).catch(() => {}); } }, [p?.id]);
  if (p === undefined) return <div className="wrap sec"><h1 className="g">Product not found</h1></div>;
  if (!p) return <div className="wrap sec mut">Loading</div>;
  const sizes = p.variants.filter((v) => v.color === color);
  const sel = sizes.find((v) => v.size === size);
  const addIt = () => { if (!sel) return say("Choose a size first"); add({ variantId: sel.id, name: p.name, slug: p.slug, color, size, price: p.price, image: imgFor(p) }); };
  const share = async () => { try { navigator.share ? await navigator.share({ title: p.name, url: location.href }) : (await navigator.clipboard.writeText(location.href), say("Link copied")); } catch {} };
  const post = async (e) => { e.preventDefault(); try { await api(`/products/${p.id}/reviews`, { method: "POST", body: { rating: +form.rating, text: form.text } }); say("Thanks. Your review will appear once approved"); setForm({ rating: 5, text: "" }); } catch (x) { say(x.message); } };
  return (<div className="wrap sec"><div className="pd">
    <div className="pdi" style={{ backgroundImage: `url(${imgFor(p)})` }} />
    <div><small className="mut">{p.category?.name}</small><h1 className="g">{p.name}</h1>
      {p.reviewCount > 0 && <div className="str">{"★".repeat(Math.round(p.rating))} <span className="mut">({p.reviewCount})</span></div>}
      <div className="pr big">{inr(p.price)}{p.mrp > p.price && <><s>{inr(p.mrp)}</s><span className="tag inl">-{p.discountPercent}%</span></>}</div>
      {p.description && <p>{p.description}</p>}
      <h4>Colour: {color}</h4><div className="chips">{p.colors.map((c) => <button key={c} className={c === color ? "on" : ""} onClick={() => { setColor(c); setSize(""); }}>{c}</button>)}</div>
      <h4>Size</h4><div className="chips">{sizes.map((v) => <button key={v.id} disabled={v.stock < 1} className={v.size === size ? "on" : ""} onClick={() => setSize(v.size)}>{v.size}</button>)}</div>
      {sel && sel.stock <= 5 && <p className="err">Only {sel.stock} left</p>}
      <div className="acts"><button className="btn" onClick={addIt}>Add to cart</button><button className="btn o" onClick={() => toggleWish(p.id)}>{wish.includes(p.id) ? "♥ Saved" : "♡ Wishlist"}</button><button className="btn o" onClick={share}>Share</button></div>
    </div></div>
    <h2 className="g" style={{ marginTop: 60 }}>Reviews</h2>
    {rv.length === 0 && <p className="mut">No reviews yet.</p>}
    <div className="rv">{rv.map((r) => <blockquote key={r.id}><div className="str">{"★".repeat(r.rating)}</div><q>{r.text}</q><cite>{r.user.name}</cite></blockquote>)}</div>
    {user ? <form className="form" onSubmit={post}><h4>Write a review</h4><select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</select><textarea required minLength={5} placeholder="How does it fit and feel?" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /><button className="btn">Submit review</button></form>
      : <p><a className="lnk" onClick={() => setAuthOpen(true)}>Log in</a> to write a review.</p>}
  </div>);
}

export function Checkout() {
  const { user, setAuthOpen, cart, setCart, coupon, setCoupon, pay, setPay, say } = useApp();
  const nav = useNavigate();
  const [t, setT] = useState(null); const [busy, setBusy] = useState(false);
  const [a, setA] = useState({ name: "", phone: "", line: "", city: "", state: "", pin: "" });
  const items = cart.map(({ variantId, qty }) => ({ variantId, qty }));
  useEffect(() => { if (cart.length) api("/cart/price", { method: "POST", body: { items, coupon: coupon || undefined } }).then(setT).catch((e) => say(e.message)); }, [cart, coupon]);
  if (!user) return <div className="wrap sec"><h1 className="g">Checkout</h1><p>Please log in to place your order.</p><button className="btn" onClick={() => setAuthOpen(true)}>Login or sign up</button></div>;
  if (!cart.length) return <div className="wrap sec"><h1 className="g">Your cart is empty</h1><Link className="btn" to="/shop">Start shopping</Link></div>;
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });
  const done = (id) => { setCart([]); setCoupon(""); nav(`/account?tab=orders&placed=${id}`); };
  const place = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const address = `${a.name}, ${a.phone}, ${a.line}, ${a.city}, ${a.state} - ${a.pin}`;
      const r = await api("/orders", { method: "POST", body: { items, coupon: coupon || undefined, address, payment: pay } });
      if (pay === "COD") return done(r.order.id);
      await new Promise((ok, no) => { if (window.Razorpay) return ok(); const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok; s.onerror = () => no(new Error("Could not load Razorpay")); document.body.appendChild(s); });
      new window.Razorpay({ key: r.razorpay.key, order_id: r.razorpay.orderId, amount: r.razorpay.amount, currency: "INR", name: "7TH SENSE", prefill: { name: a.name, contact: a.phone },
        handler: async (resp) => { try { await api("/payments/verify", { method: "POST", body: resp }); done(r.order.id); } catch (x) { say(x.message); } },
        modal: { ondismiss: () => { say("Payment not completed. Your order is saved as unpaid"); setBusy(false); } } }).open();
    } catch (x) { if (/no longer available/.test(x.message)) setCart([]); say(x.message); setBusy(false); }
  };
  return (<div className="wrap sec"><h1 className="g">Checkout</h1><form className="co" onSubmit={place}>
    <div className="form"><h4>Delivery address</h4>
      <input required placeholder="Full name" onChange={set("name")} /><input required placeholder="Mobile number" inputMode="numeric" onChange={set("phone")} />
      <input required minLength={10} placeholder="House, street, area" onChange={set("line")} /><div className="two"><input required placeholder="City" onChange={set("city")} /><input required placeholder="State" onChange={set("state")} /></div><input required placeholder="PIN code" inputMode="numeric" onChange={set("pin")} />
      <h4>Payment</h4><label className="rad"><input type="radio" checked={pay === "COD"} onChange={() => setPay("COD")} /> Cash on delivery</label><label className="rad"><input type="radio" checked={pay === "RAZORPAY"} onChange={() => setPay("RAZORPAY")} /> Pay online (UPI, cards, netbanking)</label></div>
    <div className="sum"><h4>Order summary</h4>
      {cart.map((c) => <div className="row" key={c.variantId}><span>{c.name} ({c.color}, {c.size}) × {c.qty}</span><span>{inr(c.price * c.qty)}</span></div>)}
      {t && <><div className="row"><span>Subtotal</span><span>{inr(t.subtotal)}</span></div>{t.discount > 0 && <div className="row"><span>Discount</span><span>−{inr(t.discount)}</span></div>}<div className="row"><span>Shipping</span><span>{t.shipping ? inr(t.shipping) : "Free"}</span></div><div className="row tot"><b>Total</b><b>{inr(t.total)}</b></div></>}
      <button className="btn full" disabled={busy || !t}>{busy ? "Please wait" : pay === "COD" ? "Place order" : "Pay now"}</button></div>
  </form></div>);
}

const STEPS = ["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED"];
export function Account() {
  const { user, setAuthOpen, logout } = useApp();
  const [sp, setSp] = useSearchParams(); const tab = sp.get("tab") || "orders";
  const orders = useGet("/orders", [user?.id]), wl = useGet("/wishlist", [user?.id, tab]);
  if (!user) return <div className="wrap sec"><h1 className="g">My account</h1><button className="btn" onClick={() => setAuthOpen(true)}>Login</button></div>;
  return (<div className="wrap sec"><h1 className="g">Hello, {user.name}</h1>
    {user.role === "ADMIN" && <p><Link className="lnk" to="/admin">Open admin dashboard</Link></p>}
    <p><button className="btn o sm" onClick={logout}>Logout</button></p>
    {sp.get("placed") && <p className="ok">Order {orderNo(sp.get("placed"))} placed and saved. Track it below.</p>}
    <div className="tabs"><button className={tab === "orders" ? "on" : ""} onClick={() => setSp({ tab: "orders" })}>Orders</button><button className={tab === "wishlist" ? "on" : ""} onClick={() => setSp({ tab: "wishlist" })}>Wishlist</button></div>
    {tab === "orders" && (orders?.length === 0 ? <p className="mut">No orders yet.</p> : (orders || []).map((o) => (<div className="ord" key={o.id}>
      <div className="row"><b>Order {orderNo(o.id)}</b><span>{new Date(o.createdAt).toLocaleDateString("en-IN")} · {inr(o.total)} · {o.payment}{o.payment === "RAZORPAY" && !o.paid ? " (unpaid)" : ""}</span></div>
      {o.status === "CANCELLED" ? <p className="err">Cancelled</p> : <div className="trk">{STEPS.map((s, i) => <span key={s} className={i <= STEPS.indexOf(o.status) ? "on" : ""}>{s}</span>)}</div>}
      <small className="mut">{o.items.map((i) => `${i.variant.product.name} (${i.variant.color}, ${i.variant.size}) × ${i.qty}`).join(" · ")}</small></div>)))}
    {tab === "wishlist" && (wl?.length === 0 ? <p className="mut">Nothing saved yet.</p> : wl && <Grid items={wl.map((w) => w.product)} />)}
  </div>);
}

export function Stores() {
  const s = useGet("/stores");
  return (<div className="wrap sec"><h1 className="g">Visit us</h1>{s?.length === 0 && <p className="mut">Stores coming soon.</p>}
    <div className="rail">{(s || []).map((x) => <div className="ord" key={x.id}><h3 className="g">{x.city}</h3><b>{x.name}</b><p className="mut">{x.address}</p>{x.phone && <p><a className="lnk" href={`tel:${x.phone}`}>{x.phone}</a></p>}{x.mapUrl && <a className="btn sm" href={x.mapUrl} target="_blank" rel="noreferrer">Get directions</a>}</div>)}</div></div>);
}

export function Contact() {
  const { say } = useApp(); const [f, setF] = useState({ name: "", email: "", phone: "", message: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (<div className="wrap sec"><h1 className="g">Contact us</h1><form className="form" onSubmit={async (e) => { e.preventDefault(); try { await api("/contact", { method: "POST", body: { ...f, phone: f.phone || undefined } }); say("Message sent. We'll reply soon"); setF({ name: "", email: "", phone: "", message: "" }); } catch (x) { say(x.message); } }}>
    <input required placeholder="Name" value={f.name} onChange={set("name")} /><input required type="email" placeholder="Email" value={f.email} onChange={set("email")} /><input placeholder="Phone (optional)" value={f.phone} onChange={set("phone")} /><textarea required minLength={5} placeholder="How can we help?" value={f.message} onChange={set("message")} /><button className="btn">Send message</button></form></div>);
}

const POLICY = { size: "Size guide", privacy: "Privacy policy", terms: "Terms and conditions", shipping: "Shipping policy", returns: "Return and refund policy" };
export function Policy() {
  const { name } = useParams();
  return (<div className="wrap sec"><h1 className="g">{POLICY[name] || "Policy"}</h1><p className="mut">Placeholder page. Replace this text with your final policy, reviewed by a legal advisor, before launch.</p></div>);
}

export function Reset() {
  const [sp] = useSearchParams(); const { say } = useApp(); const nav = useNavigate(); const [pw, setPw] = useState("");
  return (<div className="wrap sec"><h1 className="g">Choose a new password</h1><form className="form" onSubmit={async (e) => { e.preventDefault(); try { await api("/auth/reset", { method: "POST", body: { token: sp.get("token"), password: pw } }); say("Password updated. Log in now"); nav("/"); } catch (x) { say(x.message); } }}>
    <input type="password" required minLength={8} placeholder="New password (8+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="btn">Update password</button></form></div>);
}
