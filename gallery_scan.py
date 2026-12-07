import json, os, re, time, hashlib, urllib.request, urllib.error, urllib.parse

#token n channels come from github secrets so u cant see them nerd
TOKEN = os.environ["DISCORD_TOKEN"]
CHANNELS = [c.strip() for c in os.environ["DISCORD_CHANNEL"].split(",") if c.strip()]  #more than one? split em with commas
SITE = os.path.dirname(os.path.abspath(__file__))

PICS = os.path.join(SITE, "fungus")
LIST = os.path.join(SITE, "images.json")
os.makedirs(PICS, exist_ok=True)

#what ive already got, or a fresh start if its the first time
if os.path.exists(LIST):
    data = json.load(open(LIST, encoding="utf-8"))
else:
    data = {"channels": {}, "images": []}

#old version only remembered the old channel, which i dont care about anymore. new channel starts from the beginning
if "channels" not in data:
    data.pop("last_message", None)
    data["channels"] = {}

#fingerprints of every pic i already have so i dont get doubles
seen = set()
for f in os.listdir(PICS):
    seen.add(hashlib.sha1(open(os.path.join(PICS, f), "rb").read()).hexdigest())


def discord(url):
    while True:
        req = urllib.request.Request(url, headers={"Authorization": "Bot " + TOKEN, "User-Agent": "DiscordBot (wastelands, 1.0)"})
        try:
            return json.load(urllib.request.urlopen(req))
        except urllib.error.HTTPError as e:
            if e.code == 429:  #discord telling me to chill
                time.sleep(json.load(e).get("retry_after", 1))
            else:
                raise


def add(url, title, ext, video=False):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req) as r:
            stuff = r.read()
    except Exception as e:
        print(f"  couldnt grab one, skipping ({e})")
        return

    fingerprint = hashlib.sha1(stuff).hexdigest()
    if fingerprint in seen:
        print("  already got this one lol")
        return
    seen.add(fingerprint)

    new_id = len(data["images"]) + 1
    name = f"{new_id}{ext}"
    with open(os.path.join(PICS, name), "wb") as f:
        f.write(stuff)

    entry = {"id": new_id, "url": "fungus/" + name, "title": title}
    if video:
        entry["video"] = True
    data["images"].append(entry)
    print(f"  #{new_id} {title}")


def ext_of(url, default):
    return os.path.splitext(urllib.parse.urlparse(url).path)[1].lower() or default


added_before = len(data["images"])
print(f"carrying on from #{added_before}...")

for channel in CHANNELS:
    print(f"checking channel {channel}...")
    last = data["channels"].get(channel, "0")  #new channel = start from the very beginning

    while True:
        batch = discord(f"https://discord.com/api/v10/channels/{channel}/messages?after={last}&limit=100")
        if not batch:
            break

        batch.sort(key=lambda m: int(m["id"]))  #oldest first or the ids go wonky

        for m in batch:
            title = re.sub(r"https?://\S+", "", m["content"]).strip()  #no links in titles

            #real pics n gifs
            for a in m.get("attachments", []):
                if (a.get("content_type") or "").startswith("image/"):
                    add(a["url"], title, ext_of(a["url"], ".png"))

            #tenor gifs (secretly videos) and image links
            for e in m.get("embeds", []):
                if e.get("type") == "gifv" and e.get("video", {}).get("url"):
                    add(e["video"]["url"], title, ".mp4", video=True)
                elif e.get("type") == "image" and e.get("thumbnail", {}).get("url"):
                    add(e["thumbnail"]["url"], title, ext_of(e["thumbnail"]["url"], ".png"))

            last = m["id"]

        data["channels"][channel] = last

        #save after every 100 so if it crashes i dont lose everything
        json.dump(data, open(LIST, "w", encoding="utf-8"), indent=2, ensure_ascii=False)

        if len(batch) < 100:
            break

print(f"done! {len(data['images']) - added_before} new, {len(data['images'])} total")