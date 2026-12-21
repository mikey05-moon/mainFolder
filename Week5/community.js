import { makeBlock, formatDate } from "./main.js";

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