//the library brain. saves books into books.json
//token is stored.... somewhere...
import crypto from "crypto";

const REPO = "tradermonkey/wastelandia";
const URL = `https://api.github.com/repos/${REPO}/contents/books.json`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "nah" });

  const author = String(req.body?.author || "").trim().slice(0, 50);
  const text = String(req.body?.text || "").trim().slice(0, 5000);
  if (!text) return res.status(400).json({ error: "u didnt write anything bro" });

  //w opsec ip scrambler
  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const who = crypto.createHash("sha256").update(ip + process.env.GITHUB_TOKEN).digest("hex").slice(0, 16);
  const today = new Date().toISOString().slice(0, 10);

  const gh = {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "wastelands-library"
  };

  //tries a few times in case 2  kr more people submit at the exact same time. tried doing this in class and it ended up exploding
  for (let i = 0; i < 3; i++) {
    let books = [], sha;
    const r = await fetch(URL, { headers: gh });
    if (r.ok) {
      const file = await r.json();
      sha = file.sha;
      books = JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
    }

    if (books.some(b => b.who == who && b.date == today)) {
      return res.status(429).json({ error: "1 book a day greedy" });
    }

    books.push({ id: books.length + 1, author: author || "anonymous", text: text, date: today, who: who });

    const save = await fetch(URL, {
      method: "PUT",
      headers: gh,
      body: JSON.stringify({
        message: "new book",
        content: Buffer.from(JSON.stringify(books, null, 2)).toString("base64"),
        sha: sha
      })
    });

    if (save.ok) return res.json({ ok: true, id: books.length });
    if (save.status != 409 && save.status != 422) return res.status(500).json({ error: "something broke" });
  }

  res.status(500).json({ error: "library too busy try again" });
}