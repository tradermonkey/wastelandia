import os, json
#grabs every image in secrets and puts the names in list.json
#looks in the same folder as this script so it works from anywhere
here = os.path.dirname(os.path.abspath(__file__))
secrets = os.path.join(here, "secrets")

files = [f for f in os.listdir(secrets) if f.lower().endswith((".png", ".jpg", ".jpeg", ".gif", ".webp"))]
json.dump(files, open(os.path.join(secrets, "list.json"), "w"))
print(len(files), "images listed")

#im over here stroking my dick i got lotion on my dick rn im just stroking my shit. im horny as fuck man im a freak man like fr