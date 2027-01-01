import { Effects } from "./app/effects";
import { levels } from "./bot/protocol";
import { Session } from "./app/session";
import { Bot } from "./bot/client";
import { BoardView } from "./scene/board";
import { initial, remaining, square } from "./game/state";
import { schedule } from "./game/schedule";
import { id } from "./ui/i18n/id";
import { en } from "./ui/i18n/en";
import {
  brand,
  difficulties,
  button,
  languages,
  result,
  lessonFooter,
} from "./ui/screens";
import { read, save } from "./ui/preferences";
import { BoardControls } from "./ui/board";
import "./ui/styles.css";

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML =
  '<header></header><section class="stage"><div class="board"></div></section><footer></footer><div class="sr" role="status" aria-live="polite" aria-atomic="true"></div><dialog></dialog>';
const header = app.querySelector("header")!;
const stage = app.querySelector<HTMLElement>(".stage")!;
const board = app.querySelector<HTMLElement>(".board")!;
const footer = app.querySelector("footer")!;
const dialog = app.querySelector("dialog")!;
const live = app.querySelector<HTMLElement>(".sr")!;
const catalogs = { id, en };
let lang: "id" | "en" = read("language") === "en" ? "en" : "id";
const effects = new Effects(read("muted") === "true");
const unlock = () => effects.unlock();
app.addEventListener("pointerdown", unlock, true);
app.addEventListener("keydown", unlock, true);
const sound = document.createElement("button");
sound.dataset.action = "sound";
app.append(sound);
const skip = document.createElement("button");
skip.dataset.action = "skip";
stage.append(skip);
let lastSequence: Session["sequence"];
let lastSelection: number | null = null;
const demo = initial(schedule(0));
let view: BoardView | undefined;
const film = document.createElement("button");
film.dataset.action = "film";
app.append(film);
let scene = -1;
function caption(n: number) {
  scene = n;
  const t = catalogs[lang];
  app.dataset.shot = String(n);
  film.textContent = n < 0 ? "↻" : "⏭";
  film.setAttribute("aria-label", n < 0 ? t.replayFilm : t.skipFilm);
  film.title = film.getAttribute("aria-label")!;
  const line = header.querySelector("p");
  if (line) line.textContent = t.story[n] ?? t.title;
}
const notice = document.createElement("div");
notice.className = "graphics";
stage.append(notice);
function connect() {
  try {
    view = new BoardView(stage, board);
    view.onChapter = caption;
    const canvas = stage.querySelector("canvas")!;
    canvas.addEventListener(
      "webglcontextlost",
      (e) => {
        e.preventDefault();
        view?.dispose();
        view = undefined;
        session.pause();
        render();
        canvas.addEventListener(
          "webglcontextrestored",
          () => {
            if (!view) {
              connect();
              render();
            }
          },
          { once: true },
        );
      },
      { once: true },
    );
  } catch {
    stage.querySelector("canvas")?.remove();
    view = undefined;
  }
}
connect();
const session = new Session(new Bot(), render);
const controls = new BoardControls(
  board,
  stage,
  {
    hit: (x, y) => {
      if (view) return view.hit(x, y);
      const el = document
        .elementFromPoint(x, y)
        ?.closest<HTMLElement>("[data-square]");
      return el?.dataset.square && !el.classList.contains("void")
        ? square(el.dataset.square)
        : null;
    },
  },
  session,
);
let contrast = read("contrast") === "true";
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let reduced = read("motion") === "true";
motion.addEventListener("change", render);
let hold: ReturnType<typeof setTimeout> | undefined;
let holding = false;
let firstVisit = read("opening") !== "seen";
let firstPlay = read("intro") !== "seen";
let showIntro = false;
function begin() {
  showIntro = firstPlay;
  if (firstPlay) {
    save("intro", "seen");
    firstPlay = false;
  }
  session.start();
}
let suppressClick = false;

function renderMatch() {
  const { phase, position: p } = session,
    t = catalogs[lang];
  if (!footer.querySelector(".status")) {
    header.innerHTML =
      '<div class="hud"><strong></strong><span></span><span></span><button data-action="pause">Ⅱ</button></div>';
    footer.innerHTML =
      '<div class="status"><strong></strong><span></span></div><div class="alert"></div><div class="hint"></div><div class="tools">' +
      button("preview", "") +
      button("threats", "") +
      "</div><small></small>";
  }
  const hud = header.querySelector(".hud")!.children;
  hud[0].textContent = "♟ " + t[session.difficulty];
  hud[1].innerHTML = t.round + " <b>" + p.round + "</b>";
  hud[2].innerHTML = t.tiles + " <b>" + remaining(p) + "</b>";
  hud[3].setAttribute("aria-label", t.pause);
  const { hint, alerts, prev } = controls.update(t);
  if (session.lesson) {
    hud[0].textContent =
      t.lesson + " " + (session.lesson === "open" ? 1 : 2) + "/2";
    (hud[2] as HTMLElement).hidden = true;
    (hud[3] as HTMLElement).hidden = phase === "explained";
    footer.innerHTML = lessonFooter(session, t);
    live.textContent = footer.querySelector("p")!.textContent!;
    if (phase === "explained")
      footer
        .querySelector<HTMLButtonElement>(".primary")
        ?.focus({ preventScroll: true });
    return;
  }
  const passes =
    phase === "resolving"
      ? session.recent.filter((e) => e.type === "pass")
      : [];
  const left = 3 - ((p.round - 1) % 3);
  const status = passes.length
    ? [...new Set(passes.map((e) => t.pass(t[e.side])))].join(" ")
    : p.turn === "white"
      ? t.you
      : t.thinking;
  const countdown = left === 1 ? t.critical : t.countdown(left);
  footer.querySelector("strong")!.textContent = status;
  const count = footer.querySelector(".status span")!;
  count.className = left === 1 ? "urgent" : "";
  count.textContent = countdown;
  footer.querySelector(".alert")!.textContent = alerts;
  const intro =
    showIntro && !session.history.length && session.selected === null;
  const hintEl = footer.querySelector(".hint")!;
  const quip =
    session.selected === null && !intro && session.reaction
      ? t.reactions[session.reaction]
      : null;
  hintEl.classList.toggle("quip", !!quip);
  hintEl.textContent = quip ?? (intro ? t.intro : hint);
  if (intro)
    hintEl.insertAdjacentHTML(
      "beforeend",
      '<button aria-label="' + t.dismiss + '" data-action="dismiss">×</button>',
    );
  footer.querySelector("small")!.textContent =
    (prev ? prev + " · " : "") + t.island + " #" + p.schedule.seed;
  for (const key of ["preview", "threats"] as const) {
    const b = footer.querySelector("[data-action=" + key + "]")!;
    b.textContent = t[key];
    b.setAttribute("aria-pressed", String(controls[key]));
  }
  const announcement = [
    status,
    countdown,
    alerts,
    quip ?? (intro ? t.intro : hint),
    prev,
  ]
    .filter(Boolean)
    .join(". ");
  if (live.textContent !== announcement) live.textContent = announcement;
}

function render() {
  const { phase, position: p } = session;
  const home = phase === "home",
    t = catalogs[lang];
  document.documentElement.lang = lang;
  app.dataset.phase = phase;
  app.classList.toggle("lesson", !!session.lesson);
  app.classList.toggle("home", home);
  app.classList.toggle("contrast", contrast);
  session.reducedMotion = reduced || motion.matches;
  board.hidden = home;
  film.hidden = !home || session.reducedMotion || !view;
  if (film.hidden) caption(-1);
  const flourish = home && firstVisit && !session.reducedMotion;
  app.classList.toggle("intro", flourish);
  const sequence = session.sequence;
  if (sequence && sequence !== lastSequence)
    effects.play(sequence, session.reducedMotion);
  if (session.selected !== null && lastSelection !== session.selected)
    effects.select();
  if (
    phase === "paused" ||
    phase === "home" ||
    (phase === "human" && !session.history.length && session.selected === null)
  )
    effects.stop();
  lastSequence = sequence;
  lastSelection = session.selected;
  app.classList.toggle("flat", !view);
  if (!view) {
    board.removeAttribute("style");
    board.dataset.edge = "0";
    delete stage.dataset.effect;
    notice.innerHTML =
      "<span>" + t.flat + "</span>" + button("restore", t.restore);
  }
  notice.hidden = !!view;
  const animate = session.reducedMotion || !view ? undefined : sequence;
  view?.show(
    home ? demo : p,
    home,
    session.reducedMotion,
    flourish,
    animate,
    phase === "human",
  );
  board.classList.toggle("moving", !!animate);
  board.classList.toggle("breaking", !!animate?.falling.size);
  skip.hidden = !animate?.decisive;
  skip.textContent = t.skip;
  sound.textContent = effects.muted ? "🔇" : "🔊";
  sound.setAttribute("aria-label", effects.muted ? t.unmute : t.mute);
  sound.setAttribute("aria-pressed", String(!effects.muted));
  if (home) app.append(sound);
  if (home && firstVisit) {
    firstVisit = false;
    save("opening", "seen");
  }
  if (home) {
    header.innerHTML = brand + "<p></p>";
    caption(scene);
    footer.innerHTML =
      difficulties(t, session.difficulty) +
      button("play", '<i class="play"></i>' + t.play, true) +
      '<div class="tools">' +
      button("lesson", t.lesson) +
      languages(t) +
      "</div>";
    live.textContent = "";
  } else {
    renderMatch();
    header.querySelector(".hud")?.append(sound);
  }
  if (phase === "finished" || phase === "paused") {
    dialog.innerHTML =
      phase === "finished"
        ? result(session, t)
        : "<h2>" +
          t.paused +
          (!view ? " · " + t.flat : "") +
          "</h2>" +
          languages(t) +
          '<label><input type="checkbox" name="contrast" ' +
          (contrast ? "checked" : "") +
          "> " +
          t.contrast +
          "</label>" +
          '<label><input type="checkbox" name="motion" ' +
          (session.reducedMotion ? "checked" : "") +
          (motion.matches ? " disabled" : "") +
          "> " +
          t.reduce +
          "</label>" +
          button("resume", t.resume, true) +
          button("retry", session.lesson ? t.tryAgain : t.retry) +
          button("home", t.home);
    dialog.setAttribute("aria-label", dialog.querySelector("h2")!.textContent!);
    if (phase === "finished") {
      dialog.querySelector("p")!.id = "reason";
      dialog.setAttribute("aria-describedby", "reason");
      live.textContent =
        dialog.querySelector("h2")!.textContent +
        " " +
        dialog.querySelector("p")!.textContent;
    } else dialog.removeAttribute("aria-describedby");
    if (!dialog.open) dialog.showModal();
  } else if (dialog.open) {
    dialog.close();
    dialog.replaceChildren();
    if (home) footer.querySelector("button")?.focus();
    else controls.focus();
  }
}

app.addEventListener("change", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  if (input.name === "difficulty") {
    const level = levels.find((level) => level === input.value);
    if (level && session.phase === "home") session.difficulty = level;
    return;
  }
  if (input.name === "language") {
    lang = input.value === "en" ? "en" : "id";
    save("language", lang);
  } else if (input.name === "contrast") {
    contrast = input.checked;
    save("contrast", String(contrast));
  } else if (input.name === "motion") {
    reduced = input.checked;
    save("motion", String(reduced));
  } else return;
  render();
  app
    .querySelector<HTMLInputElement>(
      input.name === "language"
        ? "input[name=language]:checked"
        : "input[name=" + input.name + "]",
    )
    ?.focus();
});

// A short press toggles the forecast. A hold temporarily reveals it.
footer.addEventListener("pointerdown", (e) => {
  suppressClick = false;
  if (
    (e.target as HTMLElement).dataset.action !== "preview" ||
    controls.preview ||
    !e.isPrimary
  )
    return;
  (e.target as HTMLElement).setPointerCapture(e.pointerId);
  hold = setTimeout(() => {
    holding = true;
    controls.preview = true;
    renderMatch();
  }, 350);
});
function release() {
  clearTimeout(hold);
  if (!holding) return;
  holding = false;
  suppressClick = true;
  controls.preview = false;
  if (session.phase !== "home") renderMatch();
}
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  footer.addEventListener(event, release);
app.addEventListener("click", async (event) => {
  const el = (event.target as HTMLElement).closest("button");
  switch (el?.dataset.action) {
    case "film":
      view?.cinema(scene < 0);
      break;
    case "restore":
      if (!view) connect();
      render();
      break;
    case "sound":
      effects.muted = !effects.muted;
      save("muted", String(effects.muted));
      if (effects.muted) effects.stop();
      else {
        effects.unlock();
        effects.select();
      }
      render();
      sound.focus({ preventScroll: true });
      break;
    case "skip":
      effects.stop();
      session.skip();
      break;
    case "lesson":
    case "block":
      session.teach(el.dataset.action === "block" ? "blocked" : "open");
      if (!event.detail) controls.focus();
      break;
    case "dismiss":
      showIntro = false;
      renderMatch();
      controls.focus();
      break;
    case "play":
    case "again":
      begin();
      if (!event.detail) controls.focus();
      break;
    case "home":
      session.home();
      break;
    case "retry":
      if (session.lesson) session.teach(session.lesson);
      else {
        showIntro = false;
        session.start(session.position.schedule.seed);
      }
      break;
    case "pause":
      session.pause();
      break;
    case "resume":
      session.resume();
      break;
    case "preview":
      if (!suppressClick || !event.detail) controls.preview = !controls.preview;
      suppressClick = false;
      renderMatch();
      break;
    case "threats":
      controls.threats = !controls.threats;
      renderMatch();
      break;
    case "copy": {
      const area = dialog.querySelector("textarea")!;
      try {
        await navigator.clipboard.writeText(area.value);
        el.textContent = catalogs[lang].copied;
      } catch {
        area.hidden = false;
        area.select();
      }
    }
  }
});
dialog.oncancel = (e) => {
  e.preventDefault();
  if (session.phase === "paused") session.resume();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    release();
    session.pause();
  }
});
render();

window.addEventListener("pagehide", (event) => {
  if (!event.persisted) {
    session.pause();
    view?.dispose();
    effects.stop();
  }
});
