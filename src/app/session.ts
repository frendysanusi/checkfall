import { reaction } from "./reactions";
import { presentation, type Presentation } from "./presentation";
import type { Difficulty } from "../bot/protocol";
import { escape, lessonPosition, reply, type Lesson } from "./lesson";
import { advance, type GameEvent } from "../game/resolve";
import { destinations } from "../game/moves";
import { initial, side, type Position, type Move } from "../game/state";
import { schedule } from "../game/schedule";
import type { Bot } from "../bot/client";

type Phase =
  "home" | "human" | "bot" | "resolving" | "paused" | "finished" | "explained";
const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

export class Session {
  phase: Phase = "home";
  position = initial(schedule(0));
  history: GameEvent[] = [];
  recent: GameEvent[] = [];
  selected: number | null = null;
  difficulty: Difficulty = "normal";
  reducedMotion = false;
  reaction?: ReturnType<typeof reaction>;
  sequence?: Presentation;
  lesson: Lesson | null = null;
  teach(step: Lesson) {
    this.stop();
    this.lesson = step;
    this.position = lessonPosition(step);
    this.history = [];
    this.reaction = undefined;
    this.recent = [];
    this.selected = null;
    this.route();
  }
  private id = 0;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private bot: Pick<Bot, "request" | "cancel">,
    private notify: () => void,
  ) {}

  start(seed?: number) {
    if (this.phase !== "home") this.stop();
    this.lesson = null;
    let next = seed ?? randomSeed();
    if (seed === undefined && next === this.position.schedule.seed)
      next = (next + 1) >>> 0;
    this.position = initial(schedule(next));
    this.id++;
    this.history = [];
    this.reaction = undefined;
    this.recent = [];
    this.selected = null;
    this.route();
  }
  home() {
    this.stop();
    this.lesson = null;
    this.phase = "home";
    this.selected = null;
    this.notify();
  }
  private stop() {
    this.sequence = undefined;
    clearTimeout(this.timer);
    this.bot.cancel();
    this.id++;
  }
  pause() {
    if (
      this.phase === "paused" ||
      this.phase === "home" ||
      this.phase === "explained" ||
      this.phase === "finished"
    )
      return;

    this.stop();
    this.phase = "paused";
    this.notify();
  }
  resume() {
    if (this.phase !== "paused") return;
    this.route();
  }
  select(at: number | null) {
    if (this.phase !== "human") return;
    if (
      this.lesson &&
      at !== null &&
      at !== escape.from &&
      !(this.selected === escape.from && at === escape.to)
    )
      return;
    if (
      at !== null &&
      this.selected !== null &&
      destinations(this.position, this.selected).includes(at)
    ) {
      this.commit({ from: this.selected, to: at });
      return;
    }
    const piece = at === null ? null : this.position.board[at];
    this.selected =
      at !== this.selected && piece && side(piece) === "white" ? at : null;
    this.notify();
  }
  private commit(move: Move) {
    const { position, events } = advance(this.position, move);
    const line = reaction(this.position, position, events, this.history);
    this.reaction =
      line ??
      (this.position.turn === "black" && !position.result
        ? this.reaction
        : undefined);
    this.sequence = presentation(this.position, events);
    this.position = position;
    this.selected = null;
    this.recent = events;
    this.history.push(...events);
    this.present();
  }
  private present() {
    this.phase = "resolving";
    this.notify();
    // The snapshot is committed already. This delay only controls presentation.
    const id = this.id;
    const pass = this.recent.some((e) => e.type === "pass");
    this.timer = setTimeout(
      () => {
        if (id === this.id && this.phase === "resolving") this.route();
      },
      Math.max(
        pass ? 1150 : 0,
        this.reducedMotion ? 90 : this.sequence!.duration,
      ),
    );
  }
  skip() {
    if (this.phase !== "resolving" || !this.sequence?.decisive) return;
    clearTimeout(this.timer);
    this.route();
  }
  private route() {
    this.sequence = undefined;
    const p = this.position;
    if (this.lesson) {
      if (p.turn === "black" && !p.result) {
        this.commit(reply[this.lesson]);
        return;
      }
      this.phase = this.history.length ? "explained" : "human";
      this.notify();
      return;
    }
    this.phase = p.result ? "finished" : p.turn === "white" ? "human" : "bot";
    this.notify();
    if (this.phase === "bot") {
      const id = this.id;
      this.bot.request(
        id,
        p,
        (move) => {
          if (this.id === id && this.phase === "bot" && this.position === p)
            this.commit(move);
        },
        this.difficulty,
      );
    }
  }
}

export function earnedKnight(p: Position) {
  const survivors = p.board.filter(
    (v) => v && side(v) === "white" && v !== "K",
  );
  return (
    p.result?.winner === "white" &&
    survivors.length === 1 &&
    survivors[0] === "N"
  );
}
