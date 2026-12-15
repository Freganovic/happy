const { readStore, writeStore } = require("../lib/blobStore");

const ALLOWED_PATH = /^(wishes\/[A-Za-z0-9_-]{1,80}|album\/photos)$/;
const MAX_DOC_BYTES = 256 * 1024;

module.exports = async (req, res) => {
  if (req.method !== "PUT") return res.status(405).json({ error: "method_not_allowed" });
  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
  } catch (e) {
    return res.status(400).json({ error: "bad_request" });
  }
  if (typeof body.path !== "string" || !ALLOWED_PATH.test(body.path)) {
    return res.status(400).json({ error: "invalid_path" });
  }
  if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
    return res.status(400).json({ error: "invalid_data" });
  }
  if (Buffer.byteLength(JSON.stringify(body.data)) > MAX_DOC_BYTES) {
    return res.status(413).json({ error: "too_large" });
  }
  try {
    const store = await readStore();
    store[body.path] = body.data;
    await writeStore(store);
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: "write_failed" });
  }
};
