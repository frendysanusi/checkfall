import Search from "./search.worker?worker&inline";
import { validMove } from "../game/moves";
import type { Position, Move } from "../game/state";
import { fallback, type Request, type Difficulty } from "./protocol";

type Pending = { request: Request; accept: (move: Move) => void };

export class Bot {
  private worker?: Worker;
  private online = false;
  private nextId = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private pending?: Pending;

  constructor(
    private readonly create = () => new Search({ name: "checkfall" }),
  ) {
    this.start();
  }

  private start() {
    try {
      const worker = this.create();
      this.worker = worker;
      this.timer = setTimeout(() => this.fail(), 1500);
      worker.onerror = (event) => {
        event.preventDefault();
        if (worker === this.worker) this.fail();
      };
      worker.onmessage = ({ data }) => {
        if (worker !== this.worker) return;
        if (data === "ready") {
          if (this.online) return;
          this.online = true;
          clearTimeout(this.timer);
          this.send();
          return;
        }
        const pending = this.pending;
        if (
          !pending ||
          data?.id !== pending.request.id ||
          data?.match !== pending.request.match
        )
          return;
        if (!validMove(pending.request.position, data.move)) return this.fail();
        clearTimeout(this.timer);
        this.pending = undefined;
        pending.accept(data.move);
      };
    } catch {
      this.fail();
    }
  }
  private send() {
    if (!this.online || !this.worker || !this.pending) return;
    this.timer = setTimeout(() => this.fail(), 1500);
    try {
      this.worker.postMessage(this.pending.request);
    } catch {
      this.fail();
    }
  }
  private fail() {
    const job = this.pending;
    this.cancel();
    if (job) job.accept(fallback(job.request.position));
  }
  request(
    match: number,
    position: Position,
    accept: (move: Move) => void,
    difficulty: Difficulty = "normal",
  ) {
    if (this.pending) throw new Error("Bot turn already active");
    this.pending = {
      request: { difficulty, match, id: ++this.nextId, position },
      accept,
    };
    if (!this.worker) this.start();
    else this.send();
  }
  cancel() {
    clearTimeout(this.timer);
    this.pending = undefined;
    this.worker?.terminate();
    this.worker = undefined;
    this.online = false;
  }
}
