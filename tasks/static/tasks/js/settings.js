/* ===== settings.js: Settings page ki interactivity ===== */
(function () {
  "use strict";

  var page = document.querySelector(".sx-page");
  if (!page) return; // is page par nahi hain to kuch mat karo

  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Tabs + sliding indicator ---------- */
  var nav = $("#sx-nav"),
    indicator = $("#sx-indicator");
  var tabs = $$("[data-tab]", nav),
    panels = $$("[data-panel]");
  var names = tabs.map(function (t) {
    return t.dataset.tab;
  });
  var serverTab = page.dataset.activeTab || "profile"; // error aane par view wala tab

  function moveIndicator() {
    var on = $(".is-active", nav);
    if (!on) return;
    indicator.style.width = on.offsetWidth + "px";
    indicator.style.height = on.offsetHeight + "px";
    indicator.style.transform =
      "translate(" + on.offsetLeft + "px," + on.offsetTop + "px)";
    // Mobile par active tab ko beech mein laao
    if (nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({
        left: on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2,
        behavior: reduce ? "auto" : "smooth",
      });
    }
  }

  function show(name) {
    if (names.indexOf(name) === -1) name = "profile";
    tabs.forEach(function (t) {
      var on = t.dataset.tab === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) {
      var on = p.id === name;
      p.hidden = !on;
      if (on) {
        // Animation dobara chalane ke liye class hata ke wapas lagao
        p.classList.remove("is-entering");
        void p.offsetWidth;
        p.classList.add("is-entering");
        $$(".sx-field, .sx-actions, .sx-info, .sx-warn", p).forEach(
          function (el, i) {
            el.style.setProperty("--i", i);
          },
        );
      }
    });
    moveIndicator();
  }

  tabs.forEach(function (t) {
    t.addEventListener("click", function (e) {
      e.preventDefault();
      show(t.dataset.tab);
      history.replaceState(null, "", "#" + t.dataset.tab); // refresh par wahi tab
    });
    t.addEventListener("keydown", function (e) {
      // arrow keys (accessibility)
      var i = names.indexOf(t.dataset.tab);
      if (e.key === "ArrowDown" || e.key === "ArrowRight")
        i = (i + 1) % names.length;
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft")
        i = (i - 1 + names.length) % names.length;
      else return;
      e.preventDefault();
      tabs[i].focus();
      tabs[i].click();
    });
  });

  var fromHash = location.hash.replace("#", "");
  show(names.indexOf(fromHash) !== -1 ? fromHash : serverTab);
  requestAnimationFrame(function () {
    nav.classList.add("is-ready");
    nav.classList.remove("no-anim");
  });
  window.addEventListener("resize", moveIndicator);
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(moveIndicator);

  /* ---------- 2. Greeting + count-up ---------- */
  var h = new Date().getHours();
  $("#sx-greet").textContent =
    h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  $$("[data-count]").forEach(function (el) {
    var end = parseInt(el.dataset.count, 10) || 0;
    if (reduce || end === 0) {
      el.textContent = end;
      return;
    }
    var t0 = performance.now();
    (function tick(now) {
      var p = Math.min((now - t0) / 900, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); // ease-out
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  });

  /* ---------- 3. Password fields: show/hide eye ---------- */
  $$('.sx-panel input[type="password"]').forEach(function (input) {
    var wrap = document.createElement("div");
    wrap.className = "sx-input-wrap";
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sx-eye";
    b.setAttribute("aria-label", "Show password");
    b.innerHTML = '<i class="bi bi-eye"></i>';
    b.addEventListener("click", function () {
      var reveal = input.type === "password";
      input.type = reveal ? "text" : "password";
      b.innerHTML = reveal
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
      b.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
      input.focus();
    });
    wrap.appendChild(b);
  });

  /* ---------- 4. New password: strength meter + match check ---------- */
  var pw1 = $("#id_new_password1"),
    pw2 = $("#id_new_password2");
  var matchEl;

  function checkMatch() {
    if (!pw1 || !pw2) return;
    if (!matchEl) {
      matchEl = document.createElement("div");
      matchEl.className = "sx-match";
      pw2.closest(".sx-input-wrap").after(matchEl);
    }
    if (!pw2.value) {
      matchEl.textContent = "";
      return;
    }
    var ok = pw1.value === pw2.value;
    matchEl.textContent = ok ? "Passwords match" : "Passwords do not match";
    matchEl.className = "sx-match " + (ok ? "is-ok" : "is-bad");
  }

  if (pw1) {
    var meter = document.createElement("div");
    meter.className = "sx-meter";
    meter.dataset.level = "0";
    meter.innerHTML =
      '<div class="sx-meter-bars"><i></i><i></i><i></i><i></i></div><span class="sx-meter-label"></span>';
    pw1.closest(".sx-input-wrap").after(meter);
    var label = $(".sx-meter-label", meter);
    pw1.addEventListener("input", function () {
      var v = pw1.value,
        s = 0;
      if (v.length >= 8) s++;
      if (v.length >= 12) s++;
      if (/[a-z]/.test(v) && /[A-Z]/.test(v)) s++;
      if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
      if (!v) s = 0;
      meter.dataset.level = s;
      label.textContent = ["", "Weak", "Fair", "Good", "Strong"][s];
      checkMatch();
    });
  }
  if (pw2) pw2.addEventListener("input", checkMatch);

  /* ---------- 5. Profile: live hero preview (before saving) ---------- */
  var fu = $("#id_username"),
    ff = $("#id_first_name"),
    fl = $("#id_last_name"),
    fe = $("#id_email");
  function preview() {
    var un = (fu.value || "").trim();
    var full = ((ff.value || "").trim() + " " + (fl.value || "").trim()).trim();
    var em = (fe.value || "").trim();
    $("#sx-avatar").textContent = (un || "?").charAt(0).toUpperCase();
    $("#sx-name").textContent = full || un;
    $("#sx-handle").textContent = "@" + un;
    $("#sx-email").textContent = em ? " \u00b7 " + em : "";
  }
  if (fu && ff && fl && fe)
    [fu, ff, fl, fe].forEach(function (el) {
      el.addEventListener("input", preview);
    });

  /* ---------- 6. Session expiry countdown ---------- */
  var cd = $("#sx-countdown");
  if (cd) {
    var end = new Date(cd.dataset.expires).getTime();
    if (!isNaN(end))
      (function update() {
        var s = Math.max(0, Math.floor((end - Date.now()) / 1000));
        var d = Math.floor(s / 86400);
        s %= 86400;
        var hh = Math.floor(s / 3600);
        s %= 3600;
        var m = Math.floor(s / 60);
        s %= 60;
        cd.textContent = (d ? d + "d " : "") + hh + "h " + m + "m " + s + "s";
        setTimeout(update, 1000);
      })();
  }

  /* ---------- 7. Delete: enabled only after password + typing DELETE ---------- */
  var dp = $("#confirm_password"),
    dt = $("#confirm_text"),
    dBtn = $("#delete-open"),
    dForm = $("#form-delete");
  function gate() {
    dBtn.disabled = !(dp.value && dt.value.trim() === "DELETE");
  }
  dp.addEventListener("input", gate);
  dt.addEventListener("input", gate);
  dForm.addEventListener("submit", function (e) {
    e.preventDefault();
  }); // Enter key se seedha delete nahi

  /* ---------- 8. Confirm dialogs ---------- */
  $$("[data-open-modal]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var d = document.getElementById(btn.dataset.openModal);
      if (d && d.showModal) d.showModal();
    });
  });
  $$("dialog.sx-dialog").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (e.target === d) d.close();
    }); // bahar click = band
    $$("[data-close]", d).forEach(function (b) {
      b.addEventListener("click", function () {
        d.close();
      });
    });
    var go = $("[data-submit-form]", d);
    if (go)
      go.addEventListener("click", function () {
        go.classList.add("is-loading");
        document.getElementById(go.dataset.submitForm).submit(); // asli POST (CSRF token form mein hai)
      });
  });

  /* ---------- 9. Save buttons: loading spinner ---------- */
  $$("form[data-loading]").forEach(function (f) {
    f.addEventListener("submit", function () {
      var b = $('button[type="submit"]', f);
      if (b) b.classList.add("is-loading");
    });
  });

  /* ---------- 10. Button ripple effect ---------- */
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".sx-btn");
    if (!b || b.disabled || reduce) return;
    var r = b.getBoundingClientRect(),
      size = Math.max(r.width, r.height) * 2;
    var s = document.createElement("span");
    s.className = "sx-ripple";
    s.style.cssText =
      "width:" +
      size +
      "px;height:" +
      size +
      "px;left:" +
      (e.clientX - r.left - size / 2) +
      "px;top:" +
      (e.clientY - r.top - size / 2) +
      "px";
    b.appendChild(s);
    s.addEventListener("animationend", function () {
      s.remove();
    });
  });
})();
