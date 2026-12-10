//the library brain. saves books into the database (used to be books.json)
//token is stored.... somewhere...
import crypto from "crypto";

const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function db(...command) {
  const r = await fetch(DB_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${DB_TOKEN}` },
    body: JSON.stringify(command)
  });
  const data = await r.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "nah" });

  const author = String(req.body?.author || "").trim().slice(0, 50);
  const tittle = String(req.body?.tittle || "").trim().slice(0, 50) || "untitled";
  const text = String(req.body?.text || "").trim().slice(0, 5000);
  if (!text) return res.status(400).json({ error: "u didnt write anything brah" });

  //w opsec ip scrambler
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const who = crypto.createHash("sha256").update(ip + DB_TOKEN).digest("hex").slice(0, 16);
  const today = new Date().toISOString().slice(0, 10);

  //2 or more people submitting at the exact same time is fine now. JOY!
  try {
    const allowed = await db("SET", `limit:${who}:${today}`, "1", "NX", "EX", "172800");
    if (allowed !== "OK") return res.status(429).json({ error: "1 book allowed a day" });  //changed the wording here cause i thought it sounded gay before


    //ids are now the tittle. if theres more than 1 book with the samw tittle, then they get a number attatlest at the endto differenciate them
    let id = tittle; 
    let n = 1;
    while ((await db("SET", `tittle:${id.toLowerCase()}`, "1", "NX")) !== "OK") {
      n++;
      id = `${tittle}_${n}`;
    }
    
    await db("RPUSH", "books", JSON.stringify({ id: id, tittle: tittle, author: author || "anonymous", text: text, date: today }));

    res.json({ ok: true, id: id });
  } catch (e) {
    res.status(500).json({ error: "library broke, try again later" });
  }
}
