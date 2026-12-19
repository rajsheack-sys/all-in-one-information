const CATEGORIES = [
  { id: "all", label: "அனைத்தும்", hue: 200 },
  { id: "world", label: "உலகம்", hue: 205 },
  { id: "asia", label: "ஆசியா", hue: 355 },
  { id: "europe", label: "ஐரோப்பா", hue: 245 },
  { id: "africa", label: "ஆப்பிரிக்கா", hue: 85 },
  { id: "middleeast", label: "மத்திய கிழக்கு", hue: 320 },
  { id: "americas", label: "அமெரிக்காக்கள்", hue: 165 },
  { id: "india", label: "இந்தியா", hue: 28 },
  { id: "tamilnadu", label: "தமிழ்நாடு", hue: 50 },
  { id: "tamil", label: "தமிழ்ச் செய்திகள்", hue: 285 },
  { id: "business", label: "வணிகம்", hue: 125 },
  { id: "tech", label: "தொழில்நுட்பம்", hue: 225 },
  { id: "science", label: "அறிவியல்", hue: 185 },
  { id: "sports", label: "விளையாட்டு", hue: 10 },
];
const PAGE_SIZE = 40;
const byId = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const state = { items: [], cat: "all", q: "", shown: PAGE_SIZE };
const $ = (id) => document.getElementById(id);

function timeAgo(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
  if (mins < 1) return "இப்போது";
  if (mins < 60) return `${mins} நிமிடம் முன்`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} மணி நேரம் முன்`;
  return `${Math.round(hrs / 24)} நாள் முன்`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  return state.items.filter(
    (i) =>
      (state.cat === "all" || i.category === state.cat) &&
      (!q || `${i.title} ${i.summary} ${i.source}`.toLowerCase().includes(q))
  );
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  return n;
}

function renderRail() {
  const rail = $("rail");
  rail.replaceChildren();
  for (const c of CATEGORIES) {
    const n = c.id === "all" ? state.items.length : state.items.filter((i) => i.category === c.id).length;
    if (c.id !== "all" && n === 0) continue;
    const b = el("button");
    b.style.setProperty("--h", c.hue);
    b.setAttribute("aria-current", String(c.id === state.cat));
    const dot = el("span", "dot");
    b.append(dot, el("span", "", c.label), el("span", "count", String(n)));
    b.onclick = () => { state.cat = c.id; state.shown = PAGE_SIZE; render(); };
    rail.append(b);
  }
}

function renderFeed() {
  const list = filtered();
  const feed = $("feed");
  feed.replaceChildren();
  for (const i of list.slice(0, state.shown)) {
    const c = byId[i.category] || byId.world;
    const li = el("li", "item");
    li.style.setProperty("--h", c.hue);
    const meta = el("div", "meta");
    meta.append(el("span", "src", i.source), el("span", "", c.label), el("time", "", timeAgo(i.published)));
    const h = el("h2");
    const a = el("a", "", i.title);
    a.href = i.link; a.target = "_blank"; a.rel = "noopener noreferrer";
    h.append(a);
    li.append(meta, h);
    if (i.summary) li.append(el("p", "", i.summary));
    feed.append(li);
  }
  $("more").hidden = list.length <= state.shown;
  if (!list.length) $("status").textContent = "பொருந்தும் செய்திகள் இல்லை. வேறு சொல்லில் தேடிப் பாருங்கள்.";
}

function render() { renderRail(); renderFeed(); }

async function init() {
  try {
    const res = await fetch("data/news.json", { cache: "no-cache" });
    const data = await res.json();
    state.items = data.items || [];
    if (!state.items.length) {
      $("status").textContent = "இன்னும் செய்திகள் ஏற்றப்படவில்லை. GitHub இல் Actions → Update news → Run workflow என்பதை இயக்குங்கள்.";
      return;
    }
    $("status").textContent = "புதுப்பிக்கப்பட்டது: " + new Date(data.generated).toLocaleString("ta-IN");
    render();
  } catch (e) {
    $("status").textContent = "செய்திகளை ஏற்ற முடியவில்லை. பக்கத்தை மீண்டும் ஏற்றிப் பாருங்கள்.";
  }
}

$("search").addEventListener("input", (e) => { state.q = e.target.value; state.shown = PAGE_SIZE; renderFeed(); });
$("more").addEventListener("click", () => { state.shown += PAGE_SIZE; renderFeed(); });
init();

// ஆப்பாக நிறுவும் வசதி (PWA)
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
let installEvent = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e;
  $("install").hidden = false;
});
$("install").addEventListener("click", async () => {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice;
  installEvent = null;
  $("install").hidden = true;
});
window.addEventListener("appinstalled", () => { $("install").hidden = true; });
