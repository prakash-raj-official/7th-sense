import { useEffect, useState, useCallback } from "react";
import { api, inr, orderNo } from "./api";
import { useApp } from "./store";

const useLoad = (path) => { const [d, setD] = useState(null); const load = useCallback(() => api(path).then(setD).catch(() => setD([])), [path]); useEffect(() => { load(); }, [load]); return [d, load]; };
const Table = ({ cols, rows }) => <div className="tw"><table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
const TABS = ["Overview", "Products", "Orders", "Customers", "Reviews", "Coupons", "Stores", "Messages"];

export default function Admin() {
  const { user, say } = useApp();
  const [tab, setTab] = useState("Overview");
  if (user?.role !== "ADMIN") return <div className="wrap sec"><h1 className="g">Admins only</h1><p className="mut">Log in with an admin account.</p></div>;
  const P = { say };
  return (<div className="wrap sec"><h1 className="g">Admin dashboard</h1>
    <div className="tabs">{TABS.map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div>
    {tab === "Overview" && <Overview />}{tab === "Products" && <Products {...P} />}{tab === "Orders" && <Orders {...P} />}{tab === "Customers" && <Customers />}
    {tab === "Reviews" && <Reviews {...P} />}{tab === "Coupons" && <Coupons {...P} />}{tab === "Stores" && <StoresAdmin {...P} />}{tab === "Messages" && <Messages />}
  </div>);
}

function Overview() {
  const [r] = useLoad("/admin/reports");
  if (!r) return <p className="mut">Loading</p>;
  return <div className="kpis"><div className="ord"><small>Revenue</small><b className="g big">{inr(r.revenue || 0)}</b></div><div className="ord"><small>Orders</small><b className="g big">{r.orders || 0}</b></div>
    <div className="ord"><small>Top variants (id × units sold)</small><p>{(r.topVariants || []).map((t) => `#${t.variantId} × ${t._sum.qty}`).join(", ") || "No sales yet"}</p></div></div>;
}

function Products({ say }) {
  const [d, load] = useLoad("/products?limit=48"); const [cats] = useLoad("/categories");
  const [f, setF] = useState({ name: "", slug: "", categoryId: "", gender: "Men", price: "", mrp: "", tags: "", image: "", colors: "Black,White", sizes: "S,M,L,XL", stock: 20, description: "" });
  const flat = (cats || []).flatMap((c) => [c, ...c.children]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const run = async (fn, ok) => { try { await fn(); say(ok); load(); } catch (x) { say(x.message); } };
  const create = (e) => { e.preventDefault(); run(() => api("/admin/products", { method: "POST", body: { name: f.name, slug: f.slug || f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), description: f.description || undefined, categoryId: +f.categoryId, gender: f.gender, price: +f.price, mrp: +(f.mrp || f.price), tags: f.tags, image: f.image || undefined, variants: f.colors.split(",").flatMap((c) => f.sizes.split(",").map((s) => ({ color: c.trim(), size: s.trim(), stock: +f.stock }))) } }), "Product created"); };
  return (<>
    <form className="form" onSubmit={create}><h4>Add product</h4>
      <input required placeholder="Name" value={f.name} onChange={set("name")} /><textarea placeholder="Description" value={f.description} onChange={set("description")} />
      <div><select required value={f.categoryId} onChange={set("categoryId")}><option value="">Category</option>{flat.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}</select></div>
      <div className="two"><select value={f.gender} onChange={set("gender")} aria-label="Product audience"><option value="Men">Men</option><option value="Women">Women</option><option value="Unisex">Unisex</option></select><input required type="number" placeholder="Selling price ₹" value={f.price} onChange={set("price")} /><input type="number" placeholder="MRP ₹ (for sale %)" value={f.mrp} onChange={set("mrp")} /></div>
      <input placeholder="Image URL (https://...)" value={f.image} onChange={set("image")} /><input placeholder="Tags: new-arrivals,trending-now" value={f.tags} onChange={set("tags")} />
      <div className="two"><input placeholder="Colours (comma separated)" value={f.colors} onChange={set("colors")} /><input placeholder="Sizes (comma separated)" value={f.sizes} onChange={set("sizes")} /></div>
      <input type="number" placeholder="Stock per variant" value={f.stock} onChange={set("stock")} /><button className="btn">Create product</button></form>
    <h4>Products and stock</h4>
    {(d?.items || []).map((p) => <div className="ord" key={p.id}><div className="row"><b>{p.name}</b><span>{inr(p.price)} <a className="lnk" onClick={() => run(() => api(`/admin/products/${p.id}`, { method: "PUT", body: { active: false } }), "Product hidden")}>Hide</a></span></div>
      <div className="stk">{p.variants.map((v) => <label key={v.id}>{v.color} {v.size}<input type="number" defaultValue={v.stock} onBlur={(e) => +e.target.value !== v.stock && run(() => api(`/admin/variants/${v.id}`, { method: "PUT", body: { stock: +e.target.value } }), "Stock updated")} /></label>)}</div></div>)}
  </>);
}

function Orders({ say }) {
  const [d, load] = useLoad("/admin/orders");
  const set = async (id, status) => { try { await api(`/admin/orders/${id}`, { method: "PUT", body: { status } }); say("Order updated"); load(); } catch (x) { say(x.message); } };
  return d ? <Table cols={["#", "Customer", "Date", "Total", "Payment", "Status"]} rows={d.map((o) => [orderNo(o.id), `${o.user.name} (${o.user.email})`, new Date(o.createdAt).toLocaleDateString("en-IN"), inr(o.total), `${o.payment}${o.paid ? " · paid" : ""}`,
    <select value={o.status} onChange={(e) => set(o.id, e.target.value)}>{["PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => <option key={s}>{s}</option>)}</select>])} /> : <p className="mut">Loading</p>;
}
function Customers() { const [d] = useLoad("/admin/customers"); return d ? <Table cols={["Name", "Email", "Joined", "Orders"]} rows={d.map((c) => [c.name, c.email, new Date(c.createdAt).toLocaleDateString("en-IN"), c._count.orders])} /> : null; }
function Messages() { const [d] = useLoad("/admin/messages"); return d ? <Table cols={["Date", "Name", "Email", "Message"]} rows={d.map((m) => [new Date(m.createdAt).toLocaleDateString("en-IN"), m.name, m.email, m.message])} /> : null; }
function Reviews({ say }) {
  const [d, load] = useLoad("/admin/reviews");
  const up = async (id, body) => { try { await api(`/admin/reviews/${id}`, { method: "PUT", body }); load(); } catch (x) { say(x.message); } };
  return d ? <Table cols={["Product", "By", "Rating", "Review", "Approved", "Featured"]} rows={d.map((r) => [r.product.name, r.user.name, r.rating, r.text, <input type="checkbox" checked={r.approved} onChange={(e) => up(r.id, { approved: e.target.checked, featured: r.featured })} />, <input type="checkbox" checked={r.featured} onChange={(e) => up(r.id, { approved: r.approved, featured: e.target.checked })} />])} /> : null;
}
function Coupons({ say }) {
  const [d, load] = useLoad("/admin/coupons"); const [f, setF] = useState({ code: "", percent: "", minOrder: 0 });
  return (<><form className="form" onSubmit={async (e) => { e.preventDefault(); try { await api("/admin/coupons", { method: "POST", body: { code: f.code.toUpperCase(), percent: +f.percent, minOrder: +f.minOrder } }); say("Coupon created"); load(); } catch (x) { say(x.message); } }}>
    <h4>Add coupon</h4><div className="two"><input required placeholder="CODE" onChange={(e) => setF({ ...f, code: e.target.value })} /><input required type="number" placeholder="% off" onChange={(e) => setF({ ...f, percent: e.target.value })} /></div><input type="number" placeholder="Minimum order ₹" onChange={(e) => setF({ ...f, minOrder: e.target.value })} /><button className="btn">Create</button></form>
    {d && <Table cols={["Code", "% off", "Min order", "Active"]} rows={d.map((c) => [c.code, c.percent, inr(c.minOrder), c.active ? "Yes" : "No"])} />}</>);
}
function StoresAdmin({ say }) {
  const [d, load] = useLoad("/stores"); const [f, setF] = useState({ name: "", city: "", address: "", phone: "", mapUrl: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (<><form className="form" onSubmit={async (e) => { e.preventDefault(); try { await api("/admin/stores", { method: "POST", body: f }); say("Store added"); load(); } catch (x) { say(x.message); } }}>
    <h4>Add store</h4><div className="two"><input required placeholder="Store name" onChange={set("name")} /><input required placeholder="City" onChange={set("city")} /></div><input required placeholder="Address" onChange={set("address")} /><div className="two"><input placeholder="Phone" onChange={set("phone")} /><input placeholder="Google Maps link" onChange={set("mapUrl")} /></div><button className="btn">Add store</button></form>
    {d && <Table cols={["Store", "City", "Address", ""]} rows={d.map((s) => [s.name, s.city, s.address, <a className="lnk" onClick={async () => { try { await api(`/admin/stores/${s.id}`, { method: "DELETE" }); load(); } catch (x) { say(x.message); } }}>Remove</a>])} />}</>);
}
