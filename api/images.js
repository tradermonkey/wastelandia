//gets the images from a discord channel
//the token lives in vercel settings, not here, so nobody can see it
export default async function handler(req, res) {
  const token = process.env.DISCORD_TOKEN;
  const channel = process.env.DISCORD_CHANNEL;

  const r = await fetch(`https://discord.com/api/v10/channels/${channel}/messages?limit=100`, {
    headers: { Authorization: `Bot ${token}` }
  });
  const messages = await r.json();

  //only keep the image links
  const images = [];
  for (const m of messages) {
    for (const a of m.attachments || []) {
      if (a.content_type && a.content_type.startsWith("image/")) images.push(a.url);
    }
  }

  //remembers the result for 5 mins so discord doesnt get spammed
  res.setHeader("Cache-Control", "s-maxage=300");
  res.json(images);
}
