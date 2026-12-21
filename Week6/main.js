import { notices } from "./notices.js";

const list = document.querySelector("#noticeGrid");
const search = document.querySelector("#search");
const noticeForm = document.querySelector("#noticeForm");

const CLS = { Academic: "academic", Event: "events", General: "general" };

const formatDate = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });

const makeBlock = (block) => {
  if (block.type === "ul") {
    const ul = document.createElement("ul");
    block.items.forEach((text) => {
      const li = document.createElement("li");
      li.textContent = text;
      ul.appendChild(li);
    });
    return ul;
  }

  if (block.type === "links") {
    const p = document.createElement("p");
    block.items.forEach((item, i) => {
      if (i > 0) p.append(" ");
      const a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.text;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      p.appendChild(a);
    });
    return p;
  }

  const el = document.createElement(block.type === "h3" ? "h4" : "p");
  const target = block.bold ? el.appendChild(document.createElement("strong")) : el;
  (block.text ?? "").split("\n").forEach((line, i) => {
    if (i > 0) target.appendChild(document.createElement("br"));
    target.append(line);
  });
  return el;
};

const makeNotice = (n) => {
  const article = document.createElement("article");
  article.className = `notice ${n.pinned ? "pinned " : ""}${CLS[n.category] ?? "general"}`;

  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = n.pinned ? `Pinned \u00b7 ${n.category}` : n.category;

  const h3 = document.createElement("h3");
  h3.textContent = n.title;

  article.append(tag, h3);

  const split = n.preview ?? n.body.length;
  n.body.slice(0, split).forEach((b) => article.appendChild(makeBlock(b)));

  const rest = n.body.slice(split);
  if (rest.length) {
    const more = document.createElement("div");
    more.className = "notice-more";
    more.hidden = true;
    rest.forEach((b) => more.appendChild(makeBlock(b)));

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "see-more";
    btn.textContent = "See more";
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", () => {
      const opening = more.hidden;
      more.hidden = !opening;
      btn.textContent = opening ? "See less" : "See more";
      btn.setAttribute("aria-expanded", String(opening));
    });

    article.append(more, btn);
  }

  const small = document.createElement("small");
  const time = document.createElement("time");
  time.dateTime = n.date;
  time.textContent = formatDate(n.date);
  small.append("Posted ", time);
  article.append(small);

  return article;
};

function render(items) {
  list.innerHTML = "";
  if (items.length === 0) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No notices found.";
    list.appendChild(p);
    return;
  }
  items.forEach((n) => list.appendChild(makeNotice(n)));
}

render(notices);

const blockText = (b) =>
  b.text ?? (b.items ?? []).map((i) => (typeof i === "string" ? i : i.text)).join(" ");

const textOf = (n) =>
  [n.title, n.category, ...n.body.map(blockText)]
    .join(" ")
    .toLowerCase();

search.addEventListener("input", () => {
  const text = search.value.trim().toLowerCase();
  render(notices.filter((n) => textOf(n).includes(text)));
});

noticeForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = noticeForm.elements;

  notices.unshift({
    id: Date.now(),
    title: f.title.value.trim(),
    date: f.date.value || new Date().toLocaleDateString("en-CA"),
    category: f.category.selectedOptions[0].text,
    body: [{ type: "p", text: f.message.value.trim() }],
  });

  search.value = "";
  render(notices);

  noticeForm.reset();
  document.querySelector("#notices").scrollIntoView({ behavior: "smooth" });
});

const splash = document.querySelector("#splash");
let splashStarted = false;
function runSplash() {
  if (splashStarted) return;
  splashStarted = true;
  splash.classList.add("run");
  setTimeout(() => splash.classList.add("hide"), 3000);
}
if (document.readyState === "complete") runSplash();
else { window.addEventListener("load", runSplash); setTimeout(runSplash, 3500); }

const root = document.documentElement;
const themeBtns = document.querySelectorAll("#theme-toggle, #auth-theme");
const THEME_KEY = "stnhs-theme";

function setTheme(theme) {
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeBtns.forEach((b) => {
    b.setAttribute("aria-pressed", String(dark));
    b.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  });
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
}

let savedTheme = "light";
try { savedTheme = localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light"; } catch (e) {}
setTheme(savedTheme);
themeBtns.forEach((b) => b.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark")));

const dialog = document.querySelector("#auth");
const form = dialog.querySelector("form");
const panel = dialog.querySelector(".auth-panel");
const art = dialog.querySelector(".auth-art");
const msg = dialog.querySelector(".auth-msg");
const tabs = dialog.querySelectorAll("[role=tab]");
const signupOnly = dialog.querySelectorAll(".signup-only");
const nameInput = dialog.querySelector("#a-name");
const passInput = dialog.querySelector("#a-pass");
const eye = dialog.querySelector("#a-eye");
const strength = dialog.querySelector(".strength");
const strengthText = dialog.querySelector(".strength-text");
const bars = dialog.querySelectorAll(".bars i");
const success = dialog.querySelector(".auth-success");
const userName = document.querySelector("#user-name");
const logoutBtn = document.querySelector("#logout");
const guestItems = document.querySelectorAll(".guest");
const AKEY = "stnhs-accounts";
const SKEY = "stnhs-session";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TEXT = {
  login:  { title: "Welcome back",        intro: "Log in to your Campus Notices account.", submit: "Log in" },
  signup: { title: "Create your account", intro: "Register once to use Campus Notices.",   submit: "Create account" },
};
let mode = "login";
let busy = false;

const accounts = () => { try { return JSON.parse(localStorage.getItem(AKEY)) || []; } catch (e) { return []; } };
const saveAccounts = (list) => { try { localStorage.setItem(AKEY, JSON.stringify(list)); return true; } catch (e) { return false; } };
const setSession = (email) => { try { email ? localStorage.setItem(SKEY, email) : localStorage.removeItem(SKEY); } catch (e) {} };
function signedInAccount() {
  try { const email = localStorage.getItem(SKEY); return accounts().find((a) => a.email === email) || null; }
  catch (e) { return null; }
}

function hidePassword() {
  passInput.type = "password";
  eye.setAttribute("aria-pressed", "false");
  eye.setAttribute("aria-label", "Show password");
}

function updateStrength() {
  const v = passInput.value;
  let level = 0;
  if (v.length >= 6) {
    level = 1 + (v.length >= 10) + (/[a-z]/.test(v) && /[A-Z]/.test(v)) + (/\d/.test(v) || /[^A-Za-z0-9]/.test(v));
  }
  const lit = v ? Math.max(level, 1) : 0;
  bars.forEach((b, i) => b.classList.toggle("on", i < lit));
  strength.dataset.level = v ? String(level) : "";
  strengthText.textContent = v ? ["Too short, use at least 6 characters", "Weak", "Fair", "Good", "Strong"][level] : "Use at least 6 characters";
}

function setMode(next) {
  mode = next;
  const signup = mode === "signup";
  dialog.dataset.mode = mode;
  tabs.forEach((t) => {
    const on = t.dataset.mode === mode;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
  });
  dialog.querySelector("#auth-title").textContent = TEXT[mode].title;
  dialog.querySelector(".auth-intro").textContent = TEXT[mode].intro;
  dialog.querySelector("#auth-submit").textContent = TEXT[mode].submit;
  signupOnly.forEach((el) => { el.inert = !signup; });
  nameInput.required = signup;
  passInput.autocomplete = signup ? "new-password" : "current-password";
  hidePassword();
  msg.textContent = "";
  msg.classList.remove("error");
}

function updateHeader() {
  const acc = signedInAccount();
  userName.hidden = logoutBtn.hidden = !acc;
  userName.textContent = acc ? acc.name : "";
  guestItems.forEach((li) => { li.hidden = !!acc; });
}

function openAuth(next) {
  busy = false;
  success.hidden = true;
  form.reset(); updateStrength();
  setMode(next);
  if (!dialog.open) dialog.showModal();
}

function fail(text) {
  msg.textContent = text;
  msg.classList.add("error");
  panel.classList.remove("shake");
  void panel.offsetWidth;
  panel.classList.add("shake");
}

function welcome(name, isNew) {
  busy = true;
  success.querySelector(".auth-success-title").textContent = `${isNew ? "Welcome" : "Welcome back"}, ${name.split(" ")[0]}!`;
  success.hidden = false;
  success.classList.remove("play");
  void success.offsetWidth;
  success.classList.add("play");
  setTimeout(() => {
    form.reset(); updateStrength(); hidePassword();
    msg.textContent = ""; msg.classList.remove("error");
    updateHeader();
    dialog.close();
    success.hidden = true;
    busy = false;
  }, reduceMotion ? 700 : 1500);
}

tabs.forEach((t) => {
  t.addEventListener("click", () => setMode(t.dataset.mode));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const other = [...tabs].find((x) => x !== t);
    setMode(other.dataset.mode);
    other.focus();
  });
});
eye.addEventListener("click", () => {
  const show = passInput.type === "password";
  passInput.type = show ? "text" : "password";
  eye.setAttribute("aria-pressed", String(show));
  eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
});
passInput.addEventListener("input", updateStrength);

if (!reduceMotion) {
  dialog.addEventListener("pointermove", (e) => {
    const r = dialog.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    art.style.setProperty("--tilt", `${(x * 36).toFixed(1)}deg`);
  });
  dialog.addEventListener("pointerleave", () => art.style.setProperty("--tilt", "0deg"));
}

document.querySelector("#nav-login").addEventListener("click", (e) => { e.preventDefault(); openAuth("login"); });
document.querySelector("#nav-register").addEventListener("click", (e) => { e.preventDefault(); openAuth("signup"); });
dialog.querySelector("#auth-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => { if (e.target === dialog && !busy) dialog.close(); });

form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (busy || !form.reportValidity()) return;
  const data = new FormData(form);
  const email = String(data.get("email")).trim().toLowerCase();
  const password = String(data.get("password"));
  const accs = accounts();
  const found = accs.find((a) => a.email === email);
  let acc;

  if (mode === "signup") {
    const name = String(data.get("name")).trim();
    if (!name) return fail("Please enter your full name.");
    if (found) return fail("This email already has an account. Use the Log in tab.");
    acc = { name, email, password };
    accs.push(acc);
    if (!saveAccounts(accs)) return fail("The account could not be saved in this browser.");
  } else {
    if (!found || found.password !== password) return fail("Wrong email or password. Check them and try again.");
    acc = found;
  }

  setSession(email);
  welcome(acc.name, mode === "signup");
});

logoutBtn.addEventListener("click", () => {
  setSession(null);
  form.reset(); updateStrength(); hidePassword();
  updateHeader();
  window.scrollTo(0, 0);
});

updateHeader();

const gGrid = document.querySelector("#gallery-grid");
const gInput = document.querySelector("#g-files");
const gMsg = document.querySelector(".gallery-msg");
const gEmpty = document.querySelector("#gallery-empty");
const gClear = document.querySelector("#g-clear");
const lightbox = document.querySelector("#lightbox");
const GKEY = "stnhs-gallery";

const gLoad = () => { try { return JSON.parse(localStorage.getItem(GKEY)) || []; } catch (e) { return []; } };
const gSave = (items) => { try { localStorage.setItem(GKEY, JSON.stringify(items)); return true; } catch (e) { return false; } };
let photos = gLoad();

function gRender() {
  gGrid.innerHTML = "";
  photos.forEach((p, i) => {
    const fig = document.createElement("figure");
    const open = document.createElement("button");
    open.type = "button"; open.className = "photo-open"; open.setAttribute("aria-label", `View ${p.name}`);
    const img = document.createElement("img");
    img.src = p.src; img.alt = p.name; img.loading = "lazy";
    open.append(img);
    open.addEventListener("click", () => {
      lightbox.querySelector("img").src = p.src;
      lightbox.querySelector("img").alt = p.name;
      lightbox.querySelector(".lightbox-cap").textContent = p.name;
      lightbox.showModal();
    });
    const cap = document.createElement("figcaption");
    cap.textContent = p.name;
    const rm = document.createElement("button");
    rm.type = "button"; rm.className = "photo-remove"; rm.textContent = "\u00d7"; rm.setAttribute("aria-label", `Remove ${p.name}`);
    rm.addEventListener("click", () => { photos.splice(i, 1); gSave(photos); gRender(); });
    fig.append(open, cap, rm);
    gGrid.append(fig);
  });
  gEmpty.hidden = photos.length > 0;
  gClear.hidden = photos.length === 0;
}

function shrink(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 900 / Math.max(img.width, img.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        resolve(cv.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

gInput.addEventListener("change", async () => {
  gMsg.textContent = "";
  const files = [...gInput.files].filter((f) => f.type.startsWith("image/")).slice(0, 12);
  const before = photos.length;
  for (const f of files) {
    try { photos.push({ name: f.name.replace(/\.[^.]+$/, ""), src: await shrink(f) }); } catch (e) {}
  }
  if (!gSave(photos)) {
    photos = photos.slice(0, before);
    gMsg.textContent = "The browser storage is full. Remove some photos first.";
  }
  gInput.value = "";
  gRender();
});
gClear.addEventListener("click", () => {
  if (!confirm("Remove all photos from the gallery?")) return;
  photos = []; gSave(photos); gRender();
});
lightbox.querySelector("#lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
gRender();

const POSTS_URL = "https://jsonplaceholder.typicode.com/posts";
const postsStatus = document.querySelector("#posts-status");
const postsGrid = document.querySelector("#posts-grid");
const postsSearch = document.querySelector("#posts-search");
const postsReload = document.querySelector("#posts-reload");
let allPosts = [];

const featuredPosts = [
  {
    id: "alumni-homecoming",
    title: "1st Grand Alumni Homecoming",
    date: "2025-12-19",
    category: "Event",
    blocks: [
      { type: "p", bold: true, text: "You're Invited!" },
      {
        type: "ul",
        items: [
          "Date: December 28, 2025 (Sunday)",
          "Time: 8:00 A.M. onwards (or contact your designated batch coordinator)",
          "Venue: STNHS Covered Court",
          "Attire: Comfortable attire",
        ],
      },
      { type: "p", text: "Theme: Forged Through Time, Empowered to Shine: STNHS Two Decades of Excellence" },
      { type: "h3", text: "Guest of Honor & Speaker" },
      { type: "p", text: "Engr. Severino C. Carbonell\nMunicipal Mayor\nSanto Tomas, La Union" },
      { type: "p", text: "All alumni are welcome, no exceptions!\nLet's reunite and celebrate together!" },
      {
        type: "links",
        items: [
          { text: "#STNHSGrandAlumniHomecoming", href: "https://www.facebook.com/hashtag/stnhsgrandalumnihomecoming" },
          { text: "#TwoDecadesOfExcellence", href: "https://www.facebook.com/hashtag/twodecadesofexcellence" },
        ],
      },
    ],
  },
];

const withFeatured = (list) => [...featuredPosts, ...list];

function makeFeatured(p) {
  const article = document.createElement("article");
  article.className = "notice pinned events";

  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = `Pinned \u00b7 ${p.category}`;

  const h3 = document.createElement("h3");
  h3.textContent = p.title;

  article.append(tag, h3);
  p.blocks.forEach((b) => article.appendChild(makeBlock(b)));

  const small = document.createElement("small");
  const time = document.createElement("time");
  time.dateTime = p.date;
  time.textContent = formatDate(p.date);
  small.append("Posted ", time);
  article.append(small);

  return article;
}

function renderPosts(posts) {
  postsGrid.innerHTML = "";
  if (posts.length === 0) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No posts found.";
    postsGrid.appendChild(p);
    return;
  }
  posts.slice(0, featuredPosts.length + 4).forEach((p) => {
    if (p.blocks) {
      postsGrid.appendChild(makeFeatured(p));
      return;
    }
    const card = document.createElement("article");
    card.className = "notice general";
    const h3 = document.createElement("h3");
    h3.textContent = p.title;
    const body = document.createElement("p");
    body.textContent = p.body;
    const small = document.createElement("small");
    small.textContent = `Post #${p.id}`;
    card.append(h3, body, small);
    postsGrid.appendChild(card);
  });
}

async function loadPosts() {
  postsStatus.classList.remove("error");
  postsStatus.textContent = "Loading...";
  postsReload.disabled = true;
  try {
    const res = await fetch(POSTS_URL);
    if (!res.ok) throw new Error(`Server answered ${res.status}`);
    allPosts = await res.json();
    postsStatus.textContent = "";
    renderPosts(withFeatured(allPosts));
  } catch (err) {
    renderPosts(withFeatured([]));
    postsStatus.classList.add("error");
    postsStatus.textContent = "Sorry, the posts could not be loaded. Please try again.";
    console.error(err);
  } finally {
    postsReload.disabled = false;
  }
}

postsSearch.addEventListener("input", () => {
  const text = postsSearch.value.trim().toLowerCase();
  renderPosts(withFeatured(allPosts).filter((p) => p.title.toLowerCase().includes(text)));
});
postsReload.addEventListener("click", loadPosts);

const postForm = document.querySelector("#postForm");

postForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = postForm.elements.title.value.trim();
  const body = postForm.elements.body.value.trim();
  if (!title || !body) return;

  const submit = postForm.querySelector("button[type=submit]");
  submit.disabled = true;
  postsStatus.classList.remove("error");
  postsStatus.textContent = "Adding post...";

  try {
    const res = await fetch(POSTS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=UTF-8" },
      body: JSON.stringify({ title, body, userId: 1 }),
    });
    if (!res.ok) throw new Error(`Server answered ${res.status}`);
    const created = await res.json();
    allPosts.unshift(created);
    postsSearch.value = "";
    renderPosts(withFeatured(allPosts));
    postsStatus.textContent = "Post added.";
    postForm.reset();
  } catch (err) {
    postsStatus.classList.add("error");
    postsStatus.textContent = "Sorry, the post could not be added. Please try again.";
    console.error(err);
  } finally {
    submit.disabled = false;
  }
});

loadPosts();