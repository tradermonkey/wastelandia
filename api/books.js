//every book ever written. add ?download on the end to get it as a json file
const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export default async function handler(req, res) {
  const r = await fetch(DB_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${DB_TOKEN}` },
    body: JSON.stringify(["LRANGE", "books", "0", "-1"])
  });
  const data = await r.json();
  const books = (data.result || []).map(b => JSON.parse(b));

  if ("download" in req.query) {
    res.setHeader("Content-Disposition", 'attachment; filename="books.json"');
  }

  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "s-maxage=10"); //so 1000 people reading at once dont spam it
  res.send(JSON.stringify(books, null, 2));
}
