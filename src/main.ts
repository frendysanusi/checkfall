import { Session } from "./app/session";
import { Bot } from "./bot/client";
import { BoardView } from "./scene/board";
import {
  initial,
  coord,
  square,
  squares,
  remaining,
  kind,
  side,
  intact,
} from "./game/state";
import { schedule, forecast } from "./game/schedule";
import { destinations } from "./game/moves";
import { id } from "./ui/i18n/id";
import { en } from "./ui/i18n/en";
import { brand, button, languages, result } from "./ui/screens";
import { read, save } from "./ui/preferences";
import "./ui/styles.css";

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML =
  '<header></header><section class="stage"><div class="board"></div></section><footer></footer><dialog></dialog>';
const header = app.querySelector("header")!,
  stage = app.querySelector<HTMLElement>(".stage")!;
const board = app.querySelector<HTMLElement>(".board")!,
  footer = app.querySelector("footer")!;
const dialog = app.querySelector("dialog")!;
const cells = squares.map((i) => {
  const cell = document.createElement("button");
  cell.dataset.square = coord(i);
  cell.style.gridArea = 8 - Math.floor(i / 8) + " / " + (1 + (i % 8));
  board.append(cell);
  return cell;
});
const catalogs = { id, en };
let lang: "id" | "en" = read("language") === "en" ? "en" : "id";
const demo = initial(schedule(0));
const view = new BoardView(stage, board);
const session = new Session(new Bot(), render);
function render() {
  const { phase, position: p, selected } = session;
  const home = phase === "home",
    t = catalogs[lang];
  document.documentElement.lang = lang;
  app.dataset.phase = phase;
  app.classList.toggle("home", home);
  board.hidden = home;
  view.show(home ? demo : p, home);
  if (home) {
    header.innerHTML = brand + "<p>" + t.title + "</p>";
    footer.innerHTML =
      button("play", '<i class="play"></i>' + t.play, true) + languages(t);
  } else {
    header.innerHTML =
      '<div class="hud"><strong>♟ ' +
      t.opponent +
      "</strong><span>" +
      t.round +
      " <b>" +
      p.round +
      "</b></span><span>" +
      t.tiles +
      " <b>" +
      remaining(p) +
      '</b></span><button aria-label="' +
      t.pause +
      '" data-action="pause">Ⅱ</button></div>';
    const legal = selected === null ? [] : destinations(p, selected);
    for (const i of squares) {
      const el = cells[i],
        piece = p.board[i];
      const warning = forecast(p, i)?.warning;
      el.disabled = !intact(p, i) || phase !== "human";
      el.className = [
        warning,
        i === selected ? "selected" : "",
        legal.includes(i) ? (piece ? "capture" : "legal") : "",
      ].join(" ");
      el.setAttribute(
        "aria-label",
        coord(i) +
          (piece ? " " + t[side(piece)] + " " + t.pieces[kind(piece)] : ""),
      );
    }
    const pass =
      phase === "resolving" && session.recent.find((e) => e.type === "pass");
    const left = 3 - ((p.round - 1) % 3);
    const status = pass
      ? t.pass(t[pass.side])
      : p.turn === "white"
        ? t.you
        : t.thinking;
    const hint =
      selected !== null
        ? t.pieces[kind(p.board[selected]!)] + " · " + coord(selected)
        : t.hint;
    footer.innerHTML =
      '<div class="status"><strong aria-live="polite">' +
      status +
      '</strong><span class="' +
      (left === 1 ? "urgent" : "") +
      '">' +
      (left === 1 ? t.critical : t.countdown(left)) +
      '</span></div><div class="hint">' +
      hint +
      "</div><small>" +
      t.island +
      " #" +
      p.schedule.seed +
      "</small>";
  }
  if (phase === "finished" || phase === "paused") {
    dialog.innerHTML =
      phase === "finished"
        ? result(session, t)
        : "<h2>" +
          t.paused +
          "</h2>" +
          languages(t) +
          button("resume", t.resume, true) +
          button("retry", t.retry) +
          button("home", t.home);
    dialog.setAttribute(
      "aria-label",
      phase === "paused" ? t.paused : dialog.querySelector("h2")!.textContent!,
    );
    if (!dialog.open) dialog.showModal();
  } else if (dialog.open) {
    dialog.close();
    dialog.replaceChildren();
  }
}

app.addEventListener("change", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.name !== "language") return;
  lang = input.value === "en" ? "en" : "id";
  save("language", lang);
  render();
  app.querySelector<HTMLInputElement>("input[name=language]:checked")?.focus();
});
stage.addEventListener("click", (e) => {
  const at = (e.target as HTMLElement).closest<HTMLElement>("[data-square]")
    ?.dataset.square;
  session.select(at ? square(at) : null);
});
app.addEventListener("click", async (event) => {
  const el = (event.target as HTMLElement).closest("button");
  switch (el?.dataset.action) {
    case "play":
    case "again":
      session.start();
      break;
    case "home":
      session.home();
      break;
    case "retry":
      session.start(session.position.schedule.seed);
      break;
    case "pause":
      session.pause();
      break;
    case "resume":
      session.resume();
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
  if (document.hidden) session.pause();
});
render();
