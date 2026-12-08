renderNav("browse");
renderFooter();

const courseId = Number(new URLSearchParams(location.search).get("id"));
const root = document.getElementById("course");

function materialRow(material, course, progress, canOpen) {
  const done = progress && progress.completed_material_ids.includes(material.id);
  const state = canOpen
    ? `<span class="check${done ? " is-done" : ""}" aria-label="${done ? "Completed" : "Not completed"}">${done ? icon("check", 14) : ""}</span>`
    : `<span class="muted">Enrol to open</span>`;
  const inner = `<span class="material-icon">${icon(material.material_type)}</span>
    <div class="material-body"><div class="material-title">${esc(material.title)}</div><div class="muted">${TYPE_LABELS[material.material_type] || ""}</div></div>${state}`;
  return canOpen
    ? `<a class="material" href="learn.html?course=${course.id}&material=${material.id}">${inner}</a>`
    : `<div class="material is-locked">${inner}</div>`;
}

function sidebar(course, progress, user) {
  const owner = user && user.id === course.instructor_id;
  if (owner) {
    return `<div class="card sticky"><p class="muted">You teach this course</p>
      <p style="margin:8px 0 16px">${plural(course.enrollment_count, "learner")} enrolled</p>
      <a class="btn btn-block" href="course-form.html?id=${course.id}">Edit course and materials</a>
      <button class="btn btn-outline btn-block" style="margin-top:10px" type="button" data-delete="${course.id}">Delete course</button></div>`;
  }
  if (progress && progress.enrolled) {
    const next = course.materials.find((m) => !progress.completed_material_ids.includes(m.id)) || course.materials[0];
    const cont = next ? `<a class="btn btn-block" style="margin-top:20px" href="learn.html?course=${course.id}&material=${next.id}">Continue learning</a>` : "";
    return `<div class="card sticky"><p class="muted">Your progress</p><div style="margin:10px 0 6px">${progressBar(progress.percent)}</div>
      <p class="muted">${progress.completed_count} of ${plural(progress.total_count, "material")} done</p>${cont}
      <button class="btn btn-outline btn-block" style="margin-top:10px" type="button" data-unenrol="${course.id}">Unenrol</button></div>`;
  }
  return `<div class="card sticky"><p class="muted">${plural(course.enrollment_count, "learner")} enrolled</p>
    <button class="btn btn-accent btn-block" style="margin-top:16px" type="button" data-enrol="${course.id}">Enrol in this course</button>
    <p class="hint">Free to join. Pick it up whenever you like.</p></div>`;
}

function render(course, progress, user) {
  document.title = "Skolia – " + course.title;
  const owner = user && user.id === course.instructor_id;
  const canOpen = owner || (progress && progress.enrolled);
  const materials = course.materials.length
    ? course.materials.map((m) => materialRow(m, course, progress, canOpen)).join("")
    : `<p class="muted" style="padding:16px 0">No materials have been added yet.</p>`;
  root.innerHTML = `${coverHtml(course.id, true)}
    <div class="split"><div class="wide">
      <span class="tag">${esc(course.category)}</span>
      <h1 style="font-size:clamp(30px,5vw,44px);margin:14px 0">${esc(course.title)}</h1>
      <p class="muted">Taught by ${esc(course.instructor_name)}</p>
      <h2 style="font-size:24px;margin:32px 0 10px">About this course</h2>
      <p style="white-space:pre-line">${esc(course.description)}</p>
      <h2 style="font-size:24px;margin:32px 0 10px">Course materials</h2>
      <div class="card materials">${materials}</div>
    </div><div>${sidebar(course, progress, user)}</div></div>`;
}

async function load() {
  if (!courseId) { root.innerHTML = errorState("No course was selected."); return; }
  const user = getUser();
  try {
    const course = await api("/courses/" + courseId);
    const progress = user ? await api(`/courses/${courseId}/progress` + query({ user_id: user.id })) : null;
    render(course, progress, user);
  } catch (err) {
    root.innerHTML = errorState(err.message);
  }
}

window.refreshPage = load;
window.afterDelete = function () { location.href = "courses.html"; };
load();
