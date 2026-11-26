/* =========================================================
   VITARAN — Language switcher (Google Translate powered)
   Works on every page: <div data-lang-switcher></div>
   ========================================================= */
(function () {
  "use strict";

  var STORE_KEY = "vitaran_lang";

  // code, English name, native name
  var LANGS = [
    ["en", "English", "English"],
    ["hi", "Hindi", "हिन्दी"],
    ["bn", "Bengali", "বাংলা"],
    ["mr", "Marathi", "मराठी"],
    ["te", "Telugu", "తెలుగు"],
    ["ta", "Tamil", "தமிழ்"],
    ["gu", "Gujarati", "ગુજરાતી"],
    ["kn", "Kannada", "ಕನ್ನಡ"],
    ["ml", "Malayalam", "മലയാളം"],
    ["pa", "Punjabi", "ਪੰਜਾਬੀ"],
    ["or", "Odia", "ଓଡ଼ିଆ"],
    ["as", "Assamese", "অসমীয়া"],
    ["ur", "Urdu", "اردو"],
    ["ne", "Nepali", "नेपाली"],
    ["sa", "Sanskrit", "संस्कृतम्"],
    ["kok", "Konkani", "कोंकणी"],
    ["mai", "Maithili", "मैथिली"],
    ["sd", "Sindhi", "سنڌي"],
    ["ar", "Arabic", "العربية"],
    ["es", "Spanish", "Español"],
    ["fr", "French", "Français"],
    ["de", "German", "Deutsch"],
    ["pt", "Portuguese", "Português"],
    ["ru", "Russian", "Русский"],
    ["zh-CN", "Chinese (Simplified)", "中文"],
    ["ja", "Japanese", "日本語"],
    ["ko", "Korean", "한국어"],
    ["id", "Indonesian", "Bahasa Indonesia"],
    ["ms", "Malay", "Bahasa Melayu"],
    ["th", "Thai", "ไทย"],
    ["vi", "Vietnamese", "Tiếng Việt"],
    ["tr", "Turkish", "Türkçe"],
    ["fa", "Persian", "فارسی"],
    ["sw", "Swahili", "Kiswahili"],
    ["nl", "Dutch", "Nederlands"],
    ["it", "Italian", "Italiano"],
    ["pl", "Polish", "Polski"],
    ["uk", "Ukrainian", "Українська"]
  ];

  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }

  function currentLang() {
    var stored = localStorage.getItem(STORE_KEY);
    if (stored) return stored;
    var c = getCookie("googtrans"); // /en/hi
    if (c && c.indexOf("/") === 0) {
      var parts = c.split("/");
      if (parts[2]) return parts[2];
    }
    return "en";
  }

  function langInfo(code) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i][0] === code) return LANGS[i];
    return ["en", "English", "English"];
  }

  function applyCookies(code) {
    var value = code === "en" ? "/en/en" : "/en/" + code;
    var host = location.hostname;
    document.cookie = "googtrans=" + value + ";path=/";
    if (host) document.cookie = "googtrans=" + value + ";path=/;domain=" + host;
    // clear stale value on the exact host without a dot
    document.cookie = "googtrans=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "googtrans=" + value + ";path=/";
    if (host) document.cookie = "googtrans=" + value + ";path=/;domain=." + host;
  }

  function setLang(code, reload) {
    localStorage.setItem(STORE_KEY, code);
    document.documentElement.lang = code;
    if (code === "en") {
      // remove translation cookie on every path we may have set
      ["", ";domain=" + location.hostname, ";domain=." + location.hostname].forEach(function (d) {
        document.cookie = "googtrans=;path=/" + d + ";expires=Thu, 01 Jan 1970 00:00:00 GMT";
      });
    } else {
      applyCookies(code);
    }
    if (reload !== false) location.reload();
  }

  /* ---------- Google Translate bootstrap ---------- */
  function bootGoogle() {
    if (document.getElementById("google_translate_element")) return;
    var holder = document.createElement("div");
    holder.id = "google_translate_element";
    document.body.appendChild(holder);

    window.googleTranslateElementInit = function () {
      try {
        new google.translate.TranslateElement(
          { pageLanguage: "en", autoDisplay: false },
          "google_translate_element"
        );
      } catch (e) { /* ignore */ }
    };

    var s = document.createElement("script");
    s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    s.async = true;
    s.onerror = function () { window.__vitaranTranslateFailed = true; };
    document.body.appendChild(s);

    // Nudge the widget once the cookie is set (Google reads it on load).
    setTimeout(function () {
      if (currentLang() !== "en" && !window.google && !window.__vitaranTranslateFailed) {
        window.__vitaranTranslateFailed = true;
      }
    }, 6000);
  }

  /* ---------- UI ---------- */
  function buildUI(slot) {
    var code = currentLang();
    var info = langInfo(code);

    var wrap = document.createElement("div");
    wrap.className = "lang-wrap";
    wrap.innerHTML =
      '<button type="button" class="lang-btn" aria-haspopup="listbox" aria-expanded="false" title="Change language">' +
        '<svg class="globe" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 4 5.7 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.7-4-9s1.4-6.4 4-9z"/></svg>' +
        '<span class="lang-label">' + info[1] + "</span>" +
      "</button>" +
      '<div class="lang-panel" role="dialog" aria-label="Choose language">' +
        "<h4>Choose your language</h4>" +
        '<input type="search" class="lang-search" placeholder="Search language…" aria-label="Search language">' +
        '<div class="lang-list" role="listbox"></div>' +
        '<div class="lang-foot">Powered by Google Translate · 100+ languages supported. Some content (names, order IDs, bank pages) stays in its original language.</div>' +
      "</div>";

    slot.appendChild(wrap);

    var btn = wrap.querySelector(".lang-btn");
    var panel = wrap.querySelector(".lang-panel");
    var list = wrap.querySelector(".lang-list");
    var search = wrap.querySelector(".lang-search");

    function render(filter) {
      var q = (filter || "").trim().toLowerCase();
      list.innerHTML = "";
      LANGS.filter(function (l) {
        return !q || l[1].toLowerCase().indexOf(q) > -1 || l[2].toLowerCase().indexOf(q) > -1 || l[0].indexOf(q) === 0;
      }).forEach(function (l) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "option");
        b.setAttribute("aria-current", l[0] === currentLang() ? "true" : "false");
        b.innerHTML = "<span>" + l[1] + '</span><span class="native">' + l[2] + "</span>";
        b.onclick = function () {
          if (l[0] === currentLang()) { close(); return; }
          btn.querySelector(".lang-label").textContent = l[1];
          setLang(l[0], true);
        };
        list.appendChild(b);
      });
      if (!list.children.length) {
        list.innerHTML = '<div style="padding:12px;color:var(--muted);font-size:.85rem">No match. Try “Hindi”, “Tamil”, “Arabic”…</div>';
      }
    }

    function open() {
      panel.classList.add("open");
      btn.setAttribute("aria-expanded", "true");
      search.value = "";
      render("");
      setTimeout(function () { search.focus(); }, 60);
    }
    function close() {
      panel.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }

    btn.onclick = function (e) {
      e.stopPropagation();
      panel.classList.contains("open") ? close() : open();
    };
    search.oninput = function () { render(search.value); };
    document.addEventListener("click", function (e) {
      if (!wrap.contains(e.target)) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") close();
    });
    render("");
  }

  function init() {
    var slots = document.querySelectorAll("[data-lang-switcher]");
    if (slots.length) {
      for (var i = 0; i < slots.length; i++) buildUI(slots[i]);
    }
    document.documentElement.lang = currentLang();
    bootGoogle();
  }

  window.VitaranLang = { set: setLang, current: currentLang, list: LANGS };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
