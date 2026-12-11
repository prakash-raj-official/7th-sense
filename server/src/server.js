import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Razorpay from "razorpay";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const app = express();
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((x) => x.trim());
app.use(cors({ origin(origin, cb) { if (!origin || allowedOrigins.includes(origin)) return cb(null, true); return cb(fail(403, "Origin not allowed")); }, credentials: true }));
app.use(express.json());
const rzp = process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_KEY_ID.includes("xxx") ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET }) : null;
const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = (f) => (req, res, next) => f(req, res).catch(next);
const sign = (u) => jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
const auth = (req, _res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), process.env.JWT_SECRET); next(); }
  catch { next(fail(401, "Please log in")); }
};
const admin = (req, _res, next) => (req.user.role === "ADMIN" ? next() : next(fail(403, "Admins only")));

// Auth
app.post("/api/auth/register", wrap(async (req, res) => {
  const b = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8) }).parse(req.body);
  if (await db.user.findUnique({ where: { email: b.email } })) throw fail(409, "Email already registered");
  const u = await db.user.create({ data: { ...b, password: await bcrypt.hash(b.password, 10) } });
  res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role } });
}));
app.post("/api/auth/login", wrap(async (req, res) => {
  const u = await db.user.findUnique({ where: { email: String(req.body.email) } });
  if (!u || !(await bcrypt.compare(String(req.body.password), u.password))) throw fail(401, "Wrong email or password");
  res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role } });
}));

// Catalogue: categories tree, search, filters, tags, colours, sale %, pagination
const withSale = (p) => ({ ...p, discountPercent: p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0, colors: [...new Set((p.variants || []).map((x) => x.color))] });
app.get("/api/categories", wrap(async (_req, res) => res.json(await db.category.findMany({ where: { parentId: null }, include: { children: true } }))));
app.get("/api/products", wrap(async (req, res) => {
  const { q, category, gender, tag, color, min, max, sort } = req.query;
  const page = Math.max(+req.query.page || 1, 1), limit = Math.min(+req.query.limit || 12, 48);
  let ids;
  if (category) { const c = await db.category.findUnique({ where: { slug: String(category) }, include: { children: true } }); ids = c ? [c.id, ...c.children.map((x) => x.id)] : [-1]; }
  const vf = { ...(color && { color: String(color) }), ...(req.query.instock && { stock: { gt: 0 } }) };
  const where = { active: true, ...(ids && { categoryId: { in: ids } }), ...(gender && { gender }), ...(tag && { tags: { contains: String(tag) } }), ...(Object.keys(vf).length && { variants: { some: vf } }), ...((min || max) && { price: { ...(min && { gte: +min }), ...(max && { lte: +max }) } }), ...(q && { name: { contains: String(q) } }) };
  const orderBy = sort === "lo" ? { price: "asc" } : sort === "hi" ? { price: "desc" } : { id: "desc" };
  let items = (await db.product.findMany({ where, orderBy, include: { variants: true, category: true } })).map(withSale);
  if (sort === "rand") items.sort(() => Math.random() - 0.5);
  if (sort === "discount") items.sort((a, b) => b.discountPercent - a.discountPercent);
  res.json({ total: items.length, page, pages: Math.ceil(items.length / limit), items: items.slice((page - 1) * limit, page * limit) });
}));
app.get("/api/products/:ref", wrap(async (req, res) => {
  const r = req.params.ref;
  const p = await db.product.findFirst({ where: { active: true, ...(/^[0-9]+$/.test(r) ? { id: +r } : { slug: r }) }, include: { variants: true, category: true } });
  if (!p) throw fail(404, "Product not found");
  const agg = await db.review.aggregate({ where: { productId: p.id, approved: true }, _avg: { rating: true }, _count: true });
  res.json({ ...withSale(p), rating: agg._avg.rating, reviewCount: agg._count });
}));

// Wishlist
app.get("/api/wishlist", auth, wrap(async (req, res) => res.json(await db.wishlist.findMany({ where: { userId: req.user.id }, include: { product: true } }))));
app.post("/api/wishlist/:productId", auth, wrap(async (req, res) => {
  const key = { userId_productId: { userId: req.user.id, productId: +req.params.productId } };
  if (await db.wishlist.findUnique({ where: key })) await db.wishlist.delete({ where: key });
  else await db.wishlist.create({ data: { userId: req.user.id, productId: +req.params.productId } });
  res.json({ ok: true });
}));

// Pricing: the server decides price, stock and discount, never the browser
async function price(items, code) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) throw fail(400, "Your cart is invalid");
  const merged = new Map();
  for (const item of items) {
    if (!Number.isInteger(item.variantId) || item.variantId < 1 || !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 20) throw fail(400, "Invalid product quantity");
    merged.set(item.variantId, (merged.get(item.variantId) || 0) + item.qty);
  }
  const cleanItems = [...merged].map(([variantId, qty]) => ({ variantId, qty }));
  if (cleanItems.some((x) => x.qty > 20)) throw fail(400, "Maximum quantity per size is 20");
  const vs = await db.variant.findMany({ where: { id: { in: cleanItems.map((i) => i.variantId) } }, include: { product: true } });
  let subtotal = 0;
  const lines = cleanItems.map((i) => {
    const v = vs.find((x) => x.id === i.variantId);
    if (!v) throw fail(400, "An item in your cart is no longer available. Please add it again");
    if (v.stock < i.qty) throw fail(400, `Only ${v.stock} left: ${v.product.name} ${v.size}`);
    subtotal += v.product.price * i.qty;
    return { variantId: v.id, qty: i.qty, price: v.product.price };
  });
  let discount = 0;
  if (code) {
    const c = await db.coupon.findUnique({ where: { code: code.toUpperCase() } });
    if (!c || !c.active || subtotal < c.minOrder) throw fail(400, "Invalid coupon");
    if (!Number.isInteger(c.percent) || c.percent < 0 || c.percent > 100) throw fail(400, "Coupon is not configured correctly");
    discount = Math.round((subtotal * c.percent) / 100);
  }
  const shipping = subtotal >= 1999 ? 0 : 149;
  return { lines, subtotal, discount, shipping, total: subtotal - discount + shipping };
}
app.post("/api/cart/price", wrap(async (req, res) => { const { lines, ...t } = await price(req.body.items, req.body.coupon); res.json(t); }));

// Checkout: Cash on Delivery or Razorpay
app.post("/api/orders", auth, wrap(async (req, res) => {
  const b = z.object({ items: z.array(z.object({ variantId: z.number(), qty: z.number().min(1) })).min(1), coupon: z.string().optional(), address: z.string().min(10), payment: z.enum(["COD", "RAZORPAY"]) }).parse(req.body);
  if (b.payment === "RAZORPAY" && !rzp) throw fail(503, "Online payments are not configured");
  if (!(await db.user.findUnique({ where: { id: req.user.id } }))) throw fail(401, "Your session expired. Please log in again");
  const t = await price(b.items, b.coupon);
  const rzpOrder = b.payment === "RAZORPAY" ? await rzp.orders.create({ amount: t.total * 100, currency: "INR" }) : null;
  const order = await db.$transaction(async (tx) => {
    for (const l of t.lines) {
      const changed = await tx.variant.updateMany({ where: { id: l.variantId, stock: { gte: l.qty } }, data: { stock: { decrement: l.qty } } });
      if (changed.count !== 1) throw fail(409, "Stock changed while checking out. Please review your cart");
    }
    return tx.order.create({ data: { userId: req.user.id, payment: b.payment, subtotal: t.subtotal, discount: t.discount, shipping: t.shipping, total: t.total, coupon: b.coupon, address: b.address, rzpOrderId: rzpOrder?.id, items: { create: t.lines } } });
  });
  console.log(`Order #${order.id} saved (${b.payment}) total Rs ${t.total}`);
  res.json({ order, razorpay: rzpOrder && { key: process.env.RAZORPAY_KEY_ID, orderId: rzpOrder.id, amount: rzpOrder.amount } });
}));
app.post("/api/payments/verify", auth, wrap(async (req, res) => {
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = req.body;
  if (!o || !p || !s || !process.env.RAZORPAY_KEY_SECRET) throw fail(400, "Payment verification failed");
  const expect = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(`${o}|${p}`).digest("hex");
  const a = Buffer.from(expect, "hex"), b = Buffer.from(String(s), "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw fail(400, "Payment verification failed");
  const updated = await db.order.updateMany({ where: { rzpOrderId: o, userId: req.user.id, paid: false }, data: { paid: true, rzpPaymentId: p, status: "CONFIRMED" } });
  if (!updated.count) {
    const existing = await db.order.findFirst({ where: { rzpOrderId: o, userId: req.user.id, paid: true, rzpPaymentId: p } });
    if (!existing) throw fail(404, "Matching pending order was not found");
  }
  res.json({ ok: true });
}));

// Order history and tracking
app.get("/api/orders", auth, wrap(async (req, res) => res.json(await db.order.findMany({ where: { userId: req.user.id }, orderBy: { id: "desc" }, include: { items: { include: { variant: { include: { product: true } } } } } }))));

// Admin
app.post("/api/admin/products", auth, admin, wrap(async (req, res) => {
  const { variants = [], ...p } = req.body;
  res.json(await db.product.create({ data: { ...p, variants: { create: variants } } }));
}));
app.put("/api/admin/products/:id", auth, admin, wrap(async (req, res) => res.json(await db.product.update({ where: { id: +req.params.id }, data: req.body }))));
app.put("/api/admin/variants/:id", auth, admin, wrap(async (req, res) => res.json(await db.variant.update({ where: { id: +req.params.id }, data: { stock: +req.body.stock } }))));
app.get("/api/admin/orders", auth, admin, wrap(async (_req, res) => res.json(await db.order.findMany({ orderBy: { id: "desc" }, include: { user: { select: { name: true, email: true } }, items: true } }))));
app.put("/api/admin/orders/:id", auth, admin, wrap(async (req, res) => res.json(await db.order.update({ where: { id: +req.params.id }, data: { status: req.body.status, ...(req.body.status === "DELIVERED" && { paid: true }) } }))));
app.get("/api/admin/customers", auth, admin, wrap(async (_req, res) => res.json(await db.user.findMany({ where: { role: "CUSTOMER" }, select: { id: true, name: true, email: true, createdAt: true, _count: { select: { orders: true } } } }))));
app.get("/api/admin/reports", auth, admin, wrap(async (_req, res) => {
  const t = await db.order.aggregate({ where: { status: { not: "CANCELLED" } }, _sum: { total: true }, _count: true });
  const top = await db.orderItem.groupBy({ by: ["variantId"], _sum: { qty: true }, orderBy: { _sum: { qty: "desc" } }, take: 5 });
  res.json({ revenue: t._sum.total || 0, orders: t._count, topVariants: top });
}));
app.get("/api/admin/coupons", auth, admin, wrap(async (_req, res) => res.json(await db.coupon.findMany())));
app.post("/api/admin/coupons", auth, admin, wrap(async (req, res) => res.json(await db.coupon.create({ data: req.body }))));


// Login with OTP (mobile). Plug an SMS provider into sendSms (MSG91, Twilio, etc.)
const sendSms = async (phone, text) => { if (process.env.NODE_ENV !== "production") console.log(`SMS to ${phone}: ${text}`); };
const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
app.post("/api/auth/otp/request", wrap(async (req, res) => {
  const { phone } = z.object({ phone: z.string().regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit mobile number") }).parse(req.body);
  const recent = await db.otp.count({ where: { phone, expiresAt: { gt: new Date(Date.now() + 4 * 60 * 1000) } } });
  if (recent >= 3) throw fail(429, "Too many requests. Try again in a few minutes");
  const code = String(crypto.randomInt(100000, 999999));
  await db.otp.create({ data: { phone, codeHash: sha(code), expiresAt: new Date(Date.now() + 5 * 60 * 1000) } });
  await sendSms(phone, `${code} is your 7TH SENSE login code. Valid for 5 minutes.`);
  res.json({ ok: true });
}));
app.post("/api/auth/otp/verify", wrap(async (req, res) => {
  const { phone, code } = req.body;
  const o = await db.otp.findFirst({ where: { phone: String(phone), expiresAt: { gt: new Date() } }, orderBy: { id: "desc" } });
  if (!o || o.attempts >= 5) throw fail(400, "Code expired. Request a new one");
  if (o.codeHash !== sha(String(code))) { await db.otp.update({ where: { id: o.id }, data: { attempts: { increment: 1 } } }); throw fail(400, "Wrong code"); }
  await db.otp.deleteMany({ where: { phone: String(phone) } });
  let u = await db.user.findFirst({ where: { phone: String(phone) } });
  if (!u) u = await db.user.create({ data: { phone: String(phone), name: "Customer", email: `${phone}@phone.7thsense.local`, password: await bcrypt.hash(crypto.randomUUID(), 10) } });
  res.json({ token: sign(u), user: { id: u.id, name: u.name, role: u.role } });
}));

// Lost password
const sendMail = async (to, subject, text) => { if (process.env.NODE_ENV !== "production") console.log(`MAIL to ${to}: ${subject}\n${text}`); };
app.post("/api/auth/forgot", wrap(async (req, res) => {
  const u = await db.user.findUnique({ where: { email: String(req.body.email) } });
  if (u) { const t = crypto.randomBytes(24).toString("hex"); await db.passwordReset.create({ data: { userId: u.id, tokenHash: sha(t), expiresAt: new Date(Date.now() + 3600e3) } }); await sendMail(u.email, "Reset your password", `${process.env.CLIENT_URL}/reset?token=${t}`); }
  res.json({ ok: true });
}));
app.post("/api/auth/reset", wrap(async (req, res) => {
  const { token, password } = z.object({ token: z.string(), password: z.string().min(8) }).parse(req.body);
  const r = await db.passwordReset.findFirst({ where: { tokenHash: sha(token), expiresAt: { gt: new Date() } } });
  if (!r) throw fail(400, "Reset link expired");
  await db.user.update({ where: { id: r.userId }, data: { password: await bcrypt.hash(password, 10) } });
  await db.passwordReset.deleteMany({ where: { userId: r.userId } });
  res.json({ ok: true });
}));

// Saved cart (mini-cart follows the customer across devices)
app.get("/api/cart", auth, wrap(async (req, res) => res.json(await db.cartItem.findMany({ where: { userId: req.user.id }, include: { variant: { include: { product: true } } } }))));
app.put("/api/cart", auth, wrap(async (req, res) => {
  const items = z.array(z.object({ variantId: z.number(), qty: z.number().min(1) })).parse(req.body.items);
  await db.$transaction([db.cartItem.deleteMany({ where: { userId: req.user.id } }), ...items.map((i) => db.cartItem.create({ data: { userId: req.user.id, ...i } }))]);
  res.json({ ok: true });
}));

// Reviews and testimonials
app.get("/api/reviews/featured", wrap(async (_req, res) => res.json(await db.review.findMany({ where: { approved: true, featured: true }, orderBy: { id: "desc" }, take: 8, include: { user: { select: { name: true } } } }))));
app.get("/api/products/:id/reviews", wrap(async (req, res) => res.json(await db.review.findMany({ where: { productId: +req.params.id, approved: true }, orderBy: { id: "desc" }, include: { user: { select: { name: true } } } }))));
app.post("/api/products/:id/reviews", auth, wrap(async (req, res) => {
  const b = z.object({ rating: z.number().min(1).max(5), text: z.string().min(5).max(1000), city: z.string().optional() }).parse(req.body);
  res.json(await db.review.create({ data: { ...b, productId: +req.params.id, userId: req.user.id } }));
}));

// Stores (Visit Us page) and contact form
app.get("/api/stores", wrap(async (_req, res) => res.json(await db.store.findMany({ where: { active: true } }))));
app.post("/api/contact", wrap(async (req, res) => {
  const b = z.object({ name: z.string().min(2), email: z.string().email(), phone: z.string().optional(), message: z.string().min(5) }).parse(req.body);
  await db.contactMessage.create({ data: b }); res.json({ ok: true });
}));

// Admin: categories, review moderation, stores, messages
app.post("/api/admin/categories", auth, admin, wrap(async (req, res) => res.json(await db.category.create({ data: req.body }))));
app.get("/api/admin/reviews", auth, admin, wrap(async (_req, res) => res.json(await db.review.findMany({ orderBy: { id: "desc" }, include: { user: { select: { name: true } }, product: { select: { name: true } } } }))));
app.put("/api/admin/reviews/:id", auth, admin, wrap(async (req, res) => res.json(await db.review.update({ where: { id: +req.params.id }, data: { approved: req.body.approved, featured: req.body.featured } }))));
app.post("/api/admin/stores", auth, admin, wrap(async (req, res) => res.json(await db.store.create({ data: req.body }))));
app.put("/api/admin/stores/:id", auth, admin, wrap(async (req, res) => res.json(await db.store.update({ where: { id: +req.params.id }, data: req.body }))));
app.delete("/api/admin/stores/:id", auth, admin, wrap(async (req, res) => res.json(await db.store.delete({ where: { id: +req.params.id } }))));
app.get("/api/admin/messages", auth, admin, wrap(async (_req, res) => res.json(await db.contactMessage.findMany({ orderBy: { id: "desc" } }))));

// Serve the built React site (after `npm run build`) so one server runs the whole store
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../client/dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (req, res, next) => (req.path.startsWith("/api") ? next() : res.sendFile(path.join(dist, "index.html"))));
}

app.use((err, _req, res, _next) => {
  if (err.name === "ZodError") return res.status(400).json({ error: err.issues[0].message });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : "Server error", ...(!err.status && process.env.NODE_ENV !== "production" && { detail: String(err.message).trim().split("\n").filter(Boolean).slice(-2).join(" ") }) });
});
app.listen(process.env.PORT || 4000, () => console.log("7TH SENSE API running"));
