renderNav("home");
renderFooter();

(async function () {
  const featured = document.getElementById("featured");
  try {
    const courses = await api("/courses" + query({ limit: 3 }));
    featured.innerHTML = courses.length
      ? courses.map((course) => courseCard(course, { viewOnly: true })).join("")
      : emptyState("No courses yet", "Be the first to share what you know.", "Create a course", "course-form.html");
  } catch (err) {
    featured.innerHTML = errorState(err.message);
  }

  try {
    const categories = await api("/courses/categories");
    document.getElementById("home-chips").innerHTML = categories.slice(0, 6)
      .map((name) => `<a class="chip" href="courses.html${query({ category: name })}">${esc(name)}</a>`).join("");
  } catch (err) { /* the chips are optional */ }
})();
