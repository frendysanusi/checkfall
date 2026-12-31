import type { Labels } from "./id";
export const en: Labels = {
  language: "Language",
  title: "64 tiles. Two kings. One survivor.",
  play: "Play",
  pause: "Pause",
  paused: "Paused",
  resume: "Resume",
  home: "Home",
  rematch: "Rematch",
  retry: "Retry island",
  copy: "Copy result",
  copied: "Copied!",
  round: "Round",
  tiles: "Tiles",
  island: "Island",
  opponent: "Bot",
  you: "Your turn",
  thinking: "Black’s turn",
  win: "Victory!",
  lose: "Defeat",
  draw: "Draw",
  knight: "Last Knight Standing",
  captures: "Captures",
  lost: "Lost to the void",
  critical: "Falls after Black moves",
  white: "White",
  black: "Black",
  hint: "Select a piece, then tap a glowing tile.",
  countdown: (n) => "Falls in " + n + " rounds",
  pass: (who) => who + " has no moves. Turn skipped.",
  result: (king, captured, at, round) =>
    king +
    " king " +
    (captured ? "was captured" : "fell") +
    " on " +
    at +
    " in round " +
    round +
    ".",
  both: (a, b, n) =>
    "Both kings fell on " + a + " and " + b + " in round " + n + ".",
  pieces: {
    p: "Pawn",
    k: "King",
    n: "Knight",
    q: "Queen",
    r: "Rook",
    b: "Bishop",
  },
};
