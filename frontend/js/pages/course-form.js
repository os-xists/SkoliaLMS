renderNav("teach");
renderFooter();

const user = requireLogin();
const courseId = Number(new URLSearchParams(location.search).get("id")) || null;
const form = document.getElementById("course-form");
const errorBox = document.getElementById("form-error");
const panel = document.getElementById("materials-panel");
let currentCourse = null;

function createModePanel() {
  const step = (n, title, text, active) => `<div class="row" style="padding:12px 0;border-top:1px solid #EEE8DA">
    <span style="width:28px;height:28px;border-radius:50%;background:${active ? "var(--ink)" : "var(--line)"};color:${active ? "#fff" : "var(--ink)"};display:grid;place-items:center;font-weight:700;font-size:13px;flex:none">${n}</span>
    <div><div style="font-weight:600">${title}</div><div class="muted">${text}</div></div></div>`;
  panel.innerHTML = `<div class="card card-dashed"><span class="material-icon" style="margin:0 auto">${icon("book", 26)}</span>
    <h3 style="font-size:18px;margin:14px 0 6px">No materials yet</h3>
    <p class="muted">Save your course first, then add readings, files and links for learners.</p></div>
    <div class="card" style="margin-top:24px;padding:8px 22px"><h3 style="padding:14px 0 8px;font-size:17px">How it works</h3>
    ${step(1, "Describe your course", "Title, description and category", true)}${step(2, "Save it", "Your course appears in Browse", false)}${step(3, "Add materials", "Readings, files, videos and links", false)}</div>`;
}

function editModePanel(course) {
  const list = course.materials.length
    ? course.materials.map((m) => `<div class="material"><span class="material-icon">${icon(m.material_type)}</span>
        <div class="material-body"><div class="material-title">${esc(m.title)}</div><div class="muted">${TYPE_LABELS[m.material_type]}</div></div>
        <button class="icon-btn" type="button" data-material-delete="${m.id}" aria-label="Delete ${esc(m.title)}">${icon("trash")}</button></div>`).join("")
    : `<p class="muted" style="padding:8px 0 16px">No materials yet. Add your first one below.</p>`;
  panel.innerHTML = `<div class="card"><h2 style="font-size:22px;margin-bottom:8px">Learning materials</h2>${list}
    <form class="field" id="material-form" novalidate><h3 style="font-size:17px;margin-top:24px">Add a material</h3>
    <label for="m-title">Title</label><input class="input" id="m-title" placeholder="e.g. Week 2 reading" required>
    <label for="m-type">Type</label><select class="input" id="m-type"><option value="reading">Reading (text)</option><option value="video">Video (link)</option><option value="file">File (link)</option><option value="link">Web link</option></select>
    <label for="m-content" id="m-content-label">Text</label><textarea class="input" id="m-content" rows="4" required></textarea>
    <p class="hint" id="m-hint"></p><p class="error-text" id="m-error" role="alert"></p>
    <button class="btn btn-accent" style="margin-top:20px" type="submit">${icon("plus")}Add material</button></form></div>`;
  const type = document.getElementById("m-type");
  const sync = () => {
    const reading = type.value === "reading";
    document.getElementById("m-content-label").textContent = reading ? "Text" : "Web address";
    document.getElementById("m-hint").textContent = reading ? "Write or paste the text learners will read." : "Paste a link that starts with https://";
    document.getElementById("m-content").placeholder = reading ? "" : "https://";
  };
  type.addEventListener("change", sync);
  sync();
  document.getElementById("material-form").addEventListener("submit", addMaterial);
}

async function addMaterial(event) {
  event.preventDefault();
  const box = document.getElementById("m-error");
  box.textContent = "";
  const body = {
    title: document.getElementById("m-title").value,
    material_type: document.getElementById("m-type").value,
    content: document.getElementById("m-content").value,
  };
  try {
    await api(`/courses/${courseId}/materials` + query({ user_id: user.id }), { method: "POST", body });
    toast("Material added.");
    await loadCourse();
  } catch (err) { box.textContent = err.message; }
}

panel.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-material-delete]");
  if (!button || !confirm("Delete this material?")) return;
  try {
    await api(`/materials/${button.dataset.materialDelete}` + query({ user_id: user.id }), { method: "DELETE" });
    toast("Material deleted.");
    await loadCourse();
  } catch (err) { toast(err.message, "error"); }
});

async function loadCourse() {
  const course = await api("/courses/" + courseId);
  if (course.instructor_id !== user.id) throw new Error("Only the instructor who created this course can edit it.");
  currentCourse = course;
  form.elements.title.value = course.title;
  form.elements.description.value = course.description;
  form.elements.category.value = course.category;
  editModePanel(course);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.textContent = "";
  const button = document.getElementById("save-btn");
  const body = { title: form.elements.title.value, description: form.elements.description.value, category: form.elements.category.value };
  button.disabled = true;
  try {
    if (courseId) {
      await api(`/courses/${courseId}` + query({ user_id: user.id }), { method: "PUT", body });
      toast("Changes saved.");
    } else {
      const created = await api("/courses", { method: "POST", body: { ...body, instructor_id: user.id } });
      location.href = `course-form.html?id=${created.id}&created=1`;
      return;
    }
  } catch (err) { errorBox.textContent = err.message; }
  button.disabled = false;
});

(async function () {
  if (!user) return;
  try {
    const categories = await api("/courses/categories");
    document.getElementById("category-list").innerHTML = categories.map((c) => `<option value="${esc(c)}">`).join("");
  } catch (err) { /* suggestions are optional */ }

  if (!courseId) { createModePanel(); return; }

  document.title = "Skolia – Edit course";
  document.getElementById("form-title").textContent = "Edit course";
  document.getElementById("form-intro").textContent = "Update details and manage what learners see.";
  document.getElementById("save-btn").textContent = "Save changes";
  try {
    await loadCourse();
    if (new URLSearchParams(location.search).get("created")) toast("Course created. Now add your first material.");
  } catch (err) {
    form.hidden = true;
    panel.innerHTML = errorState(err.message);
  }
})();
