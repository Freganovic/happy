const crypto = require("crypto");
const { put } = require("@vercel/blob");

// Batas Vercel untuk body request sekitar 4,5 MB, karena foto dikirim dalam base64
// maka foto asli dibatasi sekitar 3 MB.
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  const m = /^data:(image\/(?:jpeg|png|gif|webp));base64,(.+)$/.exec(body.data || "");
  if (!m) return res.status(400).json({ error: "unsupported_type" });
  const buf = Buffer.from(m[2], "base64");
  if (buf.length > MAX_IMAGE_BYTES) return res.status(413).json({ error: "too_large" });
  const id = crypto.randomBytes(12).toString("hex");
  try {
    const blob = await put(`album/${id}`, buf, {
      access: "public",
      contentType: m[1],
      addRandomSuffix: false,
    });
    return res.status(200).json({ id, url: blob.url });
  } catch (e) {
    return res.status(500).json({ error: "upload_failed" });
  }
};
