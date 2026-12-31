import { generator } from "../game/schedule";
import { legalMoves, danger } from "../game/moves";
import { type Request, type Reply } from "./protocol";

self.onmessage = ({ data }: { data: Request }) => {
  const { position, match, id } = data;
  const random = generator(position.schedule.seed + position.round);
  const choices = legalMoves(position).map((move) => {
    const victim = position.board[move.to];
    const risk = danger(position, move);
    const score =
      (victim === "K" ? 100 : victim ? 2 : 0) -
      (risk.falling ? 4 : 0) +
      random();
    return { move, score };
  });
  choices.sort((a, b) => b.score - a.score);
  const reply: Reply = { match, id, move: choices[0].move };
  self.postMessage(reply);
};
self.postMessage("ready");
