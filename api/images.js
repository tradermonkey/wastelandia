//ok i have to admit i didnt make this i used my special  buddy to make it as i have no idea how to do discor dbot stuff

//bot takes the images from the discord (secret bot not super opsec)
//token is hidden in vercel so you stupid little stupid dumb stupid stupiders cant take my token hahahahahaha fuck you
export default async function handler(req, res) {
  const r = await fetch(`https://discord.com/api/v10/channels/${process.env.DISCORD_CHANNEL}/messages?limit=100`, {
    headers: { Authorization: `Bot ${process.env.DISCORD_TOKEN}` }
  });
  const messages = await r.json();

  //only real pics n gifs, the message is the title
  const images = [];
  for (const m of messages) {
    for (const a of m.attachments) {
      if (a.content_type?.startsWith("image/")) images.push({ url: a.url, title: m.content });
    }
  }

  res.setHeader("Cache-Control", "s-maxage=300"); //cooldown 
  res.json(images);
}
  res.json({ found: images.length, checked: messages.length, images: images });
}
