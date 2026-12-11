import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminEmail || !adminPassword || adminPassword.length < 12) {
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in server/.env before seeding.");
}
const cat = async (name, slug, parentId = null) => db.category.create({ data: { name, slug, parentId } });
const hood = await cat("Hoodies", "hoodies"), tees = await cat("T-Shirts", "t-shirts"), shirts = await cat("Shirts", "shirts"), jack = await cat("Jackets", "jackets");
const bot = await cat("Bottoms", "bottoms"), casualB = await cat("Casual", "casual-bottoms", bot.id);
const sizes = ["S", "M", "L", "XL"], colors = ["Black", "White"];
const variants = colors.flatMap((color) => sizes.map((size) => ({ color, size, stock: 20 })));
const items = [
  ["Skull Crown Hoodie", hood.id, 3499, 4299, "new-arrivals,trending-now"],
  ["Oni Mask Tee", tees.id, 1499, 1899, "new-arrivals"],
  ["Alley Writer Jacket", jack.id, 5499, 6499, "trending-now"],
  ["Chain Cargo Pants", casualB.id, 2999, 3499, ""],
  ["Dragon Oversized Tee", tees.id, 1699, 1999, "new-arrivals"],
  ["Justice Oversized Hoodie", hood.id, 3299, 3999, "trending-now"],
  ["Oni Print Shirt", shirts.id, 2299, 2799, "new-arrivals"],
  ["Chain Print Shirt", shirts.id, 2499, 2999, "trending-now"],
];
for (const [name, categoryId, price, mrp, tags] of items) await db.product.create({ data: { name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), categoryId, gender: "Men", price, mrp, tags, variants: { create: variants } } });
await db.coupon.create({ data: { code: "7TH10", percent: 10 } });
await db.user.upsert({
  where: { email: adminEmail },
  update: { role: "ADMIN", password: await bcrypt.hash(adminPassword, 12) },
  create: { name: "Store Admin", email: adminEmail, role: "ADMIN", password: await bcrypt.hash(adminPassword, 12) },
});
console.log("Seeded"); await db.$disconnect();
