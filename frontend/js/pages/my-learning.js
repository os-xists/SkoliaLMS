renderNav("learning");
renderFooter();

const user = requireLogin();

async function load() {
  const enrolled = document.getElementById("enrolled");
  const taught = document.getElementById("taught");
  try {
    const rows = await api(`/users/${user.id}/enrollments`);
    enrolled.innerHTML = rows.length
      ? rows.map((row) => courseCard(row.course, { progress: row.percent })).join("")
      : emptyState("You have not enrolled in a course yet", "Browse the catalogue and pick something that interests you.", "Browse courses", "courses.html");
  } catch (err) { enrolled.innerHTML = errorState(err.message); }

  try {
    const courses = await api(`/users/${user.id}/courses`);
    taught.innerHTML = courses.length
      ? courses.map((course) => courseCard(course)).join("")
      : emptyState("You have not created a course yet", "Share what you know with other learners.", "Create a course", "course-form.html");
  } catch (err) { taught.innerHTML = errorState(err.message); }
}

if (user) {
  document.getElementById("greeting").textContent = `Good to see you, ${user.full_name.split(" ")[0]}.`;
  window.refreshPage = load;
  load();
}
