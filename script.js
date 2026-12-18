(() => {
  "use strict";

  const DEFAULT_MINUTES = 90;
  const MINUTE = 60 * 1000;
  const DEFAULT_MS = DEFAULT_MINUTES * MINUTE;
  const MAX_MS = 999 * MINUTE;
  const WARNING_MS = 5 * MINUTE; // digits turn red in the last 5 minutes
  const IDLE_MS = 3000; // hide controls after 3s without input while running
  const STORAGE_KEY = "countdown-90:state";
  const THEME_KEY = "countdown-90:theme";

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const body = document.body;
  const digitsEl = $("digits");
  const ghostEl = $("ghost");
  const statusEl = $("status");
  const toggleBtn = $("toggle");
  const toggleLabel = $("toggle-label");
  const minusBtn = $("minus");
  const plusBtn = $("plus");
  const resetBtn = $("reset");
  const fullscreenBtn = $("fullscreen");
  const themeBtn = $("theme-toggle");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  // When paused, `remaining` holds the time left. When running, `endAt` is the
  // wall-clock deadline, so the countdown never drifts and survives tab throttling.
  let remaining = DEFAULT_MS;
  let endAt = 0;
  let running = false;
  let finished = false;
  let started = false; // true once started, until the next reset
  let tickTimer = 0;
  let idleTimer = 0;
  let shownText = "";

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const timeLeft = () => (running ? Math.max(0, endAt - Date.now()) : remaining);

  function format(ms) {
    const totalSeconds = Math.ceil(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  // One span per character, so a theme can give every digit the same width.
  function setDigits(text) {
    if (digitsEl.children.length !== text.length) {
      digitsEl.textContent = "";
      for (let i = 0; i < text.length; i++) digitsEl.appendChild(document.createElement("span"));
    }
    for (let i = 0; i < text.length; i++) {
      const span = digitsEl.children[i];
      if (span.textContent !== text[i]) {
        span.textContent = text[i];
        span.className = text[i] === ":" ? "colon" : "digit";
      }
    }
  }

  function render() {
    const ms = timeLeft();
    const text = format(ms);
    if (shownText !== text) {
      shownText = text;
      setDigits(text);
      ghostEl.textContent = text.replace(/\d/g, "8");
    }

    body.classList.toggle("is-running", running);
    body.classList.toggle("is-finished", finished);
    body.classList.toggle("is-warning", ms > 0 && ms <= WARNING_MS);

    let status = "";
    if (finished) status = "Waktu habis!";
    else if (!running && started && ms > 0) status = "Dijeda";
    if (statusEl.textContent !== status) statusEl.textContent = status;

    toggleLabel.textContent = running ? "Jeda" : (status === "Dijeda" ? "Lanjut" : "Mulai");
    toggleBtn.disabled = ms <= 0;
    minusBtn.disabled = ms <= 0;
    plusBtn.disabled = ms >= MAX_MS;
    document.title = (running || status ? text + " · " : "") + "Countdown " + DEFAULT_MINUTES + " Menit";
  }

  function schedule() {
    clearTimeout(tickTimer);
    if (!running) return;
    const ms = endAt - Date.now();
    if (ms <= 0) {
      finish();
      return;
    }
    render();
    // Wake up right after the displayed second changes.
    tickTimer = setTimeout(schedule, (ms % 1000 || 1000) + 10);
  }

  function start() {
    if (running || remaining <= 0) return;
    unlockAudio();
    finished = false;
    started = true;
    running = true;
    endAt = Date.now() + remaining;
    save();
    schedule();
    keepScreenOn();
    poke();
  }

  function pause() {
    if (!running) return;
    remaining = Math.max(0, endAt - Date.now());
    running = false;
    clearTimeout(tickTimer);
    save();
    render();
    releaseScreen();
    poke();
  }

  function finish() {
    clearTimeout(tickTimer);
    running = false;
    finished = true;
    remaining = 0;
    save();
    render();
    releaseScreen();
    poke();
    beep();
  }

  function reset() {
    clearTimeout(tickTimer);
    running = false;
    finished = false;
    started = false;
    remaining = DEFAULT_MS;
    save();
    render();
    releaseScreen();
    poke();
  }

  function adjust(deltaMs) {
    const next = clamp(timeLeft() + deltaMs, 0, MAX_MS);
    finished = false;
    if (running) {
      if (next <= 0) {
        finish();
        return;
      }
      endAt = Date.now() + next;
      save();
      schedule();
    } else {
      remaining = next;
      save();
      render();
    }
  }

  /* ---------- Persistence (survives an accidental refresh) ---------- */

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ remaining, endAt, running, finished, started }));
    } catch (_) { /* storage unavailable: ignore */ }
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!s || typeof s.remaining !== "number") return;
      started = Boolean(s.started);
      if (s.running && typeof s.endAt === "number") {
        if (s.endAt > Date.now()) {
          running = true;
          endAt = s.endAt;
        } else {
          finished = true;
          remaining = 0;
        }
      } else {
        remaining = clamp(s.remaining, 0, MAX_MS);
        finished = Boolean(s.finished) && remaining === 0;
      }
    } catch (_) { /* corrupt or unavailable: start fresh */ }
  }

  /* ---------- Sound when time is up ---------- */

  let audioCtx = null;

  function unlockAudio() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
    } catch (_) { /* no audio */ }
  }

  function beep() {
    if (!audioCtx) return;
    const t0 = audioCtx.currentTime + 0.05;
    for (let i = 0; i < 3; i++) {
      const t = t0 + i * 0.55;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    }
  }

  /* ---------- Keep the screen awake while counting ---------- */

  let wakeLock = null;

  async function keepScreenOn() {
    if (!("wakeLock" in navigator) || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } catch (_) { /* not allowed: ignore */ }
  }

  function releaseScreen() {
    if (wakeLock) wakeLock.release().catch(() => {});
    wakeLock = null;
  }

  /* ---------- Theme (space / kids) ---------- */

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const other = theme === "kids" ? "Space" : "Kids";
    themeBtn.title = "Ganti ke tema " + other + " (T)";
    themeBtn.setAttribute("aria-label", "Ganti ke tema " + other);
    if (themeColorMeta) themeColorMeta.content = theme === "kids" ? "#fffdf8" : "#0a2a5c";
  }

  function toggleTheme() {
    const theme = root.getAttribute("data-theme") === "kids" ? "space" : "kids";
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_) { /* storage unavailable: ignore */ }
  }

  applyTheme(root.getAttribute("data-theme") === "kids" ? "kids" : "space");

  /* ---------- Fullscreen ---------- */

  const canFullscreen = Boolean(root.requestFullscreen || root.webkitRequestFullscreen);
  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;

  function toggleFullscreen() {
    if (!canFullscreen) return;
    if (fullscreenElement()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const p = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      if (p && p.catch) p.catch(() => {});
    }
  }

  function syncFullscreen() {
    const on = Boolean(fullscreenElement());
    body.classList.toggle("is-fullscreen", on);
    fullscreenBtn.setAttribute("aria-label", on ? "Keluar layar penuh" : "Layar penuh");
    fullscreenBtn.title = on ? "Keluar layar penuh (F)" : "Layar penuh (F)";
  }

  if (!canFullscreen) fullscreenBtn.hidden = true;
  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("webkitfullscreenchange", syncFullscreen);

  /* ---------- Auto-hide controls while running ---------- */

  function poke() {
    body.classList.remove("is-idle");
    clearTimeout(idleTimer);
    if (running) idleTimer = setTimeout(() => body.classList.add("is-idle"), IDLE_MS);
  }

  ["pointermove", "pointerdown", "keydown", "touchstart"].forEach((type) =>
    document.addEventListener(type, poke, { passive: true })
  );

  /* ---------- Wiring ---------- */

  toggleBtn.addEventListener("click", () => (running ? pause() : start()));
  minusBtn.addEventListener("click", () => adjust(-MINUTE));
  plusBtn.addEventListener("click", () => adjust(MINUTE));
  resetBtn.addEventListener("click", reset);
  fullscreenBtn.addEventListener("click", toggleFullscreen);
  themeBtn.addEventListener("click", toggleTheme);

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // Let a focused button handle its own Space/Enter press.
    if ((e.key === " " || e.key === "Enter") && e.target.closest("button")) return;

    switch (e.key) {
      case " ":
        e.preventDefault();
        running ? pause() : start();
        break;
      case "ArrowUp":
      case "+":
      case "=":
        e.preventDefault();
        adjust(MINUTE);
        break;
      case "ArrowDown":
      case "-":
      case "_":
        e.preventDefault();
        adjust(-MINUTE);
        break;
      case "r":
      case "R":
        reset();
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
      case "t":
      case "T":
        toggleTheme();
        break;
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (running) {
      keepScreenOn();
      schedule();
    } else {
      render();
    }
  });

  load();
  if (running) {
    schedule();
    keepScreenOn();
    poke();
  } else {
    render();
  }
})();
