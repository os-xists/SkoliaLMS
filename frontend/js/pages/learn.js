renderNav("learning");
renderFooter();

const user = requireLogin();
const params = new URLSearchParams(location.search);
const courseId = Number(params.get("course"));
const root = document.getElementById("learn");
let course, progress, owner;

function viewer(material) {
  if (material.material_type === "reading") {
    return `<div class="reading">${material.content.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}</div>`;
  }
  if (!isWebAddress(material.content)) return `<p class="muted">This material does not have a valid web address.</p>`;
  const verb = { video: "Watch the video", file: "Open the file", link: "Open the link" }[material.material_type];
  return `<p>${esc(material.title)} opens in a new tab.</p>
    <a class="btn btn-accent" style="margin-top:18px" href="${esc(material.content)}" target="_blank" rel="noopener noreferrer">${verb}</a>
    <p class="hint" style="overflow-wrap:anywhere">${esc(material.content)}</p>`;
}

function render() {
  const materials = course.materials;
  if (!materials.length) {
    root.innerHTML = `<p class="muted">${esc(course.title)}</p><div style="margin-top:20px">${emptyState("No materials yet", "The instructor has not added any materials to this course.", "Back to course", "course.html?id=" + course.id)}</div>`;
    return;
  }
  const wanted = Number(params.get("material"));
  const index = Math.max(0, materials.findIndex((m) => m.id === wanted));
  const current = materials[index];
  const done = progress.completed_material_ids.includes(current.id);
  const prev = materials[index - 1];
  const next = materials[index + 1];
  const nav = (m, label) => m ? `<a class="btn btn-outline" href="learn.html?course=${course.id}&material=${m.id}">${label}</a>` : `<span></span>`;
  const completeButton = progress.enrolled
    ? `<button class="btn btn-accent" type="button" id="toggle-done">${done ? "Mark as not complete" : `${icon("check")}Mark as complete`}</button>`
    : `<span class="muted">Previewing as instructor</span>`;
  const items = materials.map((m, i) => {
    const isDone = progress.completed_material_ids.includes(m.id);
    return `<a class="material${i === index ? " is-current" : ""}" href="learn.html?course=${course.id}&material=${m.id}"><span class="check${isDone ? " is-done" : ""}">${isDone ? icon("check", 14) : ""}</span><span class="material-title">${esc(m.title)}</span></a>`;
  }).join("");

  document.title = "Skolia – " + current.title;
  root.innerHTML = `<p class="muted"><a href="course.html?id=${course.id}" style="text-decoration:underline">${esc(course.title)}</a></p>
    <h1 style="font-size:clamp(26px,4vw,36px);margin:6px 0 14px">${esc(current.title)}</h1>
    <div style="max-width:420px">${progressBar(progress.percent)}</div>
    <p class="muted" style="margin-top:6px">${progress.completed_count} of ${plural(progress.total_count, "material")} done</p>
    <div class="split" style="margin-top:28px"><div class="wide">
      <div class="card" style="min-height:300px"><span class="tag">${TYPE_LABELS[current.material_type]}</span><div style="margin-top:16px">${viewer(current)}</div></div>
      <div class="row row-wrap between" style="margin-top:20px">${nav(prev, "Previous")}${completeButton}${nav(next, "Next")}</div>
    </div><div><div class="card materials"><h3 style="padding:14px 0 8px">Course materials</h3>${items}</div></div></div>`;

  const toggle = document.getElementById("toggle-done");
  if (toggle) toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      progress = done
        ? await api("/progress" + query({ user_id: user.id, material_id: current.id }), { method: "DELETE" })
        : await api("/progress", { method: "POST", body: { user_id: user.id, material_id: current.id } });
      toast(done ? "Marked as not complete." : "Marked as complete.");
      render();
    } catch (err) { toast(err.message, "error"); toggle.disabled = false; }
  });
}

(async function () {
  if (!user) return;
  if (!courseId) { root.innerHTML = errorState("No course was selected."); return; }
  try {
    course = await api("/courses/" + courseId);
    progress = await api(`/courses/${courseId}/progress` + query({ user_id: user.id }));
    owner = course.instructor_id === user.id;
    if (!progress.enrolled && !owner) {
      root.innerHTML = `<div style="margin-top:20px">${emptyState("Enrol to open this course", "You need to enrol before you can open its materials.", "Go to course", "course.html?id=" + courseId)}</div>`;
      return;
    }
    render();
  } catch (err) { root.innerHTML = errorState(err.message); }
})();
