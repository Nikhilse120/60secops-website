(() => {
  const full = document.getElementById("video-catalog");
  const latest = document.getElementById("latest-videos");
  const pending = document.getElementById("guide-video-pending");
  if (!full && !latest && !pending) return;
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const videoUrl = id => "https://www.youtube.com/watch?v=" + id;
  const validId = id => /^[A-Za-z0-9_-]{11}$/.test(id);
  const guideUrl = value => typeof value === "string" && /^\/blog\/[a-z0-9-]+\/$/.test(value) ? value : null;
  function card(v) {
    const card = node("article", "", "tutorial-card");
    const link = node("a"); link.href = videoUrl(v.videoId); link.tabIndex = -1; link.setAttribute("aria-hidden", "true");
    const img = node("img"); img.alt = ""; img.loading = "lazy"; img.src = "https://i.ytimg.com/vi/" + v.videoId + "/hqdefault.jpg";
    img.addEventListener("error", () => { img.src = "/assets/60secops-logo.png"; }, { once:true });
    link.append(img); card.append(link);
    const body = node("div"), type = v.format === "long" ? "Tutorial" : v.format === "short" ? "Short" : "Video";
    body.append(node("p", (v.category || "Other") + " · " + type, "topic"));
    const h = node("h3"), title = node("a", v.title); title.href = videoUrl(v.videoId); h.append(title); body.append(h);
    const actions = node("p", "", "catalog-links"), watch = node("a", "Watch video ↗"); watch.href = videoUrl(v.videoId); actions.append(watch);
    const guide = guideUrl(v.guide);
    if (guide) { const a = node("a", "Read guide"); a.href = guide; actions.append(a); }
    body.append(actions); card.append(body); return card;
  }
  const status = document.getElementById("catalog-status");
  fetch("/data/videos.json", {cache:"no-cache"}).then(r => {
    if (!r.ok) throw Error("Catalog unavailable"); return r.json();
  }).then(data => {
    const videos = data.filter(v => validId(v.videoId) && typeof v.title === "string").sort((a,b) => String(b.published).localeCompare(String(a.published)));
    if (pending) {
      const match = videos.find(v => v.guide === "/blog/windows-11-boot-repair/" && v.format === "long");
      if (match) { const a = node("a", "Watch the full boot repair walkthrough ↗"); a.href = videoUrl(match.videoId); pending.replaceChildren(a); }
    }
    if (latest) {
      // Latest public uploads, including new videos whose format has not yet been classified.
      latest.replaceChildren(...videos.filter(v => v.format !== "short").slice(0,3).map(card));
      if (!latest.children.length) latest.append(node("p", "Browse the full video library for recent videos."));
    }
    if (!full) return;
    const search = document.getElementById("video-search"), format = document.getElementById("video-format"), category = document.getElementById("video-category");
    for (const name of [...new Set(videos.map(v => v.category||"Other"))].sort()) { const o=node("option",name);o.value=name;category.append(o); }
    function render() {
      const query = search.value.trim().toLowerCase();
      const items=videos.filter(v => (format.value==="all" || (v.format||"unclassified")===format.value) && (category.value==="all" || (v.category||"Other")===category.value) && [v.title,v.category,v.description].some(x=>String(x||"").toLowerCase().includes(query)));
      full.replaceChildren(...items.map(card));
      status.textContent=items.length + " of " + videos.length + " videos" + (items.length ? "" : " — no matching videos");
    }
    search.addEventListener("input", render);format.addEventListener("change",render);category.addEventListener("change",render);render();
  }).catch(() => { if(status) status.textContent = "The catalog could not load. Visit the YouTube channel or try refreshing."; });
})();
