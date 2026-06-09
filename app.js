const exercises = [
  {
    id: "box",
    name: "Stabiler Rahmen",
    description: "Gleichmaessig stabilisieren, gut bei innerer Unruhe.",
    pattern: [
      { label: "Einatmen", kind: "inhale", seconds: 4, cue: "Atme ruhig durch die Nase ein." },
      { label: "Halten", kind: "hold", seconds: 4, cue: "Halte weich, ohne Druck." },
      { label: "Ausatmen", kind: "exhale", seconds: 4, cue: "Lass die Luft langsam gehen." },
      { label: "Pause", kind: "pause", seconds: 4, cue: "Bleib gelassen in der Pause." },
    ],
    focus: "stabil",
  },
  {
    id: "coherent",
    name: "Kohärentes Atmen",
    description: "Sanfter Rhythmus fuer Balance und Herzruhe.",
    pattern: [
      { label: "Einatmen", kind: "inhale", seconds: 5, cue: "Atme langsam und gleichmaessig ein." },
      { label: "Ausatmen", kind: "exhale", seconds: 5, cue: "Atme lang und weich aus." },
    ],
    focus: "ruhig",
  },
  {
    id: "flow46",
    name: "Langes Ausatmen",
    description: "Weich fliessend regulieren, ohne Pause dazwischen.",
    pattern: [
      { label: "Einatmen", kind: "inhale", seconds: 4, cue: "Atme weich ein, ohne zu ziehen." },
      { label: "Ausatmen", kind: "exhale", seconds: 6, cue: "Lass den Atem laenger und ruhiger ausstroemen." },
    ],
    focus: "fliessend",
  },
  {
    id: "relief",
    name: "Abendruhe",
    description: "Runterfahren am Abend oder nach Stressmomenten.",
    pattern: [
      { label: "Einatmen", kind: "inhale", seconds: 4, cue: "Einatmen, Schultern locker lassen." },
      { label: "Ausatmen", kind: "exhale", seconds: 6, cue: "Atme langsam aus, Kiefer weich." },
      { label: "Halten", kind: "pause", seconds: 8, cue: "Halte weich nach dem Ausatmen, nur so weit es angenehm bleibt." },
    ],
    focus: "tief",
  },
  {
    id: "starry-evening",
    name: "Sternenabend",
    description: "Ruhig sammeln: einatmen, halten, laenger ausatmen.",
    pattern: [
      { label: "Einatmen", kind: "inhale", seconds: 4, cue: "Atme ruhig ein, als wuerde der Abend weiter werden." },
      { label: "Halten", kind: "hold", seconds: 4, cue: "Halte weich und gelassen." },
      { label: "Ausatmen", kind: "exhale", seconds: 6, cue: "Atme langsam aus und lass den Tag sinken." },
    ],
    focus: "abend",
  },
  {
    id: "reset",
    name: "Physiologischer Seufzer",
    description: "Kurz entladen: zweimal ein, lang aus.",
    pattern: [
      { label: "Einatmen", kind: "inhale", seconds: 2, cue: "Atme ein." },
      { label: "Nachatmen", kind: "inhale", seconds: 1, cue: "Nimm einen kleinen zweiten Atemzug dazu." },
      { label: "Ausatmen", kind: "exhale", seconds: 6, cue: "Seufze lang aus." },
    ],
    focus: "frei",
  },
];

function readSavedTimerRingSetting() {
  try {
    return localStorage.getItem("atemraum-timer-ring-on") === "true";
  } catch {
    return false;
  }
}

function saveTimerRingSetting(value) {
  try {
    localStorage.setItem("atemraum-timer-ring-on", String(value));
  } catch {
    // The app still works when local file storage is unavailable.
  }
}

function readSavedAudioMode() {
  try {
    const saved = localStorage.getItem("atemraum-audio-mode") || "off";
    return ["off", "tones", "ticks", "voice"].includes(saved) ? saved : "off";
  } catch {
    return "off";
  }
}

function saveAudioMode(value) {
  try {
    localStorage.setItem("atemraum-audio-mode", value);
  } catch {
    // The app still works when local file storage is unavailable.
  }
}

function readSavedVolume() {
  try {
    const saved = Number(localStorage.getItem("atemraum-volume"));
    return Number.isFinite(saved) ? Math.min(100, Math.max(0, saved)) : 60;
  } catch {
    return 60;
  }
}

function saveVolume(value) {
  try {
    localStorage.setItem("atemraum-volume", String(value));
  } catch {
    // The app still works when local file storage is unavailable.
  }
}

const state = {
  exerciseId: "box",
  durationSetting: 3,
  tempoLevel: 2,
  isRunning: false,
  isPreparing: false,
  hasBreathingStarted: false,
  audioMode: readSavedAudioMode(),
  volume: readSavedVolume(),
  timerRingOn: readSavedTimerRingSetting(),
  prepSeconds: 3,
  prepStartedAt: 0,
  prepElapsedBeforePause: 0,
  startedAt: 0,
  elapsedBeforePause: 0,
  completedBreaths: 0,
  completedCycles: 0,
  lastPhaseIndex: -1,
  lastPhaseRemaining: 0,
  lastPhaseCount: "0",
  lastTickSecond: -1,
  rafId: null,
  audioContext: null,
};

const els = {
  exerciseList: document.querySelector("#exercise-list"),
  cycleSummary: document.querySelector("#cycle-summary"),
  duration: document.querySelector("#duration"),
  durationLabel: document.querySelector("#duration-label"),
  tempo: document.querySelector("#tempo"),
  tempoLabel: document.querySelector("#tempo-label"),
  totalTime: document.querySelector("#total-time"),
  elapsedTime: document.querySelector("#elapsed-time"),
  progressFill: document.querySelector("#progress-fill"),
  phaseLabel: document.querySelector("#phase-label"),
  phaseCount: document.querySelector("#phase-count"),
  guidanceText: document.querySelector("#guidance-text"),
  breathRing: document.querySelector("#breath-ring"),
  breathStage: document.querySelector(".breath-stage"),
  startPause: document.querySelector("#start-pause"),
  startPauseIcon: document.querySelector("#start-pause-icon"),
  startPauseLabel: document.querySelector("#start-pause-label"),
  reset: document.querySelector("#reset"),
  volume: document.querySelector("#volume"),
  volumeLabel: document.querySelector("#volume-label"),
  timerRingToggle: document.querySelector("#timer-ring-toggle"),
  timerRingLabel: document.querySelector("#timer-ring-label"),
  audioLabel: document.querySelector("#audio-label"),
  audioButtons: document.querySelectorAll("[data-audio-mode]"),
  breathCount: document.querySelector("#breath-count"),
  completedLabel: document.querySelector("#completed-label"),
  focusState: document.querySelector("#focus-state"),
};

function currentExercise() {
  return exercises.find((exercise) => exercise.id === state.exerciseId);
}

function totalSeconds() {
  if (state.durationSetting === 11) {
    return Infinity;
  }
  return state.durationSetting * 60;
}

function tempoMultiplier() {
  const multipliers = {
    1: 1,
    2: 1.15,
    3: 1.5,
  };
  return multipliers[state.tempoLevel] || 1;
}

function phaseSeconds(phase) {
  return phase.seconds * tempoMultiplier();
}

function patternSeconds(exercise = currentExercise()) {
  return exercise.pattern.reduce((sum, phase) => sum + phaseSeconds(phase), 0);
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const rest = String(safeSeconds % 60).padStart(2, "0");
  return `${minutes}:${rest}`;
}

function renderExercises() {
  els.exerciseList.innerHTML = "";
  exercises.forEach((exercise) => {
    const button = document.createElement("button");
    button.className = "exercise-card";
    button.type = "button";
    button.setAttribute("aria-pressed", String(exercise.id === state.exerciseId));
    button.innerHTML = `<strong>${exercise.name}</strong><span>${exercise.description}</span>`;
    button.addEventListener("click", () => {
      state.exerciseId = exercise.id;
      stopSession();
      resetSession();
      renderAll();
    });
    els.exerciseList.append(button);
  });
}

function renderExerciseMeta() {
  const exercise = currentExercise();
  els.cycleSummary.textContent = exercise.pattern.map((phase) => Math.round(phaseSeconds(phase))).join(" - ");
  els.focusState.textContent = exercise.focus;
}

function renderDuration() {
  if (state.durationSetting === 11) {
    els.durationLabel.textContent = "endlos";
    els.totalTime.textContent = "∞";
  } else {
    els.durationLabel.textContent = `${state.durationSetting} Min.`;
    els.totalTime.textContent = formatTime(totalSeconds());
  }
  els.duration.value = String(state.durationSetting);
}

function renderTempo() {
  const labels = {
    1: "1 normal",
    2: "2 ruhig",
    3: "3 sehr ruhig",
  };
  els.tempoLabel.textContent = labels[state.tempoLevel] || "1 normal";
  els.tempo.value = String(state.tempoLevel);
}

function setPhase(phase, remaining) {
  els.phaseLabel.textContent = phase ? phase.label : "Bereit";
  els.phaseCount.textContent = phase ? getPhaseCount(phase, remaining) : "0";
  els.guidanceText.textContent = phase ? phase.cue : "Wähle eine Übung und starte, wenn du bereit bist.";
  els.breathRing.classList.remove("inhale", "hold", "exhale", "pause");
  if (phase) {
    els.breathRing.classList.add(phase.kind);
  }
}

function setPreparation(remaining) {
  els.phaseLabel.textContent = "Bereit machen";
  els.phaseCount.textContent = String(Math.max(1, Math.ceil(remaining)));
  els.guidanceText.textContent = "Richte dich bequem ein. Die Atmung beginnt gleich.";
  els.breathRing.classList.remove("inhale", "hold", "exhale", "pause");
  setPhaseProgress(null, 0);
}

function getPhaseCount(phase, remaining) {
  if (phase.kind === "hold" || phase.kind === "pause") {
    return "0";
  }

  const adjustedSeconds = phaseSeconds(phase);
  const steps = Math.max(1, Math.round(adjustedSeconds));

  if (phase.kind === "inhale") {
    const elapsedRatio = (adjustedSeconds - remaining) / adjustedSeconds;
    return String(Math.min(steps, Math.max(1, Math.floor(elapsedRatio * steps) + 1)));
  }

  const remainingRatio = remaining / adjustedSeconds;
  return String(Math.min(steps, Math.max(1, Math.ceil(remainingRatio * steps))));
}

function setPhaseProgress(phase, remaining) {
  if (!phase) {
    els.breathRing.style.setProperty("--phase-progress", "0%");
    return;
  }
  const adjustedSeconds = phaseSeconds(phase);
  const elapsedInPhase = adjustedSeconds - remaining;
  const progress = Math.min(100, Math.max(0, (elapsedInPhase / adjustedSeconds) * 100));
  els.breathRing.style.setProperty("--phase-progress", `${progress}%`);
}

function renderProgress(elapsed) {
  const sessionSeconds = totalSeconds();
  const isEndless = !Number.isFinite(sessionSeconds);
  const cappedElapsed = isEndless ? elapsed : Math.min(elapsed, sessionSeconds);
  const progress = isEndless
    ? ((elapsed % patternSeconds()) / patternSeconds()) * 100
    : (cappedElapsed / sessionSeconds) * 100;
  els.elapsedTime.textContent = formatTime(cappedElapsed);
  els.progressFill.style.width = `${progress}%`;
  els.breathCount.textContent = String(state.completedBreaths);
  els.completedLabel.textContent = `${state.completedCycles} Runden`;
}

function renderControls() {
  els.startPauseIcon.textContent = state.isRunning ? "Ⅱ" : "▶";
  els.startPauseLabel.textContent = state.isRunning ? "Pause" : "Start";
  els.volume.value = String(state.volume);
  els.volumeLabel.textContent = `${state.volume}%`;
  if (els.timerRingToggle && els.timerRingLabel) {
    els.timerRingToggle.checked = state.timerRingOn;
    els.timerRingLabel.textContent = state.timerRingOn ? "mit Umlaufuhr" : "ohne Umlaufuhr";
    els.breathRing.classList.toggle("timer-ring-on", state.timerRingOn);
  }
  renderAudioMode();
}

function renderAudioMode() {
  const labels = {
    off: "aus",
    tones: "Töne",
    ticks: "Takt",
    voice: "Stimme",
  };
  els.audioLabel.textContent = labels[state.audioMode] || "aus";
  els.audioButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.audioMode === state.audioMode));
  });
}

function renderAll() {
  renderExercises();
  renderExerciseMeta();
  renderDuration();
  renderTempo();
  renderControls();
  renderProgress(state.elapsedBeforePause / 1000);
}

function beep(frequency = 392, duration = 0.08, intensity = 1) {
  if (state.volume <= 0) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  state.audioContext ||= new AudioContext();
  const oscillator = state.audioContext.createOscillator();
  const gain = state.audioContext.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "sine";
  const volume = Math.max(0.0001, (state.volume / 100) * 0.34 * intensity);
  gain.gain.setValueAtTime(0.0001, state.audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(volume, state.audioContext.currentTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, state.audioContext.currentTime + duration);
  oscillator.connect(gain).connect(state.audioContext.destination);
  oscillator.start();
  oscillator.stop(state.audioContext.currentTime + duration);
}

function speak(text) {
  if (state.audioMode !== "voice" || !("speechSynthesis" in window)) return;
  if (state.volume <= 0) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "de-DE";
  utterance.rate = 0.78;
  utterance.pitch = 0.82;
  utterance.volume = state.volume / 100;
  window.speechSynthesis.speak(utterance);
}

function playPhaseCue(phase) {
  if (state.audioMode === "tones") {
    if (phase.kind === "inhale") beep(392, 0.1);
    if (phase.kind === "exhale") beep(294, 0.12);
    if (phase.kind === "hold") beep(330, 0.08);
    if (phase.kind === "pause") beep(262, 0.08);
  }

  if (state.audioMode === "voice") {
    speak(phase.label);
  }
}

function phaseTickFrequency(phase) {
  const frequencies = {
    inhale: 392,
    hold: 349,
    exhale: 294,
    pause: 262,
  };
  return frequencies[phase.kind] || 330;
}

function playPhaseTick(phase) {
  if (state.audioMode !== "ticks") return;
  beep(phaseTickFrequency(phase), 0.05, 0.5);
}

function getSessionPosition(elapsedSeconds) {
  const exercise = currentExercise();
  const cycleLength = patternSeconds(exercise);
  const cycleIndex = Math.floor(elapsedSeconds / cycleLength);
  let cursor = elapsedSeconds % cycleLength;

  for (let index = 0; index < exercise.pattern.length; index += 1) {
    const phase = exercise.pattern[index];
    const adjustedSeconds = phaseSeconds(phase);
    if (cursor < adjustedSeconds) {
      return {
        phase,
        phaseIndex: index,
        remaining: adjustedSeconds - cursor,
        cycleIndex,
      };
    }
    cursor -= adjustedSeconds;
  }

  return {
    phase: exercise.pattern[0],
    phaseIndex: 0,
    remaining: phaseSeconds(exercise.pattern[0]),
    cycleIndex,
  };
}

function tick() {
  const elapsedMs = state.elapsedBeforePause + performance.now() - state.startedAt;
  const elapsedSeconds = elapsedMs / 1000;

  if (Number.isFinite(totalSeconds()) && elapsedSeconds >= totalSeconds()) {
    state.elapsedBeforePause = totalSeconds() * 1000;
    state.isRunning = false;
    setPhase(null, 0);
    setPhaseProgress(null, 0);
    renderProgress(totalSeconds());
    renderControls();
    if (state.audioMode === "tones" || state.audioMode === "ticks") {
      beep(523, 0.16);
    }
    return;
  }

  const position = getSessionPosition(elapsedSeconds);
  const phaseCount = getPhaseCount(position.phase, position.remaining);
  const tickSecond = Math.floor(elapsedSeconds);
  setPhaseProgress(position.phase, position.remaining);
  if (
    position.phaseIndex !== state.lastPhaseIndex ||
    Math.ceil(position.remaining) !== state.lastPhaseRemaining ||
    phaseCount !== state.lastPhaseCount
  ) {
    setPhase(position.phase, position.remaining);
    state.lastPhaseRemaining = Math.ceil(position.remaining);
    state.lastPhaseCount = phaseCount;
  }

  if (position.phaseIndex !== state.lastPhaseIndex) {
    state.lastPhaseIndex = position.phaseIndex;
    playPhaseCue(position.phase);
  }

  if (tickSecond !== state.lastTickSecond) {
    state.lastTickSecond = tickSecond;
    playPhaseTick(position.phase);
  }

  const exercise = currentExercise();
  const completedBreaths = Math.floor((elapsedSeconds + 0.2) / patternSeconds(exercise));
  state.completedCycles = completedBreaths;
  state.completedBreaths = completedBreaths * exercise.pattern.filter((phase) => phase.kind === "inhale").length;
  renderProgress(elapsedSeconds);
  state.rafId = requestAnimationFrame(tick);
}

function preparationTick() {
  const elapsedMs = state.prepElapsedBeforePause + performance.now() - state.prepStartedAt;
  const elapsedSeconds = elapsedMs / 1000;

  if (elapsedSeconds >= state.prepSeconds) {
    state.isPreparing = false;
    state.hasBreathingStarted = true;
    state.prepElapsedBeforePause = 0;
    state.startedAt = performance.now();
    state.lastPhaseIndex = -1;
    state.lastPhaseRemaining = 0;
    state.lastPhaseCount = "0";
    state.lastTickSecond = -1;
    tick();
    return;
  }

  const prepTickSecond = Math.floor(elapsedSeconds);
  if (state.audioMode === "ticks" && prepTickSecond !== state.lastTickSecond) {
    state.lastTickSecond = prepTickSecond;
    beep(330, 0.05, 0.42);
  }

  setPreparation(state.prepSeconds - elapsedSeconds);
  renderProgress(0);
  state.rafId = requestAnimationFrame(preparationTick);
}

function startSession() {
  state.isRunning = true;
  if (state.audioContext?.state === "suspended") {
    state.audioContext.resume();
  }
  renderControls();

  if (!state.hasBreathingStarted) {
    state.isPreparing = true;
    state.prepStartedAt = performance.now();
    preparationTick();
    return;
  }

  state.startedAt = performance.now();
  tick();
}

function pauseSession() {
  if (state.isPreparing) {
    state.prepElapsedBeforePause += performance.now() - state.prepStartedAt;
  } else {
    state.elapsedBeforePause += performance.now() - state.startedAt;
  }
  state.isRunning = false;
  if (state.rafId) cancelAnimationFrame(state.rafId);
  renderControls();
}

function stopSession() {
  if (state.rafId) cancelAnimationFrame(state.rafId);
  state.isRunning = false;
}

function resetSession() {
  state.elapsedBeforePause = 0;
  state.prepElapsedBeforePause = 0;
  state.isPreparing = false;
  state.hasBreathingStarted = false;
  state.completedBreaths = 0;
  state.completedCycles = 0;
  state.lastPhaseIndex = -1;
  state.lastPhaseRemaining = 0;
  state.lastPhaseCount = "0";
  state.lastTickSecond = -1;
  setPhase(null, 0);
  setPhaseProgress(null, 0);
  renderProgress(0);
  renderControls();
}

els.startPause.addEventListener("click", () => {
  if (state.isRunning) {
    pauseSession();
  } else {
    startSession();
  }
});

els.reset.addEventListener("click", () => {
  stopSession();
  resetSession();
});

els.duration.addEventListener("input", (event) => {
  state.durationSetting = Number(event.target.value);
  stopSession();
  resetSession();
  renderAll();
});

els.tempo.addEventListener("input", (event) => {
  state.tempoLevel = Number(event.target.value);
  stopSession();
  resetSession();
  renderAll();
});

els.volume.addEventListener("input", (event) => {
  state.volume = Number(event.target.value);
  saveVolume(state.volume);
  renderControls();
});

els.audioButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.audioMode = button.dataset.audioMode;
    saveAudioMode(state.audioMode);
    if (state.audioMode === "voice" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    renderControls();
  });
});

if (els.timerRingToggle) {
  els.timerRingToggle.addEventListener("change", (event) => {
    state.timerRingOn = event.target.checked;
    saveTimerRingSetting(state.timerRingOn);
    renderControls();
  });
}

renderAll();
