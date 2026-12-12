(function () {
  var KEY = "nz-consent";
  var VERSION = 1;
  var MAX_AGE = 1000 * 60 * 60 * 24 * 365;

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.v !== VERSION || typeof parsed.ts !== "number") return null;
      if (Date.now() - parsed.ts > MAX_AGE) return null;
      if (parsed.choice !== "all" && parsed.choice !== "essential" && parsed.choice !== "custom") return null;
      return parsed;
    } catch (error) {
      return null;
    }
  }

  function write(choice, optional) {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, choice: choice, optional: optional, ts: Date.now() }));
  }

  function button(label, onClick) {
    var el = document.createElement("button");
    el.type = "button";
    el.textContent = label;
    el.addEventListener("click", onClick);
    return el;
  }

  var modal;

  function closeModal() {
    if (modal) {
      modal.remove();
      modal = null;
    }
    var banner = document.querySelector(".banner");
    var focus = banner ? banner.querySelector("button") : document.querySelector("[data-cookie-settings]");
    if (focus) focus.focus();
  }

  function openModal() {
    if (modal) return;
    var saved = read();
    var optionalOn = Boolean(saved && saved.optional);
    modal = document.createElement("div");
    modal.className = "scrim";
    var dialog = document.createElement("div");
    dialog.className = "modal";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "cookie-title");
    dialog.tabIndex = -1;
    dialog.innerHTML =
      '<h2 id="cookie-title">Cookie settings</h2>' +
      '<div class="card"><strong>Essential. Always on.</strong><p>Remembers this choice in local storage for up to 12 months. It stays on your device.</p></div>' +
      '<label class="card"><input type="checkbox" id="nz-optional"> <span><strong>Optional. None are in use.</strong> No analytics, advertising, or embeds load today. This switch is saved so a future embed cannot load unless you allow it.</span></label>';
    var box = dialog.querySelector("#nz-optional");
    box.checked = optionalOn;
    var actions = document.createElement("div");
    actions.className = "actions";
    actions.appendChild(button("Essential only", function () {
      write("essential", false);
      closeModal();
      removeBanner();
    }));
    actions.appendChild(button("Save preferences", function () {
      var allow = box.checked;
      write(allow ? "all" : "essential", allow);
      closeModal();
      removeBanner();
    }));
    actions.appendChild(button("Close", closeModal));
    dialog.appendChild(actions);
    modal.appendChild(dialog);
    document.body.appendChild(modal);
    dialog.focus();
    modal.addEventListener("click", function (event) {
      if (event.target === modal) closeModal();
    });
    dialog.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      }
    });
  }

  function removeBanner() {
    var existing = document.querySelector("[data-consent-banner]");
    if (existing) existing.remove();
    document.body.classList.remove("has-consent-banner");
  }

  function showBanner() {
    if (document.querySelector("[data-consent-banner]")) return;
    var banner = document.createElement("div");
    banner.className = "banner";
    banner.setAttribute("data-consent-banner", "");
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Cookie consent");
    var copy = document.createElement("p");
    copy.textContent = "This site stores one essential choice on your device. It does not use analytics or advertising cookies. Optional embeds stay off unless you allow them.";
    var actions = document.createElement("div");
    actions.className = "actions";
    actions.appendChild(button("Essential only", function () {
      write("essential", false);
      removeBanner();
    }));
    actions.appendChild(button("Cookie settings", openModal));
    actions.appendChild(button("Accept all", function () {
      write("all", true);
      removeBanner();
    }));
    banner.appendChild(copy);
    banner.appendChild(actions);
    document.body.classList.add("has-consent-banner");
    document.body.appendChild(banner);
  }

  function boot() {
    document.querySelectorAll("[data-cookie-settings]").forEach(function (node) {
      node.addEventListener("click", function (event) {
        event.preventDefault();
        openModal();
      });
    });
    if (!read()) showBanner();
  }

  window.NoblezuConsent = { open: openModal };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
