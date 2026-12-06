//ok i have to admit i didnt make this i used my special  buddy to make it as i have no idea how to do discor dbot stuff

//gets the images from a discord channel
//the token lives in vercel settings, not here, so nobody can see it
export default async function handler(req, res) {
  const token = process.env.DISCORD_TOKEN;
  const channel = process.env.DISCORD_CHANNEL;

  //checks the settings are actually there
  if (!token || !channel) {
    return res.status(500).json({ error: "token or channel missing in vercel settings (did u redeploy?)" });
  }

  const r = await fetch(`https://discord.com/api/v10/channels/${channel}/messages?limit=100`, {
    headers: { Authorization: `Bot ${token}` }
  });
  const messages = await r.json();

  //if discord said no, show why
  if (!r.ok) {
    return res.status(r.status).json({ error: "discord said no", discord: messages });
  }

  const images = [];
  for (const m of messages) {
    //uploaded files
    for (const a of m.attachments || []) {
      if (a.content_type && a.content_type.startsWith("image/")) images.push(a.url);
    }
    //links and gifs (tenor, image links etc)
    for (const e of m.embeds || []) {
      if (e.image && e.image.url) images.push(e.image.url);
      else if (e.thumbnail && e.thumbnail.url) images.push(e.thumbnail.url);
    }
  }

  //remembers the result for 5 mins so discord doesnt get spammed
  res.setHeader("Cache-Control", "s-maxage=300");
  res.json({ found: images.length, checked: messages.length, images: images });
}
