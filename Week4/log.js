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
  const isLink = e.target.matches("a[href='#']");
  if (isLink) e.preventDefault();

  if (id === "navLogin" || id === "toLogin") show("login");
  if (id === "navRegister" || id === "toRegister") show("register");
  if (e.target.classList.contains("back")) show("home");
  if (id === "logout") {
    localStorage.removeItem("session");
    updateNav();
    show("home");
  }
});


const regForm = document.querySelector("#regForm");
const regMsg = document.querySelector("#regMsg");

regForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = regForm.elements;
  try {
    if (f.password.value.length < 8)
      throw new Error("Password too short");
    if (f.password.value !== f.confirm.value)
      throw new Error("Passwords do not match");

    const email = f.email.value.trim().toLowerCase();
    if (!f.name.value.trim())
      throw new Error("Name is required");
    if (!email)
      throw new Error("Email is required");
    if (getUsers().some((u) => u.email === email))
      throw new Error("Email already used");

    const users = [...getUsers(), {
      name: f.name.value.trim(),
      email,
      password: f.password.value,
    }];
    localStorage.setItem("users", JSON.stringify(users));
    regMsg.textContent = "";
    regForm.reset();
    show("login");
  } catch (error) {
    regMsg.textContent = error.message;
  }
});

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

const root = document.documentElement;
const toggle = document.querySelector("#themeToggle");

const setTheme = (name) => {
  const dark = name === "dark";
  root.dataset.theme = name;
  toggle.textContent = dark ? "Light" : "Dark";
  localStorage.setItem("theme", name);
};
const systemDark = matchMedia(
  "(prefers-color-scheme: dark)"
).matches;
const saved = localStorage.getItem("theme");
setTheme(saved ?? (systemDark ? "dark" : "light"));

toggle.onclick = () => {
  const dark = root.dataset.theme === "dark";
  setTheme(dark ? "light" : "dark");
};