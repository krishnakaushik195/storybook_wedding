(function () {
  "use strict";

  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Confetti (petals + hearts) ---------- */
  var cCanvas = $("confetti"), cctx = cCanvas.getContext("2d");
  var pieces = [], cRunning = false;
  var COLORS = ["#b3122e", "#2f6b4f", "#f39c1e", "#e8618c", "#c99a2e", "#fffaf0"];
  function sizeConfetti() { cCanvas.width = innerWidth; cCanvas.height = innerHeight; }
  sizeConfetti();
  addEventListener("resize", sizeConfetti);

  function confetti(count, x, y) {
    if (reduceMotion) return;
    for (var i = 0; i < count; i++) {
      pieces.push({
        x: x !== undefined ? x : Math.random() * cCanvas.width,
        y: y !== undefined ? y : -20,
        vx: (Math.random() - 0.5) * (x !== undefined ? 12 : 3),
        vy: y !== undefined ? -Math.random() * 10 - 3 : Math.random() * 2 + 1.5,
        size: Math.random() * 7 + 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2,
        color: COLORS[(Math.random() * COLORS.length) | 0], petal: Math.random() < 0.7
      });
    }
    if (!cRunning) { cRunning = true; requestAnimationFrame(drawConfetti); }
  }
  function drawConfetti() {
    cctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vy += 0.16; p.vx *= 0.99; p.x += p.vx + Math.sin(p.rot) * 0.6; p.y += p.vy; p.rot += p.vr;
      if (p.y > cCanvas.height + 30) { pieces.splice(i, 1); continue; }
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot); cctx.fillStyle = p.color;
      cctx.beginPath();
      if (p.petal) cctx.ellipse(0, 0, p.size * 0.45, p.size * 0.8, 0, 0, Math.PI * 2);
      else cctx.rect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      cctx.fill(); cctx.restore();
    }
    if (pieces.length) requestAnimationFrame(drawConfetti);
    else { cRunning = false; cctx.clearRect(0, 0, cCanvas.width, cCanvas.height); }
  }

  /* ---------- Book cover intro ---------- */
  var intro = $("bookIntro");
  var opened = false;
  var behind = document.querySelectorAll(".site-header, main, .site-footer");
  function setInert(on) { behind.forEach(function (el) { el.inert = on; }); }

  function openBook() {
    if (opened) return;
    opened = true;
    intro.classList.add("is-open");
    document.body.classList.remove("is-locked");
    setInert(false);
    setTimeout(function () {
      intro.classList.add("is-gone");
      intro.dispatchEvent(new Event("intro:gone"));
      confetti(120);
    }, reduceMotion ? 0 : 1500);
  }
  $("openBook").addEventListener("click", openBook);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") openBook(); });
  if (location.hash) {
    intro.classList.add("is-open", "is-gone");
    document.body.classList.remove("is-locked");
    opened = true;
  } else {
    setInert(true);
    $("openBook").focus();
    setTimeout(openBook, 7000);
  }
  function afterIntro(fn) {
    if (intro.classList.contains("is-gone")) fn();
    else intro.addEventListener("intro:gone", fn, { once: true });
  }

  /* ---------- Reading ribbon ---------- */
  var ribbon = $("ribbonFill");
  function updateRibbon() {
    var max = document.documentElement.scrollHeight - innerHeight;
    ribbon.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
  }
  addEventListener("scroll", updateRibbon, { passive: true });
  updateRibbon();

  /* ---------- Page-turn reveal ---------- */
  var spreads = document.querySelectorAll(".spread");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    spreads.forEach(function (s) { io.observe(s); });
  } else {
    spreads.forEach(function (s) { s.classList.add("is-visible"); });
  }

  /* ---------- Pocket-watch countdown: winds down to zero once ---------- */
  var cd = { d: $("cdDays"), h: $("cdHours"), m: $("cdMins"), s: $("cdSecs") };
  var hourHand = $("hourHand"), minuteHand = $("minuteHand");
  function pad(n, len) { n = String(n); while (n.length < len) n = "0" + n; return n; }
  function show(total) {
    var s = Math.max(0, Math.round(total));
    cd.d.textContent = pad(Math.floor(s / 86400), 3);
    cd.h.textContent = pad(Math.floor((s % 86400) / 3600), 2);
    cd.m.textContent = pad(Math.floor((s % 3600) / 60), 2);
    cd.s.textContent = pad(s % 60, 2);
    // Hands sweep backwards with the remaining time and land on XII at zero.
    hourHand.style.transform = "rotate(" + (s / 3600) * 30 + "deg)";
    minuteHand.style.transform = "rotate(" + (s / 60) * 6 + "deg)";
  }
  function finish() { show(0); $("cdDone").classList.add("is-shown"); }
  function runCountdown() {
    if (reduceMotion) { finish(); return; }
    var start = 9 * 86400 + 6 * 3600 + 30 * 60 + 12, dur = 2600, t0 = performance.now();
    (function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      show(start * Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(frame);
      else {
        finish();
        var r = $("countdown").getBoundingClientRect();
        confetti(70, r.left + r.width / 2, r.top);
      }
    })(t0);
  }
  show(0);
  afterIntro(function () {
    if (!("IntersectionObserver" in window)) { finish(); return; }
    var cdIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { cdIO.disconnect(); runCountdown(); }
    }, { threshold: 0.6 });
    cdIO.observe($("countdown"));
  });

  /* ---------- Toast ---------- */
  var toast = $("toast"), toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("is-shown"); }, 3200);
  }

  /* ---------- Hidden cats game ---------- */
  var cats = document.querySelectorAll(".cat");
  var found = 0, total = cats.length;
  var catLines = ["One cat found! Cosmo approves.", "Two cats! That's the whole household from under the patio.", "Three! The cats are multiplying.", "Four cats. Someone check the mandap-chuppah.", "Five! Just one more hiding somewhere…"];
  cats.forEach(function (cat) {
    cat.addEventListener("click", function () {
      if (cat.classList.contains("is-found")) return;
      cat.classList.add("is-found");
      cat.setAttribute("aria-label", "Cat found");
      found++;
      $("catCount").textContent = found;
      var counter = $("catCounter");
      counter.classList.remove("is-bump"); void counter.offsetWidth; counter.classList.add("is-bump");
      var r = cat.getBoundingClientRect();
      if (found === total) {
        showToast("🐈 All " + total + " cats found — just like the cat hidden among the flowers on their real invitation!");
        confetti(160);
      } else {
        showToast("🐈 " + catLines[found - 1]);
        confetti(20, r.left + r.width / 2, r.top);
      }
    });
  });

  /* ---------- Lightbox ---------- */
  var lightbox = $("lightbox"), lbImg = $("lightboxImg"), lbCap = $("lightboxCaption");
  document.querySelectorAll(".plate__zoom").forEach(function (btn) {
    btn.addEventListener("click", function () {
      lbImg.src = btn.getAttribute("data-full");
      lbImg.alt = btn.querySelector("img").alt;
      lbCap.textContent = btn.getAttribute("data-caption");
      if (typeof lightbox.showModal === "function") lightbox.showModal();
      else open(lbImg.src, "_blank");
    });
  });
  $("lightboxClose").addEventListener("click", function () { lightbox.close(); });
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });

  /* ---------- Break the glass ---------- */
  var glassBtn = $("breakGlass"), glassBroken = false;
  glassBtn.addEventListener("click", function () {
    var r = glassBtn.getBoundingClientRect();
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (!reduceMotion) {
      for (var i = 0; i < 18; i++) {
        (function () {
          var s = document.createElement("span");
          s.className = "shard";
          s.style.left = cx + "px"; s.style.top = cy + "px";
          document.body.appendChild(s);
          var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
          s.animate([
            { transform: "translate(0,0) rotate(0)", opacity: 1 },
            { transform: "translate(" + Math.cos(a) * d + "px," + (Math.sin(a) * d + 60) + "px) rotate(" + (Math.random() * 720) + "deg)", opacity: 0 }
          ], { duration: 900, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = function () { s.remove(); };
        })();
      }
    }
    $("glassResult").textContent = glassBroken ? "Still broken — that's the whole point! 😄" : "Mazel tov! 🎉 Broken together, side by side.";
    if (!glassBroken) confetti(90, cx, cy);
    glassBroken = true;
  });

  /* ---------- Napkin wave ---------- */
  var napkinRow = $("napkinRow");
  $("napkinWave").addEventListener("click", function (e) {
    napkinRow.classList.remove("is-waving"); void napkinRow.offsetWidth; napkinRow.classList.add("is-waving");
    var r = e.currentTarget.getBoundingClientRect();
    confetti(50, r.left + r.width / 2, r.top);
  });

  /* ---------- Gatefold invitation ---------- */
  var gatefold = $("gatefold"), gfBtn = $("openGatefold");
  gfBtn.addEventListener("click", function () {
    var isOpen = gatefold.classList.toggle("is-open");
    gfBtn.setAttribute("aria-expanded", isOpen);
    gfBtn.textContent = isOpen ? "📕 Close the invitation" : "💌 Open the invitation";
    if (isOpen) {
      setTimeout(function () {
        var r = gatefold.getBoundingClientRect();
        confetti(90, r.left + r.width / 2, r.top + 40);
      }, reduceMotion ? 0 : 900);
    }
  });

  /* ---------- RSVP ---------- */
  var form = $("rsvpForm"), thanks = $("rsvpThanks");
  form.addEventListener("change", function (e) {
    if (e.target.name !== "attend") return;
    var coming = e.target.value === "yes";
    $("guestsField").hidden = !coming;
    $("mealField").hidden = !coming;
  });
  function setError(input, errEl, msg) {
    errEl.textContent = msg;
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    return !msg;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("name"), email = $("email");
    var okName = setError(name, $("nameError"), name.value.trim() ? "" : "Every story needs a name — please add yours.");
    var okEmail = setError(email, $("emailError"), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "That email doesn't look quite right.");
    if (!okName) { name.focus(); return; }
    if (!okEmail) { email.focus(); return; }
    var data = new FormData(form);
    var coming = data.get("attend") === "yes";
    var wish = (data.get("wish") || "").trim();
    $("thanksWish").textContent = wish || (coming ? "Can't wait to celebrate your next chapter with you!" : "Sending all our love for your happily ever after.");
    $("thanksFrom").textContent = "— " + name.value.trim();
    $("thanksMsg").textContent = coming
      ? "Your reply is tucked into the storybook. See you in the garden — parasols provided! ☀️"
      : "Thank you — your note has been added to the storybook. You'll be missed!";
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
    if (coming) confetti(140);
  });
  $("rsvpAgain").addEventListener("click", function () {
    thanks.hidden = true; form.hidden = false; $("name").focus();
  });
})();
