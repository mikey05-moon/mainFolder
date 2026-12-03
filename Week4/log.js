const screens = document.querySelectorAll(".screen");

const show = (id) => {
  screens.forEach((s) => {
    s.classList.toggle("hidden", s.id !== id);
  });
};

const getUsers = () => {
  const raw = localStorage.getItem("users");
  if (!raw) return [];
  try {
    const users = JSON.parse(raw);
    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
};

const hello = document.querySelector("#welcomeText");

// Show Log in / Register when logged out, Welcome / Log out when logged in
const updateNav = () => {
  const email = localStorage.getItem("session");
  const user = getUsers().find((u) => u.email === email);
  document.querySelectorAll(".guest").forEach((el) => {
    el.classList.toggle("hidden", Boolean(user));
  });
  document.querySelectorAll(".user").forEach((el) => {
    el.classList.toggle("hidden", !user);
  });
  hello.textContent = user ? `Welcome, ${user.name}!` : "";
};
updateNav();

// Splash first, then the Campus Notices page
setTimeout(() => show("home"), 2000);

document.addEventListener("click", (e) => {
  const id = e.target.id;
  if (e.target.matches("a[href='#']")) e.preventDefault();

  if (id === "navLogin" || id === "toLogin") show("login");
  if (id === "navRegister" || id === "toRegister") show("register");
  if (e.target.classList.contains("back")) show("home");
  if (id === "logout") {
    localStorage.removeItem("session");
    updateNav();
    show("home");
  }
});

// ---------- Register ----------
const regForm = document.querySelector("#regForm");
const regMsg = document.querySelector("#regMsg");

regForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = regForm.elements;
  try {
    const name = f.name.value.trim();
    const email = f.email.value.trim().toLowerCase();

    if (!name) throw new Error("Name is required");
    if (!email) throw new Error("Email is required");
    if (f.password.value.length < 8)
      throw new Error("Password too short");
    if (f.password.value !== f.confirm.value)
      throw new Error("Passwords do not match");
    if (getUsers().some((u) => u.email === email))
      throw new Error("Email already used");

    const users = [...getUsers(), { name, email, password: f.password.value }];
    localStorage.setItem("users", JSON.stringify(users));
    regMsg.textContent = "";
    regForm.reset();
    show("login");
  } catch (error) {
    regMsg.textContent = error.message;
  }
});

// ---------- Log in ----------
const logForm = document.querySelector("#logForm");
const logMsg = document.querySelector("#logMsg");

logForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = logForm.elements;
  const mail = f.email.value.trim().toLowerCase();
  const user = getUsers().find((u) => u.email === mail);
  if (user?.password === f.password.value) {
    localStorage.setItem("session", mail);
    logMsg.textContent = "";
    logForm.reset();
    updateNav();
    show("home");
  } else {
    logMsg.textContent = "Wrong email or password";
  }
});

// ---------- Post a notice ----------
const noticeForm = document.querySelector("#noticeForm");
const noticeGrid = document.querySelector("#noticeGrid");

noticeForm.addEventListener("submit", (e) => {
  e.preventDefault(); // without this the page reloads and the splash replays
  const f = noticeForm.elements;

  const date = f.date.value ? new Date(`${f.date.value}T00:00`) : new Date();
  const dateText = date.toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });

  // Build with textContent (not innerHTML) so typed text can't inject HTML
  const article = document.createElement("article");
  article.className = "notice";

  const h2 = document.createElement("h2");
  h2.textContent = f.title.value.trim();

  const meta = document.createElement("p");
  meta.className = "meta";
  const time = document.createElement("time");
  time.dateTime = date.toISOString().slice(0, 10);
  time.textContent = dateText;
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = f.category.selectedOptions[0].text;
  meta.append(time, " · ", tag);

  const body = document.createElement("p");
  body.textContent = f.message.value.trim();

  article.append(h2, meta, body);
  noticeGrid.prepend(article);

  noticeForm.reset();
  document.querySelector("#notices").scrollIntoView({ behavior: "smooth" });
});

// ---------- Theme ----------
const root = document.documentElement;
const toggle = document.querySelector("#themeToggle");

const setTheme = (name) => {
  root.dataset.theme = name;
  toggle.textContent = name === "dark" ? "Light" : "Dark";
  localStorage.setItem("theme", name);
};
const systemDark = matchMedia("(prefers-color-scheme: dark)").matches;
setTheme(localStorage.getItem("theme") ?? (systemDark ? "dark" : "light"));

toggle.onclick = () => {
  setTheme(root.dataset.theme === "dark" ? "light" : "dark");
};

