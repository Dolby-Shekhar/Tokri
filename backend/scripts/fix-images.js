// Maintenance script: HEAD-checks every product/category image URL and replaces
// dead ones with a deterministic picsum.photos image (always resolves).
//
// Usage (from the backend folder):
//   node scripts/fix-images.js         # fix dead images
//   node scripts/fix-images.js --dry   # report only, change nothing
const path = require("path");
const http = require("http");
const https = require("https");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");

const DRY = process.argv.includes("--dry");

const checkUrl = (url) =>
  new Promise((resolve) => {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return resolve(false); // relative or malformed URL
    }
    if (!["http:", "https:"].includes(parsed.protocol)) return resolve(false);
    const client = parsed.protocol === "https:" ? https : http;
    const req = client.request(url, { method: "HEAD", timeout: 8000 }, (res) =>
      resolve(res.statusCode >= 200 && res.statusCode < 400),
    );
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
    req.end();
  });

const slug = (s) =>
  encodeURIComponent(String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-"));
const fallback = (name) => `https://picsum.photos/seed/${slug(name)}/600/600`;

(async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Create backend/.env first.");
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  const products = db.collection("products");
  const categories = db.collection("categories");

  const stats = { checked: 0, deadProducts: 0, deadCategories: 0 };

  for (const p of await products.find({}).toArray()) {
    const images = [...(p.images || [])];
    let changed = false;
    for (let i = 0; i < images.length; i++) {
      stats.checked++;
      if (await checkUrl(images[i])) continue;
      console.log(`DEAD product "${p.name}": ${images[i]}`);
      images[i] = fallback(p.name);
      changed = true;
      stats.deadProducts++;
    }
    if (changed && !DRY) {
      await products.updateOne({ _id: p._id }, { $set: { images } });
    }
  }

  for (const c of await categories.find({}).toArray()) {
    if (!c.image) continue;
    stats.checked++;
    if (await checkUrl(c.image)) continue;
    console.log(`DEAD category "${c.name}": ${c.image}`);
    stats.deadCategories++;
    if (!DRY) {
      await categories.updateOne({ _id: c._id }, { $set: { image: fallback(c.name) } });
    }
  }

  console.log(`\n${DRY ? "[dry run] " : ""}Summary:`, stats);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
