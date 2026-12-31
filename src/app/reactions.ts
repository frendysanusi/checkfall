import { destinations, attacks } from "../game/moves";
import type { GameEvent } from "../game/resolve";
import { kind, side, type Position } from "../game/state";

// Only call a queen offer after the opponent actually takes that queen.
// No engine scores, new searches or guesses about a player's intent.
export function reaction(
  before: Position,
  after: Position,
  events: GameEvent[],
  history: GameEvent[],
) {
  if (after.result) return;
  const event = events.find((e) => e.type === "move");
  if (!event) return;
  const {
    piece,
    move: { from, to },
    captured,
    promoted,
  } = event;
  const previous = history
    .slice()
    .reverse()
    .find((e) => e.type === "move");
  if (captured && kind(captured) === "q") {
    if (previous?.piece === captured && previous.move.to === to) {
      if (previous.captured?.toLowerCase() === "q") return "trade";
      return side(captured) === "white" ? "offer" : "gift";
    }
    return side(captured) === "black" ? "queen" : "lostQueen";
  }
  if (
    events.some(
      (e) =>
        e.type === "wave" &&
        e.tiles.some((t) => t.piece?.toLowerCase() === "q"),
    )
  )
    return "voidQueen";
  if (side(piece) !== "white" || !after.board[to]) return;
  if (promoted) return "glow";
  if (before.schedule.due[to] <= before.round) return;
  if (before.schedule.due[from] === before.round) return "clutch";
  if (attacks(after, "black").has(to)) return;
  const targets = destinations({ ...after, turn: "white" }, to).filter((i) =>
    ["k", "q", "r"].includes(after.board[i] ?? ""),
  );
  if (targets.length >= 2) return "fork";
  if (captured && kind(piece) === "p" && ["r", "n", "b"].includes(captured))
    return "pawn";
  if (captured && kind(captured) === "r") return "rook";
  return;
}
