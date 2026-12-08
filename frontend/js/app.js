/* Shared helpers for every Skolia page. */
const API_BASE = "http://127.0.0.1:8000"; // change this if your API runs somewhere else
const STORAGE_KEY = "skolia_user";

/* ---------- talking to the API ---------- */
async function api(path, options = {}) {
  const init = { method: options.method || "GET", headers: {} };
  if (options.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  let response;
  try {
    response = await fetch(API_BASE + path, init);
  } catch (err) {
    throw new Error("Cannot reach the server. Check that the API is running.");
  }
  if (response.status === 204) return null;
  let data = null;
  try { data = await response.json(); } catch (err) { /* no body */ }
  if (!response.ok) {
    const detail = data && data.detail;
    throw new Error(typeof detail === "string" ? detail : "Something went wrong. Please try again.");
  }
  return data;
}

function query(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, value);
  });
  const text = search.toString();
  return text ? "?" + text : "";
}

/* ---------- the signed-in user (kept in the browser) ---------- */
function getUser() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (err) { return null; }
}
function setUser(user) { localStorage.setItem(STORAGE_KEY, JSON.stringify(user)); }
function signOut() { localStorage.removeItem(STORAGE_KEY); location.href = "index.html"; }

function currentPage() { return location.pathname.split("/").pop() + location.search; }

function requireLogin() {
  const user = getUser();
  if (!user) {
    location.href = "login.html?next=" + encodeURIComponent(currentPage());
    return null;
  }
  return user;
}

/* ---------- small utilities ---------- */
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function isWebAddress(url) { return /^https?:\/\//i.test(url); }
function plural(n, word) { return `${n} ${word}${n === 1 ? "" : "s"}`; }

let toastTimer;
function toast(message, type) {
  let box = document.getElementById("toast");
  if (!box) {
    box = document.createElement("div");
    box.id = "toast";
    box.setAttribute("role", "status");
    document.body.appendChild(box);
  }
  box.className = "toast" + (type === "error" ? " is-error" : "");
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 4000);
}

/* ---------- icons ---------- */
const ICONS = {
  book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  reading: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  video: '<path d="M8 5v14l11-7z"/>',
  file: '<path d="M7 3h7l5 5v13H7zM14 3v5h5"/>',
  link: '<path d="M10 14a4 4 0 005 0l3-3a4 4 0 00-5-5l-1 1M14 10a4 4 0 00-5 0l-3 3a4 4 0 005 5l1-1"/>'
};
function icon(name, size = 18) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
}
const TYPE_LABELS = { reading: "Reading", video: "Video", file: "File", link: "Link" };

/* ---------- page chrome ---------- */
function renderNav(active) {
  const user = getUser();
  const link = (href, label, key) => `<a href="${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`;
  const account = user
    ? `<span class="nav-user">${esc(user.full_name.split(" ")[0])}</span><button class="btn btn-outline" id="sign-out" type="button">Sign out</button>`
    : `<a class="btn btn-outline" href="login.html">Sign in</a><a class="btn" href="register.html">Join free</a>`;
  document.getElementById("nav").innerHTML = `
    <div class="container"><nav class="site-nav" aria-label="Main">
      <a class="logo" href="index.html"><span class="logo-mark">${icon("book")}</span>Skolia</a>
      <div class="nav-links">
        ${link("courses.html", "Browse", "browse")}${link("my-learning.html", "My learning", "learning")}${link("course-form.html", "Teach", "teach")}${account}
      </div></nav></div>`;
  const out = document.getElementById("sign-out");
  if (out) out.addEventListener("click", signOut);
}

function renderFooter() {
  document.getElementById("footer").innerHTML =
    `<div class="container"><div class="site-footer"><span>Skolia. Learn anything. Teach anyone.</span><span>For students, instructors and curious minds</span></div></div>`;
}

/* ---------- reusable pieces ---------- */
const COVERS = [["#0B6E6D", "#F2A33A"], ["#E4572E", "#14213D"], ["#6B4E9B", "#F2A33A"], ["#14213D", "#7FA384"], ["#7FA384", "#14213D"], ["#F2A33A", "#0B6E6D"]];
function coverHtml(id, large) {
  const [base, accent] = COVERS[id % COVERS.length];
  return `<div class="cover${large ? " cover-large" : ""}" style="background:${base}"><i class="dot dot-big"></i><i class="dot dot-small" style="background:${accent}"></i></div>`;
}
function progressBar(percent) {
  return `<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div>`;
}
function emptyState(title, text, buttonLabel, href) {
  const button = buttonLabel ? `<a class="btn btn-accent" href="${href}">${buttonLabel}</a>` : "";
  return `<div class="empty"><h3>${esc(title)}</h3><p class="muted">${esc(text)}</p>${button}</div>`;
}
function errorState(message) {
  return `<div class="empty" role="alert"><h3>We could not load this</h3><p class="muted">${esc(message)}</p></div>`;
}

/* options: progress (number) for enrolled courses, enrolled (bool), viewOnly (bool) */
function courseCard(course, options = {}) {
  const user = getUser();
  const owner = user && user.id === course.instructor_id;
  const open = `course.html?id=${course.id}`;
  let footer;
  if (options.progress !== undefined) {
    footer = `<div style="margin-top:16px">${progressBar(options.progress)}</div>
      <div class="card-foot muted"><span>${options.progress}% complete</span><a href="${open}" style="font-weight:600;color:var(--teal-dark)">Continue</a></div>`;
  } else {
    let action;
    if (options.viewOnly || owner || options.enrolled) action = `<a class="btn btn-outline" href="${open}">${options.enrolled ? "Open course" : "View course"}</a>`;
    else action = `<button class="btn" type="button" data-enrol="${course.id}">Enrol</button>`;
    footer = `<div class="card-foot"><span class="muted">${plural(course.material_count, "material")}</span>${action}</div>`;
  }
  const tools = owner && !options.viewOnly
    ? `<div class="row" style="margin-top:14px;gap:8px"><a class="icon-btn" href="course-form.html?id=${course.id}" aria-label="Edit ${esc(course.title)}">${icon("edit")}</a><button class="icon-btn" type="button" data-delete="${course.id}" aria-label="Delete ${esc(course.title)}">${icon("trash")}</button></div>`
    : "";
  return `<article class="card">${coverHtml(course.id)}<span class="tag">${esc(course.category)}</span>
    <h3 class="card-title"><a href="${open}">${esc(course.title)}</a></h3>
    <p class="muted">by ${esc(course.instructor_name)}</p>${footer}${tools}</article>`;
}

/* ---------- buttons that work on every page ---------- */
function refresh() {
  if (typeof window.refreshPage === "function") window.refreshPage(); else location.reload();
}

document.addEventListener("click", async (event) => {
  const enrolButton = event.target.closest("[data-enrol]");
  if (enrolButton) {
    const user = requireLogin();
    if (!user) return;
    enrolButton.disabled = true;
    try {
      await api("/enrollments", { method: "POST", body: { user_id: user.id, course_id: Number(enrolButton.dataset.enrol) } });
      toast("You are enrolled. Happy learning!");
      refresh();
    } catch (err) {
      toast(err.message, "error");
      enrolButton.disabled = false;
    }
    return;
  }

  const unenrolButton = event.target.closest("[data-unenrol]");
  if (unenrolButton) {
    const user = requireLogin();
    if (!user || !confirm("Unenrol from this course? Your progress is kept if you enrol again.")) return;
    try {
      await api("/enrollments" + query({ user_id: user.id, course_id: unenrolButton.dataset.unenrol }), { method: "DELETE" });
      toast("You have been unenrolled.");
      refresh();
    } catch (err) { toast(err.message, "error"); }
    return;
  }

  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    const user = requireLogin();
    if (!user || !confirm("Delete this course and all its materials? This cannot be undone.")) return;
    try {
      await api(`/courses/${deleteButton.dataset.delete}` + query({ user_id: user.id }), { method: "DELETE" });
      toast("Course deleted.");
      if (typeof window.afterDelete === "function") window.afterDelete(); else refresh();
    } catch (err) { toast(err.message, "error"); }
  }
});
