// Penyimpanan harapan di Vercel Blob (satu file JSON, akses private).
const { get, put } = require("@vercel/blob");

const STORE_PATH = "data/store.json";

async function readStore() {
  const result = await get(STORE_PATH, { access: "public" }).catch((e) => {
    if (e && e.name === "BlobNotFoundError") return null;
    throw e; // error lain: jangan anggap kosong, nanti data bisa tertimpa
  });
  if (!result || !result.stream) return {};
  const text = await new Response(result.stream).text();
  return JSON.parse(text || "{}");
}

async function writeStore(store) {
  await put(STORE_PATH, JSON.stringify(store), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

module.exports = { readStore, writeStore };
