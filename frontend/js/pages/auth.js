/* Handles both the sign-in and the create-account pages. */
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const form = loginForm || registerForm;
const errorBox = document.getElementById("form-error");

function nextPage() {
  const next = new URLSearchParams(location.search).get("next");
  // Only follow links to our own pages.
  return next && /^[a-z0-9-]+\.html(\?[\w=&%-]*)?$/i.test(next) ? next : "my-learning.html";
}

if (getUser()) location.replace(nextPage());

function field(name) { return form.elements[name].value.trim(); }

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.textContent = "";
  const button = form.querySelector("button[type=submit]");

  let path, body;
  if (registerForm) {
    if (form.elements.password.value !== form.elements.confirm_password.value) {
      errorBox.textContent = "The two passwords do not match.";
      return;
    }
    path = "/users/register";
    body = { full_name: field("full_name"), email: field("email"), password: form.elements.password.value };
  } else {
    path = "/users/login";
    body = { email: field("email"), password: form.elements.password.value };
  }

  button.disabled = true;
  try {
    let user = await api(path, { method: "POST", body });
    setUser(user);
    location.href = nextPage();
  } catch (err) {
    errorBox.textContent = err.message;
    button.disabled = false;
  }
});
