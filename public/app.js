(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = window.innerWidth < 700;

  /* ---------- Starfield & shooting stars ---------- */
  const sky = document.getElementById("sky");
  const starCount = isMobile ? 70 : 150;
  for (let i = 0; i < starCount; i++) {
    const s = document.createElement("div");
    s.className = "star";
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 100 + "%";
    s.style.width = s.style.height = (Math.random() * 2 + 1) + "px";
    s.style.setProperty("--d", (2 + Math.random() * 3) + "s");
    s.style.setProperty("--delay", (Math.random() * 4) + "s");
    sky.appendChild(s);
  }
  for (let i = 0; i < 3; i++) {
    const sh = document.createElement("div");
    sh.className = "shooting";
    sh.style.left = (60 + Math.random() * 40) + "%";
    sh.style.top = (Math.random() * 40) + "%";
    sh.style.animationDelay = (i * 2.2 + Math.random() * 2) + "s";
    sky.appendChild(sh);
  }

  /* ---------- Snow ---------- */
  const snowLayer = document.getElementById("snow");
  const flakeCount = isMobile ? 35 : 80;
  const flakeChars = ["❄", "❅", "❆", "•"];
  for (let i = 0; i < flakeCount; i++) {
    const f = document.createElement("div");
    f.className = "snowflake";
    f.textContent = flakeChars[i % flakeChars.length];
    f.style.left = Math.random() * 100 + "vw";
    f.style.fontSize = (6 + Math.random() * 14) + "px";
    f.style.opacity = (0.35 + Math.random() * 0.6).toFixed(2);
    f.style.setProperty("--drift", (Math.random() * 120 - 60) + "px");
    f.style.animationDuration = (9 + Math.random() * 14) + "s";
    f.style.animationDelay = (-Math.random() * 20) + "s";
    snowLayer.appendChild(f);
  }

  /* ---------- Music (Web Audio, synthesized instrumental) ---------- */
  const musicBtn = document.getElementById("musicBtn");
  const volumeEl = document.getElementById("volume");
  let audioCtx = null, masterGain = null, musicOn = false, schedTimer = null, nextNoteTime = 0, step = 0;

  const SCALE = { // C major pentatonic-ish chord loop, cozy winter feel
    chords: [
      [261.63, 329.63, 392.00],  // C
      [220.00, 261.63, 329.63],  // Am
      [174.61, 220.00, 261.63],  // F
      [196.00, 246.94, 293.66]   // G
    ],
    melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.00,
             440.00, 523.25, 659.25, 523.25, 440.00, 392.00, 349.23, 392.00]
  };
  const BPM = 96, STEP = 60 / BPM / 2; // eighth notes
  const CHORD_STEPS = 8;

  function ensureAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.4 * 0.6;
    masterGain.connect(audioCtx.destination);
    const comp = audioCtx.createDynamicsCompressor();
    masterGain.disconnect();
    masterGain.connect(comp); comp.connect(audioCtx.destination);
  }

  function playBell(freq, time, dur, vol) {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    const o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
    o2.type = "sine"; o2.frequency.value = freq * 2.76;
    g2.gain.value = 0.18;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    o2.connect(g2); g2.connect(g);
    o.connect(g); g.connect(masterGain);
    o.start(time); o2.start(time);
    o.stop(time + dur + 0.05); o2.stop(time + dur + 0.05);
  }

  function playPad(freqs, time, dur) {
    freqs.forEach(f => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "triangle"; o.frequency.value = f / 2;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(0.05, time + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o.connect(g); g.connect(masterGain);
      o.start(time); o.stop(time + dur + 0.05);
    });
  }

  function scheduler() {
    while (nextNoteTime < audioCtx.currentTime + 0.15) {
      const beatIndex = step % (SCALE.melody.length);
      const chordIndex = Math.floor(step / CHORD_STEPS) % SCALE.chords.length;
      if (step % CHORD_STEPS === 0) {
        playPad(SCALE.chords[chordIndex], nextNoteTime, STEP * CHORD_STEPS);
      }
      if (step % 2 === 0) {
        playBell(SCALE.melody[beatIndex], nextNoteTime, 0.9, 0.22);
      }
      if (step % 4 === 0) {
        playBell(SCALE.chords[chordIndex][0] * 2, nextNoteTime, 0.35, 0.09);
      }
      nextNoteTime += STEP;
      step++;
    }
    schedTimer = setTimeout(scheduler, 40);
  }

  function startMusic() {
    ensureAudio();
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (musicOn) return;
    musicOn = true;
    masterGain.gain.setTargetAtTime(volumeEl.value / 100 * 0.6, audioCtx.currentTime, 0.2);
    nextNoteTime = audioCtx.currentTime + 0.1;
    step = 0;
    scheduler();
    musicBtn.classList.add("playing");
    musicBtn.setAttribute("aria-pressed", "true");
  }

  function stopMusic() {
    if (!musicOn) return;
    musicOn = false;
    clearTimeout(schedTimer);
    masterGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.15);
    musicBtn.classList.remove("playing");
    musicBtn.setAttribute("aria-pressed", "false");
  }

  /* ---------- Music: YouTube track (embedded player) ---------- */
  const YT_ID = "S4eRfVSLtPw";
  const ytFrame = document.getElementById("ytPlayer");
  let ytLoaded = false, ytOn = false;
  function ytCmd(func, args) {
    if (!ytFrame || !ytFrame.contentWindow) return;
    ytFrame.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*");
  }
  function ytVolume() { ytCmd("setVolume", [Math.round(Number(volumeEl.value))]); }
  function setMusicUI(on) {
    ytOn = on;
    musicBtn.classList.toggle("playing", on);
    musicBtn.setAttribute("aria-pressed", String(on));
  }
  function startYT() {
    setMusicUI(true);
    if (!ytLoaded) {
      ytLoaded = true;
      ytFrame.src = "https://www.youtube-nocookie.com/embed/" + YT_ID +
        "?enablejsapi=1&autoplay=1&loop=1&playlist=" + YT_ID + "&controls=0&rel=0&playsinline=1";
    } else {
      ytCmd("playVideo");
    }
  }
  function stopYT() {
    setMusicUI(false);
    ytCmd("pauseVideo");
  }
  ytFrame.addEventListener("load", () => {
    // Give the embedded player a moment to become ready before sending commands.
    setTimeout(() => { ytVolume(); if (ytOn) ytCmd("playVideo"); }, 1500);
  });
  musicBtn.addEventListener("click", () => {
    if (ytOn) stopYT(); else startYT();
  });
  volumeEl.addEventListener("input", ytVolume);

  /* ---------- Welcome screen ---------- */
  const welcome = document.getElementById("welcome");
  const openBtn = document.getElementById("openBtn");
  const envelope = document.getElementById("envelope");
  const topbar = document.getElementById("topbar");

  openBtn.addEventListener("click", (e) => {
    const rect = openBtn.getBoundingClientRect();
    const r = document.createElement("span");
    r.className = "ripple";
    const size = Math.max(rect.width, rect.height);
    r.style.width = r.style.height = size + "px";
    r.style.left = (e.clientX - rect.left - size / 2) + "px";
    r.style.top = (e.clientY - rect.top - size / 2) + "px";
    openBtn.appendChild(r);
    setTimeout(() => r.remove(), 800);

    envelope.classList.add("open");
    welcome.classList.add("flash");
    startYT();
    fireBurst(window.innerWidth / 2, window.innerHeight / 2, 40, ["#ffe27a", "#fff6d8", "#ff5a6e", "#7ee0ff"]);

    setTimeout(() => {
      welcome.classList.add("hidden");
      topbar.classList.add("show");
      document.querySelectorAll(".reveal, [data-reveal]").forEach(el => {});
      revealOnScroll();
    }, reduceMotion ? 300 : 1400);
  });

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  const wishTexts = document.querySelectorAll("[data-reveal]");
  function revealOnScroll() {
    const vh = window.innerHeight;
    revealEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.85) el.classList.add("in");
    });
    wishTexts.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.9 && !el.classList.contains("in")) {
        setTimeout(() => el.classList.add("in"), i * 250);
      }
    });
  }
  window.addEventListener("scroll", revealOnScroll, { passive: true });
  revealOnScroll();

  /* ---------- Santa flight (right -> left, periodic) ---------- */
  const santaRig = document.getElementById("santaRig");
  const santaLane = document.getElementById("santaLane");
  let santaX = 0, santaRunning = false, lastTrail = 0;

  function flySanta() {
    if (santaRunning) return;
    santaRunning = true;
    const laneW = santaLane.getBoundingClientRect().width;
    const startX = laneW + 40, endX = -360;
    const dur = 7000;
    const t0 = performance.now();
    const yBase = 0;
    function frame(now) {
      const p = Math.min(1, (now - t0) / dur);
      const x = startX + (endX - startX) * p;
      const y = yBase + Math.sin(p * Math.PI * 2.2) * 14;
      const tilt = Math.cos(p * Math.PI * 2.2) * 3;
      santaRig.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
      if (now - lastTrail > 60 && !reduceMotion) {
        lastTrail = now;
        spawnTrail(laneW, x, y);
      }
      if (p < 1) requestAnimationFrame(frame);
      else { santaRunning = false; santaRig.style.transform = "translateX(110vw)"; }
    }
    requestAnimationFrame(frame);
  }
  function spawnTrail(laneW, x, y) {
    const d = document.createElement("div");
    d.className = "trail-dot";
    d.style.left = (x + 300) + "px";
    d.style.top = (y + 60 + Math.random() * 30) + "px";
    d.style.position = "absolute";
    d.style.background = Math.random() > .5 ? "#fff7cf" : "#9fe8ff";
    santaLane.appendChild(d);
    setTimeout(() => d.remove(), 1400);
  }
  function scheduleSanta() {
    setTimeout(() => {
      flySanta();
      scheduleSanta();
    }, 9000);
  }
  setTimeout(() => { flySanta(); scheduleSanta(); }, 1500);

  /* ---------- Fireworks / confetti / burst canvas ---------- */
  const fx = document.getElementById("fxCanvas");
  const fctx = fx.getContext("2d");
  let particles = [];
  function resizeFx() {
    fx.width = window.innerWidth * devicePixelRatio;
    fx.height = window.innerHeight * devicePixelRatio;
    fctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  resizeFx();
  window.addEventListener("resize", resizeFx);

  function fireBurst(x, y, n, colors) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 6;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, decay: 0.012 + Math.random() * 0.012,
        size: 1.5 + Math.random() * 2.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        kind: "spark"
      });
    }
  }
  function confetti(n) {
    const cols = ["#ffe27a", "#ff5a6e", "#7ee0ff", "#14a07a", "#fff6d8", "#f5c96a"];
    for (let i = 0; i < n; i++) {
      particles.push({
        x: Math.random() * window.innerWidth, y: -10,
        vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 3,
        life: 1, decay: 0.002 + Math.random() * 0.002,
        size: 4 + Math.random() * 5, color: cols[i % cols.length],
        rot: Math.random() * 6, vr: (Math.random() - .5) * .2, kind: "confetti"
      });
    }
  }
  function rocket(x, y) {
    const cols = ["#ffe27a", "#ff5a6e", "#7ee0ff", "#fff6d8", "#14a07a", "#f5c96a"];
    const color = cols[Math.floor(Math.random() * cols.length)];
    const target = y;
    const rk = { x, y: window.innerHeight, tx: x, ty: target, vx: 0, vy: -10, life: 1, color, kind: "rocket" };
    particles.push(rk);
  }
  let lastFrame = 0;
  function loop(now) {
    fctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      if (p.kind === "rocket") {
        p.y += p.vy; p.vy *= 0.995;
        fctx.fillStyle = p.color;
        fctx.beginPath(); fctx.arc(p.x, p.y, 2, 0, Math.PI * 2); fctx.fill();
        if (p.y <= p.ty) {
          fireBurst(p.x, p.y, 70, [p.color, "#ffffff", "#fff6d8"]);
          particles.splice(i, 1);
        }
        continue;
      }
      if (p.kind === "confetti") {
        p.x += p.vx + Math.sin(p.rot) * 0.5;
        p.y += p.vy;
        p.rot += p.vr;
        p.life -= p.decay;
        fctx.save();
        fctx.globalAlpha = Math.max(0, p.life);
        fctx.translate(p.x, p.y);
        fctx.rotate(p.rot);
        fctx.fillStyle = p.color;
        fctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        fctx.restore();
      } else {
        p.vy += 0.06;
        p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx; p.y += p.vy;
        p.life -= p.decay;
        fctx.globalAlpha = Math.max(0, p.life);
        fctx.fillStyle = p.color;
        fctx.shadowColor = p.color; fctx.shadowBlur = 8;
        fctx.beginPath(); fctx.arc(p.x, p.y, Math.max(0, p.size * p.life), 0, Math.PI * 2); fctx.fill();
        fctx.shadowBlur = 0;
      }
      fctx.globalAlpha = 1;
      if (p.life <= 0 || p.y > window.innerHeight + 40) particles.splice(i, 1);
    }
    if (particles.length > 2500) particles.splice(0, particles.length - 2500);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function fireworkShow(duration) {
    const start = performance.now();
    const colors = ["#ffe27a", "#ff5a6e", "#7ee0ff", "#fff6d8"];
    let iv = setInterval(() => {
      rocket(window.innerWidth * (0.15 + Math.random() * 0.7), window.innerHeight * (0.15 + Math.random() * 0.35));
      if (performance.now() - start > duration) clearInterval(iv);
    }, 380);
  }

  /* ---------- Cursor star trail ---------- */
  const cursorCanvas = document.getElementById("cursorCanvas");
  const cctx = cursorCanvas.getContext("2d");
  let cursorStars = [];
  function resizeCursor() {
    cursorCanvas.width = window.innerWidth * devicePixelRatio;
    cursorCanvas.height = window.innerHeight * devicePixelRatio;
    cctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  resizeCursor();
  window.addEventListener("resize", resizeCursor);
  let mx = -100, my = -100, lastSpawn = 0;
  if (!isMobile && !reduceMotion) {
    window.addEventListener("pointermove", (e) => {
      mx = e.clientX; my = e.clientY;
      const now = performance.now();
      if (now - lastSpawn > 28) {
        lastSpawn = now;
        cursorStars.push({ x: mx, y: my, life: 1, s: 1.5 + Math.random() * 2, vx: (Math.random()-.5)*0.6, vy: 0.4 + Math.random()*0.6 });
      }
    }, { passive: true });
  }
  function cursorLoop() {
    cctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = cursorStars.length - 1; i >= 0; i--) {
      const s = cursorStars[i];
      s.x += s.vx; s.y += s.vy; s.life -= 0.035;
      cctx.globalAlpha = Math.max(0, s.life);
      cctx.fillStyle = "#fff3b0";
      cctx.shadowColor = "#ffe27a"; cctx.shadowBlur = 8;
      cctx.beginPath();
      cctx.arc(s.x, s.y, s.s, 0, Math.PI * 2);
      cctx.fill();
      cctx.shadowBlur = 0;
      if (s.life <= 0) cursorStars.splice(i, 1);
    }
    cctx.globalAlpha = 1;
    if (cursorStars.length > 200) cursorStars.splice(0, cursorStars.length - 200);
    requestAnimationFrame(cursorLoop);
  }
  requestAnimationFrame(cursorLoop);

  /* ---------- Ornament hover tooltip ---------- */
  const ornTip = document.getElementById("ornTip");
  const ornNames = ["Bola emas", "Bola merah", "Bola perak", "Lampu bintang", "Hadiah Natal"];
  document.querySelectorAll(".ornament").forEach((o, i) => {
    o.addEventListener("pointerenter", (e) => {
      ornTip.textContent = ["Bola emas", "Bola merah", "Bola perak"][i % 3];
      ornTip.style.opacity = 1;
      ornTip.style.left = e.clientX + "px";
      ornTip.style.top = e.clientY + "px";
    });
    o.addEventListener("pointerleave", () => { ornTip.style.opacity = 0; });
    o.addEventListener("pointermove", (e) => {
      ornTip.style.left = e.clientX + "px";
      ornTip.style.top = e.clientY + "px";
    });
    o.addEventListener("click", () => {
      const r = o.getBoundingClientRect();
      fireBurst(r.left + r.width / 2, r.top + r.height / 2, 18, ["#ffe27a", "#fff6d8", "#7ee0ff"]);
    });
  });

  /* ---------- Make a Wish ---------- */
  const wishBtn = document.getElementById("wishBtn");
  const wishMsg = document.getElementById("wishMsg");
  const wishes = [
    "Semoga cita-citamu tercapai di 2027 ✨",
    "Semoga keluargamu selalu sehat dan bahagia 🎄",
    "Semoga setiap langkahmu dipenuhi keberkahan 🌟",
    "Semoga tahun baru membawa kesempatan tak terduga 💫"
  ];
  wishBtn.addEventListener("click", () => {
    const r = wishBtn.getBoundingClientRect();
    fireBurst(r.left + r.width / 2, r.top + r.height / 2, 60, ["#ffe27a", "#fff6d8", "#7ee0ff", "#ff5a6e"]);
    wishMsg.textContent = wishes[Math.floor(Math.random() * wishes.length)];
    wishMsg.classList.add("show");
  });

  /* ---------- Countdown ---------- */
  const target = new Date("2027-01-01T00:00:00+07:00").getTime();
  const cdEls = {
    days: document.querySelector('[data-unit="days"]'),
    hours: document.querySelector('[data-unit="hours"]'),
    minutes: document.querySelector('[data-unit="minutes"]'),
    seconds: document.querySelector('[data-unit="seconds"]')
  };
  const cdDone = document.getElementById("cdDone");
  let lastVals = {};
  let celebrated = false;
  function setUnit(key, val) {
    const str = String(val).padStart(2, "0");
    if (lastVals[key] !== str) {
      lastVals[key] = str;
      const el = cdEls[key];
      el.textContent = str;
      el.classList.remove("flip");
      void el.offsetWidth;
      el.classList.add("flip");
    }
  }
  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      setUnit("days", 0); setUnit("hours", 0); setUnit("minutes", 0); setUnit("seconds", 0);
      if (!celebrated) {
        celebrated = true;
        cdDone.classList.add("show");
        confetti(220);
        fireworkShow(6000);
      }
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor(diff / 3600000) % 24;
    const m = Math.floor(diff / 60000) % 60;
    const s = Math.floor(diff / 1000) % 60;
    setUnit("days", d); setUnit("hours", h); setUnit("minutes", m); setUnit("seconds", s);
  }
  tick();
  setInterval(tick, 1000);


  /* ---------- Hero gift + tree hover-friendly tilt ---------- */
  document.querySelectorAll(".gift").forEach(g => {
    g.addEventListener("pointerenter", () => { g.style.filter = "drop-shadow(0 0 10px rgba(255,220,130,.5))"; });
    g.addEventListener("pointerleave", () => { g.style.filter = ""; });
  });

  /* ---------- Album slideshow (shared photos via db + assets) ---------- */
  (function () {
    const track = document.getElementById("albumTrack");
    if (!track) return;
    const vp = document.getElementById("albumViewport");
    const dotsEl = document.getElementById("albumDots");
    const prevBtn = document.getElementById("albumPrev");
    const nextBtn = document.getElementById("albumNext");
    const uploadWrap = document.getElementById("albumUploadWrap");
    const fileInput = document.getElementById("albumFile");
    const albumStatus = document.getElementById("albumStatus");
    let items = [], idx = 0, timer = null, docRef = null, assets = null, startX = null;

    function safeUrl(u) {
      return typeof u === "string" && (u.indexOf("/_blob/") === 0 || u.indexOf("https://") === 0) ? u : "";
    }

    function goTo(i) {
      if (!items.length) return;
      idx = (i + items.length) % items.length;
      track.style.transform = "translateX(" + (-idx * 100) + "%)";
      Array.from(dotsEl.children).forEach((d, k) => d.setAttribute("aria-current", String(k === idx)));
    }

    function restart() {
      clearInterval(timer);
      if (items.length > 1) timer = setInterval(() => goTo(idx + 1), 4500);
    }

    function render() {
      track.textContent = "";
      dotsEl.textContent = "";
      if (!items.length) {
        const slide = document.createElement("figure");
        slide.className = "album-slide";
        const p = document.createElement("div");
        p.className = "album-empty";
        p.textContent = "Belum ada foto di album. Foto dari anggota grup akan tampil di sini.";
        slide.appendChild(p);
        track.appendChild(slide);
        return;
      }
      items.forEach((it, i) => {
        const fig = document.createElement("figure");
        fig.className = "album-slide";
        const img = document.createElement("img");
        img.src = it.url;
        img.alt = it.caption || "Foto album " + (i + 1);
        img.loading = "lazy";
        fig.appendChild(img);
        if (it.caption) {
          const cap = document.createElement("figcaption");
          cap.textContent = it.caption;
          fig.appendChild(cap);
        }
        track.appendChild(fig);
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "album-dot";
        dot.setAttribute("aria-label", "Foto " + (i + 1));
        dot.addEventListener("click", () => { goTo(i); restart(); });
        dotsEl.appendChild(dot);
      });
      goTo(Math.min(idx, items.length - 1));
    }

    prevBtn.addEventListener("click", () => { goTo(idx - 1); restart(); });
    nextBtn.addEventListener("click", () => { goTo(idx + 1); restart(); });

    // Swipe on touch / drag on desktop
    vp.addEventListener("pointerdown", (e) => { startX = e.clientX; clearInterval(timer); });
    vp.addEventListener("pointerup", (e) => {
      if (startX !== null) {
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 40) goTo(idx + (dx < 0 ? 1 : -1));
      }
      startX = null;
      restart();
    });
    vp.addEventListener("pointerleave", () => { startX = null; restart(); });

    fileInput.addEventListener("change", async () => {
      if (!assets || !docRef) return;
      const files = Array.from(fileInput.files || []).filter(f => f.type.startsWith("image/")).slice(0, 10);
      if (!files.length) return;
      albumStatus.textContent = "Mengunggah foto…";
      try {
        const added = [];
        for (const f of files) {
          const up = await assets.upload(f);
          const u = safeUrl(up && up.url);
          if (u) added.push({ url: u, caption: "" });
        }
        const next = items.concat(added);
        await docRef.set({ items: next, updatedAt: Date.now() });
        items = next;
        render();
        restart();
        albumStatus.textContent = "Foto berhasil ditambahkan.";
      } catch (err) {
        albumStatus.textContent = "Gagal mengunggah foto. Coba lagi dengan file yang lebih kecil.";
      } finally {
        fileInput.value = "";
      }
    });

    async function init() {
      const claude = window.claude;
      if (claude && typeof claude.use === "function") {
        try {
          const db = await claude.use("db");
          assets = await claude.use("assets");
          if (assets) uploadWrap.hidden = false;
          if (db) {
            docRef = db.doc("album/photos");
            docRef.onSnapshot((snap) => {
              const d = snap && snap.exists ? (snap.data() || {}) : {};
              items = Array.isArray(d.items)
                ? d.items
                    .map(x => ({ url: safeUrl(x && x.url), caption: String((x && x.caption) || "").slice(0, 60) }))
                    .filter(x => x.url)
                : [];
              render();
              restart();
            }, () => {});
          }
        } catch (e) { /* album stays in empty state */ }
      }
      render();
    }
    init();
  })();

  /* ---------- Shared wishes: form + flying lanes (no overlap) ---------- */
  (function () {
    const wForm = document.getElementById("wishForm");
    if (!wForm) return;
    const wName = document.getElementById("wName");
    const wText = document.getElementById("wText");
    const wSubmit = document.getElementById("wSubmit");
    const wStatus = document.getElementById("wStatus");
    const wNote = document.getElementById("wNote");
    const sky = document.getElementById("wishSky");
    const swatches = Array.from(document.querySelectorAll(".swatch"));

    // Each lane is a horizontal band. Bubbles in one lane move at the same speed,
    // and a new bubble enters only when the previous one has left a safe gap,
    // so bubbles never overlap each other.
    const GAP = 28, BAND = 110, TOP = 72, SPEED = isMobile ? 46 : 62;
    const wishes = new Map();
    let queue = [], pendingNew = [], lanes = [], bubbles = [];
    let db = null, userId = null, firstLoad = true, selColor = "#f5c96a";

    // Lanes sit in page coordinates, around the Santa flight path in the hero.
    function buildLanes() {
      const sl = document.getElementById("santaLane");
      const r = sl ? sl.getBoundingClientRect() : null;
      const docTop = r ? r.top + window.scrollY : TOP;
      const top = Math.max(docTop - 50, 0);
      const bottom = r ? docTop + r.height + 50 : top + BAND * 2;
      const usable = Math.max(bottom - top, BAND);
      const n = Math.max(1, Math.floor(usable / BAND));
      const step = usable / n;
      lanes = [];
      for (let i = 0; i < n; i++) lanes.push({ y: top + i * step, last: null });
    }
    buildLanes();
    window.addEventListener("resize", buildLanes);

    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    }

    function makeBubble(w) {
      const el = document.createElement("div");
      el.className = "flying-wish";
      const card = document.createElement("div");
      card.className = "wish-bubble";
      const body = document.createElement("span");
      body.className = "wish-body";
      const who = document.createElement("span");
      who.className = "who";
      who.textContent = w.name;
      const txt = document.createElement("span");
      txt.className = "txt";
      txt.style.color = w.color;
      txt.textContent = "\u201C" + w.text + "\u201D";
      body.append(who, txt);
      card.append(body);
      el.appendChild(card);
      return el;
    }

    function trySpawn(w) {
      const vw = window.innerWidth;
      const free = [];
      lanes.forEach((l, i) => {
        if (!l.last || l.last.x + l.last.w <= vw - GAP) free.push(i);
      });
      if (!free.length) return false;
      const li = free[Math.floor(Math.random() * free.length)];
      const el = makeBubble(w);
      sky.appendChild(el);
      const b = {
        el, w: el.firstChild.offsetWidth, x: vw + 4,
        y0: lanes[li].y, phase: Math.random() * Math.PI * 2
      };
      el.style.transform = `translate3d(${b.x}px, ${b.y0}px, 0)`;
      lanes[li].last = b;
      bubbles.push(b);
      return true;
    }

    let lastT = performance.now();
    function frame(now) {
      const dt = Math.min(0.06, (now - lastT) / 1000);
      const sy = window.scrollY;
      lastT = now;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x -= SPEED * dt;
        const y = b.y0 - sy + Math.sin(now / 1200 + b.phase) * 4;
        b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        if (b.x + b.w < -30) {
          b.el.remove();
          bubbles.splice(i, 1);
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // New wishes go first; otherwise cycle through all wishes.
    function tick() {
      if (document.hidden || !wishes.size) return;
      // Only fly while Santa's flight path is visible on screen.
      const sl = document.getElementById("santaLane");
      if (sl) {
        const sr = sl.getBoundingClientRect();
        if (sr.bottom < 0 || sr.top > window.innerHeight) return;
      }
      const fromNew = pendingNew.length > 0;
      if (!fromNew && !queue.length) queue = shuffle(Array.from(wishes.keys()));
      const list = fromNew ? pendingNew : queue;
      const item = list[0];
      const w = item && wishes.get(item.id || item);
      if (!w) { list.shift(); return; }
      if (trySpawn(w)) list.shift();
    }
    setInterval(tick, 1100);

    function toItem(id, data) {
      const d = data || {};
      const c = typeof d.color === "string" && /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : "#f5c96a";
      return {
        id,
        name: String(d.name || "Anggota").slice(0, 30),
        text: String(d.text || "").slice(0, 140),
        color: c
      };
    }

    function markSwatch() {
      swatches.forEach(s => s.setAttribute("aria-pressed", String(s.dataset.c === selColor)));
    }
    swatches.forEach(s => s.addEventListener("click", () => { selColor = s.dataset.c; markSwatch(); }));
    markSwatch();

    function setFormEnabled(on) {
      wSubmit.disabled = !on;
      wName.disabled = !on;
      wText.disabled = !on;
    }

    function renderList() {
      const list = document.getElementById("wishList");
      const countEl = document.getElementById("wishListCount");
      if (!list) return;
      list.textContent = "";
      const items = Array.from(wishes.values());
      items.forEach((w) => {
        const card = document.createElement("div");
        card.className = "wish-item";
        card.style.borderLeftColor = w.color;
        const who = document.createElement("div");
        who.className = "who";
        who.textContent = w.name;
        const txt = document.createElement("div");
        txt.className = "txt";
        txt.textContent = "\u201C" + w.text + "\u201D";
        card.append(who, txt);
        list.appendChild(card);
      });
      if (countEl) countEl.textContent = items.length ? items.length + " harapan dari grup" : "Belum ada harapan.";
    }

    function onSnapshot(snap) {
      const docs = snap && snap.docs ? snap.docs : [];
      const seen = new Set();
      docs.forEach(d => {
        const item = toItem(d.id, d.data());
        if (!item.text) return;
        seen.add(item.id);
        const isNew = !wishes.has(item.id);
        wishes.set(item.id, item);
        if (isNew && !firstLoad) pendingNew.push(item);
      });
      for (const id of Array.from(wishes.keys())) {
        if (!seen.has(id)) wishes.delete(id);
      }
      firstLoad = false;
      wNote.textContent = wishes.size
        ? wishes.size + " harapan sudah terkirim dari anggota grup."
        : "Belum ada harapan. Jadilah yang pertama!";
      renderList();
    }

    wForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!db || !userId) { wStatus.textContent = "Kamu belum bisa mengirim harapan. Pastikan sudah masuk dengan akun."; return; }
      const name = wName.value.trim().slice(0, 30);
      const text = wText.value.trim().slice(0, 140);
      if (!name || !text) {
        wStatus.textContent = "Isi nama dan harapanmu terlebih dahulu.";
        return;
      }
      wSubmit.disabled = true;
      wStatus.textContent = "Mengirim harapanmu…";
      try {
        const wid = "w_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        await db.doc("wishes/" + wid).set({
          authorId: userId, name, text, color: selColor, createdAt: Date.now()
        });
        const item = { id: wid, name, text, color: selColor };
        wishes.set(wid, item);
        pendingNew.unshift(item);
        renderList();
        wStatus.textContent = "Harapanmu sudah terbang ke langit!";
        wName.value = "";
        wText.value = "";
      } catch (err) {
        const code = err && err.code;
        wStatus.textContent = (code === "not_granted" || code === "revoked" || code === "capability_disabled")
          ? "Akunmu belum punya izin menulis. Minta izin Contributor dari pemilik halaman."
          : code === "quota_exceeded"
            ? "Papan harapan sudah penuh."
            : "Gagal mengirim. Silakan coba lagi.";
      } finally {
        wSubmit.disabled = false;
      }
    });

    async function init() {
      const claude = window.claude;
      if (!claude || typeof claude.use !== "function") {
        wNote.textContent = "Papan harapan belum tersedia di sini.";
        setFormEnabled(false);
        return;
      }
      try {
        db = await claude.use("db");
        const user = await claude.use("user");
        userId = user ? await user.id() : null;
      } catch (e) {
        db = null;
      }
      if (!db) {
        wNote.textContent = "Masuk dengan akun untuk melihat dan mengirim harapan.";
        setFormEnabled(false);
        return;
      }
      let canWrite = null;
      try {
        const u = await claude.use("user");
        canWrite = u ? await u.can("data.write") : null;
      } catch (e) { canWrite = null; }
      if (canWrite === false) {
        wStatus.textContent = "Akunmu hanya bisa melihat harapan. Minta izin Contributor dari pemilik halaman untuk ikut menulis.";
        setFormEnabled(false);
      } else {
        setFormEnabled(!!userId);
      }
      db.collection("wishes").onSnapshot(onSnapshot, () => {
        wNote.textContent = "Papan harapan tidak bisa dimuat. Coba muat ulang halaman.";
      });
    }
    init();
  })();

  /* ---------- Snow pile glitter on tree area ---------- */
  const heroScene = document.getElementById("heroScene");
  if (!reduceMotion) {
    setInterval(() => {
      const r = heroScene.getBoundingClientRect();
      if (r.width === 0) return;
      const sx = r.left + r.width * (0.3 + Math.random() * 0.4);
      const sy = r.top + r.height * (0.45 + Math.random() * 0.35);
      fireBurst(sx, sy, 2, ["#ffffff", "#fff6d8"]);
    }, 500);
  }
})();
