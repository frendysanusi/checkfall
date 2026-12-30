import { destinations, validMove } from "./moves";
import { schedule } from "./schedule";
import {
  initial,
  kind,
  side,
  squares,
  rank,
  opponent,
  type Position,
  type Piece,
  type Side,
  type Move,
  type Outcome,
} from "./state";

export type GameEvent =
  | {
      type: "move";
      move: Move;
      piece: Piece;
      captured: Piece | null;
      promoted: boolean;
    }
  | { type: "pass"; side: Side; round: number }
  | {
      type: "wave";
      round: number;
      tiles: { at: number; piece: Piece | null }[];
    }
  | { type: "end"; result: Outcome; round: number };

export function advance(start: Position, move?: Move) {
  if (start.result) throw new Error("Finished match");
  const events: GameEvent[] = [];
  const board = start.board.slice();
  let { round, turn, completed } = start;
  function finish(result: Outcome | null) {
    if (result)
      events.push({ type: "end", result: Object.freeze(result), round });
    const position: Position = Object.freeze({
      ...start,
      board: Object.freeze(board),
      turn,
      round,
      completed,
      result,
    });
    return { position, events };
  }
  // One explicit action at most. Skip subsequent blocked sides inside the same transition.
  for (let step = 0; step < 48; step++) {
    const p = { ...start, board, turn, round, completed };
    if (step === 0 && move !== undefined) {
      if (!validMove(p, move)) throw new Error("Illegal move");
      const { from, to } = move;
      const piece = board[from]!,
        captured = board[to];
      const promoted =
        kind(piece) === "p" && (rank(to) === 0 || rank(to) === 7);
      board[from] = null;
      board[to] = promoted ? (turn === "white" ? "Q" : "q") : piece;
      events.push({
        type: "move",
        move: { from, to },
        piece,
        captured,
        promoted,
      });
      if (captured && kind(captured) === "k")
        return finish({ cause: "capture", winner: turn, square: to });
    } else {
      if (squares.some((i) => destinations(p, i).length)) {
        if (!step) throw new Error("Cannot pass with legal moves");
        return finish(null);
      }
      events.push({ type: "pass", side: turn, round });
    }
    if (turn === "black") {
      completed = round;
      const tiles = squares
        .filter((i) => start.schedule.due[i] === round)
        .map((at) => ({ at, piece: board[at] }));
      if (tiles.length) {
        events.push({ type: "wave", round, tiles });
        for (const { at } of tiles) board[at] = null;
        const white = tiles.find((t) => t.piece === "K"),
          black = tiles.find((t) => t.piece === "k");
        if (white && black)
          return finish({
            cause: "both",
            winner: null,
            white: white.at,
            black: black.at,
          });
        const lost = white ?? black;
        if (lost)
          return finish({
            cause: "fall",
            winner: white ? "black" : "white",
            square: lost.at,
          });
      }
      if (round === 24) throw new Error("Invalid final wave");
      round++;
    }
    turn = opponent(turn);
  }
  throw new Error("Exceeded half-turn bound");
}

export function statistics(events: readonly GameEvent[]) {
  const captures = { white: 0, black: 0 },
    lost = { white: 0, black: 0 };
  for (const event of events) {
    if (event.type === "move" && event.captured) captures[side(event.piece)]++;
    if (event.type === "wave")
      for (const { piece } of event.tiles) if (piece) lost[side(piece)]++;
  }
  return { captures, lost };
}

export function replay(seed: number, moves: readonly Move[]) {
  let position = initial(schedule(seed));
  const events: GameEvent[] = [];
  for (const move of moves) {
    const result = advance(position, move);
    events.push(...result.events);
    position = result.position;
  }
  return { position, events };
}
