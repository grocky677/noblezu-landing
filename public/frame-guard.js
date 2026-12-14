/* Breaks /login and /dashboard/ out of a frame. The marketing pages are left alone. */
(function () {
  var path = location.pathname || "";
  var guarded = path === "/login" || path === "/login/" || path.indexOf("/dashboard") === 0;
  if (!guarded || window.top === window.self) return;
  try {
    window.top.location.replace(window.location.href);
  } catch (error) {
    document.documentElement.innerHTML = "";
  }
})();
