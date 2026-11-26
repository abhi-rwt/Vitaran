/* =========================================================
   VITARAN — shared auth helpers (modal, toast, password UI)
   ========================================================= */
(function () {
  "use strict";

  window.showModal = function (message, success) {
    var old = document.querySelector(".error-modal");
    if (old) old.remove();

    var modal = document.createElement("div");
    modal.className = "error-modal";
    modal.innerHTML =
      '<div class="error-content" role="alertdialog" aria-live="assertive">' +
        '<div style="font-size:1.6rem;margin-bottom:10px">' + (success ? "✅" : "⚠️") + "</div>" +
        "<p></p>" +
        '<button type="button">OK</button>' +
      "</div>";
    modal.querySelector("p").textContent = message;
    var close = function () { modal.remove(); };
    modal.querySelector("button").onclick = close;
    modal.onclick = function (e) { if (e.target === modal) close(); };
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") { close(); document.removeEventListener("keydown", esc); }
    });
    document.body.appendChild(modal);
    modal.querySelector("button").focus();
  };

  window.showToast = function (msg, type) {
    var t = document.querySelector(".toast");
    if (t) t.remove();
    var el = document.createElement("div");
    el.className = "toast " + (type || "success");
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("show"); });
    setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () { el.remove(); }, 300);
    }, 2600);
  };

  window.setLoading = function (btn, loadingText) {
    if (!btn) return function () {};
    var original = btn.innerHTML;
    btn.disabled = true;
    btn.dataset.original = original;
    btn.innerHTML = '<span class="spinner"></span>' + (loadingText || "Please wait…");
    return function () {
      btn.disabled = false;
      btn.innerHTML = btn.dataset.original || original;
    };
  };

  document.addEventListener("DOMContentLoaded", function () {
    // password reveal
    document.querySelectorAll("[data-pw-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var input = document.getElementById(btn.getAttribute("data-pw-toggle"));
        if (!input) return;
        var show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.textContent = show ? "🙈" : "👁";
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      });
    });

    // password strength
    var meter = document.getElementById("pwMeter");
    var pw = document.getElementById("password");
    if (meter && pw) {
      pw.addEventListener("input", function () {
        var v = pw.value, score = 0;
        if (v.length >= 6) score++;
        if (v.length >= 10) score++;
        if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
        if (/\d/.test(v) || /[^A-Za-z0-9]/.test(v)) score++;
        meter.className = "pw-meter s" + Math.min(score, 4);
      });
    }

    // enter-to-submit nicety for inputs outside a form
    document.querySelectorAll("input[data-enter-submit]").forEach(function (input) {
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          var form = input.closest("form");
          if (form) form.requestSubmit();
        }
      });
    });
  });
})();
