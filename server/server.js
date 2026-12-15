// Backend lokal untuk website Natal & Tahun Baru 2027.
// Tanpa dependency: cukup jalankan dengan Node.js 18+ (node server/server.js).
// Menyimpan harapan (wishes) dan foto album di folder server/data/.

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "..", "public");
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const STORE_FILE = path.join(DATA_DIR, "store.json");

// Hanya path ini yang boleh ditulis dari frontend
const ALLOWED_PATH = /^(wishes\/[A-Za-z0-9_-]{1,80}|album\/photos)$/;
const MAX_DOC_BYTES = 256 * 1024;
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};
const IMG_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp" };
const EXT_TYPE = { jpg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp" };

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

let store = {};
try {
  store = JSON.parse(fs.readFileSync(STORE_FILE, "utf8"));
} catch (e) {
  store = {};
}

function saveStore() {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
}

function sendJson(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error("too_large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function handleApi(req, res, url) {
  // Ambil seluruh data (harapan + album)
  if (req.method === "GET" && url.pathname === "/api/store") {
    return sendJson(res, 200, store);
  }

  // Simpan satu dokumen (menggantikan seluruh isi dokumen)
  if (req.method === "PUT" && url.pathname === "/api/doc") {
    let body;
    try {
      body = JSON.parse(await readBody(req, MAX_DOC_BYTES + 1024));
    } catch (e) {
      return sendJson(res, 400, { error: "bad_request" });
    }
    if (!body || typeof body.path !== "string" || !ALLOWED_PATH.test(body.path)) {
      return sendJson(res, 400, { error: "invalid_path" });
    }
    if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
      return sendJson(res, 400, { error: "invalid_data" });
    }
    if (Buffer.byteLength(JSON.stringify(body.data)) > MAX_DOC_BYTES) {
      return sendJson(res, 413, { error: "too_large" });
    }
    store[body.path] = body.data;
    saveStore();
    return sendJson(res, 200, { ok: true });
  }

  // Unggah foto (dikirim sebagai data URL base64)
  if (req.method === "POST" && url.pathname === "/api/upload") {
    let body;
    try {
      body = JSON.parse(await readBody(req, MAX_UPLOAD_BYTES));
    } catch (e) {
      return sendJson(res, 413, { error: "too_large_or_bad" });
    }
    const m = /^data:(image\/(?:jpeg|png|gif|webp));base64,(.+)$/.exec((body && body.data) || "");
    if (!m) return sendJson(res, 400, { error: "unsupported_type" });
    const id = crypto.randomBytes(12).toString("hex");
    fs.writeFileSync(path.join(UPLOAD_DIR, id + "." + IMG_EXT[m[1]]), Buffer.from(m[2], "base64"));
    return sendJson(res, 200, { id, url: "/_blob/" + id });
  }

  return sendJson(res, 404, { error: "not_found" });
}

function serveBlob(res, id) {
  const file = fs.readdirSync(UPLOAD_DIR).find((f) => f.startsWith(id + "."));
  if (!file) {
    res.writeHead(404);
    return res.end("Not found");
  }
  const ext = path.extname(file).slice(1);
  res.writeHead(200, { "Content-Type": EXT_TYPE[ext] || "application/octet-stream", "Cache-Control": "public, max-age=31536000" });
  fs.createReadStream(path.join(UPLOAD_DIR, file)).pipe(res);
}

function serveStatic(res, pathname) {
  const rel = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  const full = path.normalize(path.join(PUBLIC_DIR, rel));
  if (full !== PUBLIC_DIR && !full.startsWith(PUBLIC_DIR + path.sep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(full, (err, buf) => {
    if (err) {
      res.writeHead(404);
      return res.end("Not found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(full)] || "application/octet-stream" });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) return await handleApi(req, res, url);
    const blob = /^\/_blob\/([a-f0-9]{24})$/.exec(url.pathname);
    if (blob) return serveBlob(res, blob[1]);
    return serveStatic(res, url.pathname);
  } catch (e) {
    if (!res.headersSent) sendJson(res, 500, { error: "server_error" });
  }
});

server.listen(PORT, () => {
  console.log("Christmas 2027 berjalan di http://localhost:" + PORT);
});
