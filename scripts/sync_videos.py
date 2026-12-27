"""Synchronize the public uploads list. No third-party dependencies. API key is read from environment."""
import json, os, re, sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError, URLError
ROOT = Path(__file__).resolve().parents[1]
CHANNEL = "UCpdaiX8Zf0FkTn5jZ4O25aA"
API_URL = "https://www.googleapis.com/youtube/v3/"
def load(name):
    return json.loads((ROOT/"data"/name).read_text(encoding="utf-8"))
def fetch(endpoint, **params):
    # Never log URLs with API keys, exception bodies, or request parameters.
    try:
        with urlopen(API_URL+endpoint+"?"+urlencode(dict(params,key=os.environ["YOUTUBE_API_KEY"])),timeout=30) as r:
            return json.load(r)
    except HTTPError as e:
        raise RuntimeError(f"YouTube API {endpoint}: HTTP {e.code}") from None
    except (URLError,TimeoutError):
        raise RuntimeError(f"YouTube API {endpoint}: network error") from None
def categorize(title,tags):
    s=(title+" "+" ".join(tags)).lower()
    if "nextcloud" in s or "immich" in s: return "Self-hosting"
    if "windows server" in s or "esxi" in s: return "Windows Server & virtualization"
    if any(t in s for t in ("proxmox","homelab","home lab","portainer","qnap")): return "Proxmox & home lab"
    if any(t in s for t in ("linux","ubuntu","kali","htop","ncdu")) and "windows" not in s: return "Linux"
    if "windows" in s: return "Windows"
    return "Other"
def main():
    if not os.getenv("YOUTUBE_API_KEY"):
        print("No YOUTUBE_API_KEY configured; catalog unchanged.")
        return
    old={v["videoId"]:v for v in load("videos.json")}
    overrides=load("video-overrides.json")
    ch=fetch("channels",part="contentDetails",id=CHANNEL)["items"]
    if len(ch)!=1: raise RuntimeError("Channel not found")
    playlist=ch[0]["contentDetails"]["relatedPlaylists"]["uploads"]
    ids=[]; page=None
    while True:
        params=dict(part="contentDetails",playlistId=playlist,maxResults=50)
        if page: params["pageToken"]=page
        result=fetch("playlistItems",**params)
        ids.extend(item["contentDetails"]["videoId"] for item in result["items"])
        page=result.get("nextPageToken")
        if not page:break
    ids=list(dict.fromkeys(ids))
    if not ids: raise RuntimeError("Empty upload list; refusing to overwrite catalog")
    rows=[]
    for i in range(0,len(ids),50):
        result=fetch("videos",part="snippet,contentDetails,status",id=",".join(ids[i:i+50]))
        for v in result["items"]:
            if v["status"].get("privacyStatus")!="public": continue
            key=v["id"]; sn=v["snippet"]
            if sn.get("channelId")!=CHANNEL or not re.fullmatch(r"[A-Za-z0-9_-]{11}",key): continue
            prior=old.get(key,{}); custom=overrides.get(key,{})
            category=custom.get("category") or prior.get("category") or categorize(sn["title"],sn.get("tags",[]))
            # Data API does not expose canonical Shorts classification. Keep verified formats;
            # fresh entries are unclassified, unless manually overridden after verification.
            fmt=custom.get("format") or prior.get("format") or "unclassified"
            thumb=sn.get("thumbnails",{})
            thumb=next((thumb[k]["url"] for k in ("maxres","standard","high","medium","default") if k in thumb),f"https://i.ytimg.com/vi/{key}/hqdefault.jpg")
            rows.append(dict(videoId=key,title=sn["title"],url=f"https://www.youtube.com/watch?v={key}",published=sn["publishedAt"],description=sn.get("description",""),thumbnail=thumb,category=category,topics=[category],format=fmt,duration=v["contentDetails"].get("duration"),guide=custom.get("guide") or prior.get("guide")))
    if not rows:raise RuntimeError("No public videos returned; catalog unchanged")
    rows.sort(key=lambda v:v["published"], reverse=True)
    path=ROOT/"data"/"videos.json"
    tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");tmp.replace(path)
    print(f"Synchronized {len(rows)} public videos.")
if __name__=="__main__":
    try:main()
    except RuntimeError as e: print(str(e),file=sys.stderr);sys.exit(1)
