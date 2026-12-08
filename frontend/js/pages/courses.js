renderNav("browse");
renderFooter();

const params = new URLSearchParams(location.search);
const state = { search: params.get("search") || "", category: params.get("category") || "" };
const searchInput = document.getElementById("search");
const results = document.getElementById("results");
const count = document.getElementById("count");
const chips = document.getElementById("chips");
let categories = [];
let enrolledIds = new Set();

searchInput.value = state.search;

async function loadEnrolled() {
  const user = getUser();
  if (!user) return;
  try {
    const rows = await api(`/users/${user.id}/enrollments`);
    enrolledIds = new Set(rows.map((row) => row.course.id));
  } catch (err) { /* cards simply show Enrol */ }
}

function renderChips() {
  const all = [""].concat(categories);
  chips.innerHTML = all.map((name) =>
    `<button type="button" class="chip${state.category === name ? " is-active" : ""}" data-category="${esc(name)}">${name ? esc(name) : "All"}</button>`
  ).join("");
}

async function loadCourses() {
  try {
    const courses = await api("/courses" + query(state));
    count.textContent = courses.length ? plural(courses.length, "course") + " found" : "";
    results.innerHTML = courses.length
      ? courses.map((course) => courseCard(course, { enrolled: enrolledIds.has(course.id) })).join("")
      : emptyState("No courses match your search", "Try a different word or clear the category.", "Clear search", "courses.html");
  } catch (err) {
    count.textContent = "";
    results.innerHTML = errorState(err.message);
  }
}

function updateUrl() {
  history.replaceState(null, "", "courses.html" + query(state));
}

document.getElementById("search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.search = searchInput.value.trim();
  updateUrl();
  loadCourses();
});

chips.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-category]");
  if (!chip) return;
  state.category = chip.dataset.category;
  renderChips();
  updateUrl();
  loadCourses();
});

window.refreshPage = async function () {
  await loadEnrolled();
  await loadCourses();
};

(async function () {
  try { categories = await api("/courses/categories"); } catch (err) { categories = []; }
  renderChips();
  await loadEnrolled();
  await loadCourses();
})();
