import wordmark from "./wordmark.svg";
import { levels, type Difficulty } from "../bot/protocol";
import { earnedKnight, type Session } from "../app/session";
import { statistics } from "../game/resolve";
import { coord, opponent, remaining } from "../game/state";
import type { Labels } from "./i18n/id";

export const brand = '<h1><img src="' + wordmark + '" alt="Checkfall"></h1>';
export function button(action: string, text: string, primary = false) {
  return (
    '<button type="button" data-action="' +
    action +
    '" class="' +
    (primary ? "primary" : "") +
    '">' +
    text +
    "</button>"
  );
}
export function languages(t: Labels) {
  return (
    '<div class="languages" role="radiogroup" aria-label="' +
    t.language +
    '">' +
    [
      ["id", "🇮🇩", "Bahasa Indonesia"],
      ["en", "🇬🇧", "English"],
    ]
      .map(
        ([code, flag, name]) =>
          '<label lang="' +
          code +
          '"><input type="radio" name="language" value="' +
          code +
          '" aria-label="' +
          name +
          '" ' +
          (document.documentElement.lang === code ? "checked" : "") +
          '><span aria-hidden="true">' +
          flag +
          " " +
          code.toUpperCase() +
          "</span></label>",
      )
      .join("") +
    "</div>"
  );
}
export function result(s: Session, t: Labels) {
  const p = s.position,
    r = p.result!;
  const headline =
    r.winner === "white" ? t.win : r.winner === "black" ? t.lose : t.draw;
  const reason =
    r.cause === "both"
      ? t.both(coord(r.white), coord(r.black), p.round)
      : t.result(
          t[opponent(r.winner)],
          r.cause === "capture",
          coord(r.square),
          p.round,
        );
  const stats = statistics(s.history);
  const summary = [
    t.tiles + " " + remaining(p),
    t.captures + " " + stats.captures.white,
    t.lost + " " + stats.lost.white,
  ].join(" · ");
  const seed = t.island + " #" + p.schedule.seed;
  const title = earnedKnight(p) ? t.knight : "";
  const text = ["Checkfall · " + headline, reason, summary, title, seed]
    .filter(Boolean)
    .join("\n");
  return (
    "<h2>" +
    headline +
    "</h2><p>" +
    reason +
    "</p><small>" +
    summary +
    "</small><small>" +
    title +
    "</small><strong>" +
    seed +
    "</strong>" +
    button("again", t.rematch, true) +
    button("retry", t.retry) +
    '<div class="actions">' +
    button("copy", t.copy) +
    button("home", t.home) +
    '</div><textarea readonly hidden aria-label="' +
    t.copy +
    '">' +
    text +
    "</textarea>"
  );
}

export function lessonFooter(s: Session, t: Labels) {
  const done = s.phase === "explained";
  const blocked = s.lesson === "blocked";
  const message = done
    ? blocked
      ? t.safe
      : t.captured
    : s.phase === "resolving"
      ? t.watch
      : s.selected !== null
        ? t.go
        : blocked
          ? t.second
          : t.first;
  const next = blocked
    ? button("play", t.play, true)
    : button("block", t.block, true);
  return (
    '<p class="coach">' +
    message +
    '</p><div class="tools">' +
    (done ? button("lesson", t.tryAgain) + next : "") +
    button("home", done ? t.home : t.exit) +
    "</div>"
  );
}

export function difficulties(t: Labels, selected: Difficulty) {
  const items = levels.map(
    (level) =>
      `<label><input type="radio" name="difficulty" value="${level}" ${level === selected ? "checked" : ""}><span>${t[level]}</span></label>`,
  );
  return `<div class="difficulty" role="radiogroup" aria-label="${t.opponent}">${items.join("")}</div>`;
}
