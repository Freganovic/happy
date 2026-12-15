const { readStore } = require("../lib/blobStore");

module.exports = async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ error: "method_not_allowed" });
  try {
    const store = await readStore();
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(store);
  } catch (e) {
    return res.status(500).json({ error: "read_failed" });
  }
};
