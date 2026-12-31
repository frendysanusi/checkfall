import { escape } from "../app/lesson";
import { attacks, blockedReason, danger, destinations } from "../game/moves";
import { forecast } from "../game/schedule";
import {
  coord,
  file,
  rank,
  intact,
  side,
  kind,
  squares,
  square,
  finalIsland,
  type Position,
} from "../game/state";
import type { Session } from "../app/session";
import type { BoardView } from "../scene/board";
import type { Labels } from "./i18n/id";

export function focusTarget(position: Position, at: number) {
  if (intact(position, at)) return at;
  const distance = (i: number) =>
    Math.abs(rank(i) - rank(at)) + Math.abs(file(i) - file(at));
  return (
    squares
      .filter((i) => intact(position, i))
      .sort((a, b) => distance(a) - distance(b))[0] ?? at
  );
}

const arrows: Record<string, [number, number]> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

export class BoardControls {
  private cells: HTMLButtonElement[] = [];
  private active = square("e2");
  private gesture?: { id: number; from: number | null; position: Position };
  private plan?: Position["schedule"];
  preview = false;
  threats = false;

  constructor(
    private root: HTMLElement,
    stage: HTMLElement,
    view: Pick<BoardView, "hit">,
    private session: Session,
  ) {
    root.setAttribute("role", "grid");
    for (let y = 7; y >= 0; y--) {
      const row = document.createElement("div");
      row.setAttribute("role", "row");
      root.append(row);
      for (let x = 0; x < 8; x++) {
        const i = y * 8 + x;
        const el = document.createElement("button");
        row.append(el);
        el.dataset.square = coord(i);
        el.setAttribute("role", "gridcell");
        el.tabIndex = -1;
        el.onkeydown = (e) => this.key(e, i);
        el.onclick = (e) => {
          // Pointer gestures are resolved on the plane. Keep native keyboard and AT clicks.
          if (e.detail === 0 && intact(session.position, i)) session.select(i);
        };
        el.onfocus = () => this.rove(i);
        this.cells[i] = el;
      }
    }
    stage.addEventListener("pointerdown", (e) => {
      if ((e.target as Element).closest("[data-action]")) return;
      if (!e.isPrimary || e.button !== 0 || session.phase !== "human") return;
      // Native mouse focus happens on pointerdown, before a gesture can be cancelled.
      // Only commit focus on a matching up event.
      if (this.root.contains(e.target as Node)) e.preventDefault();
      this.gesture = {
        id: e.pointerId,
        from: view.hit(e.clientX, e.clientY),
        position: session.position,
      };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointerup", (e) => {
      const g = this.gesture;
      if (!g || g.id !== e.pointerId) return;
      this.gesture = undefined;
      if (g.position !== session.position || session.phase !== "human") return;
      const to = view.hit(e.clientX, e.clientY);
      if (g.from !== to) return;
      if (to !== null) {
        this.rove(to);
        this.focus();
      }
      session.select(to);
    });
    const cancel = () => {
      this.gesture = undefined;
    };
    stage.addEventListener("pointercancel", cancel);
    stage.addEventListener("lostpointercapture", cancel);
    new ResizeObserver(cancel).observe(stage);
    window.addEventListener("resize", cancel);
  }
  private rove(i: number) {
    this.cells[this.active].tabIndex = -1;
    this.active = i;
    this.cells[i].tabIndex = 0;
  }
  focus() {
    this.cells[this.active].focus({ preventScroll: true });
  }
  private key(event: KeyboardEvent, i: number) {
    if (event.key === "Escape") {
      event.preventDefault();
      this.session.select(null);
      return;
    }
    if (event.repeat && ["Enter", " "].includes(event.key)) {
      event.preventDefault();
      return;
    }
    const delta = arrows[event.key];
    if (!delta) return;
    event.preventDefault();
    const [dx, dy] = delta;
    const x = file(i) + dx,
      y = rank(i) + dy;
    const edge = Number(this.root.dataset.edge ?? 0);
    if (x >= edge && x < 8 - edge && y >= edge && y < 8 - edge)
      this.cells[y * 8 + x].focus({ preventScroll: true });
  }
  update(t: Labels) {
    const { phase, position: p, selected, history } = this.session;
    if (phase !== "human") this.gesture = undefined;
    const hadFocus = this.root.contains(document.activeElement);
    if (this.plan !== p.schedule) {
      this.plan = p.schedule;
      this.preview = false;
      this.threats = false;
      this.rove(this.session.lesson ? escape.from : square("e2"));
    }
    const active = focusTarget(p, this.active);
    this.rove(active);
    if (hadFocus && this.cells[active] !== document.activeElement) this.focus();
    const legal = selected === null ? [] : destinations(p, selected);
    const map = attacks(p, "black");
    const last = history
      .slice()
      .reverse()
      .find((e) => e.type === "move" && side(e.piece) === "black");
    const prev = last?.type === "move" ? last.move : null;
    this.root.setAttribute("aria-label", t.board);
    for (const i of squares) {
      const el = this.cells[i],
        piece = p.board[i],
        future = forecast(p, i);
      const glyph = piece ? "♔♕♖♗♘♙♚♛♜♝♞♟"["KQRBNPkqrbnp".indexOf(piece)] : "";
      const classes: string[] = [];
      const label = [
        coord(i),
        piece
          ? t[side(piece)] + " " + t.pieces[kind(piece)]
          : future
            ? t.empty
            : t.hole,
      ];
      el.setAttribute("aria-disabled", String(!future || phase !== "human"));
      el.setAttribute("aria-selected", String(i === selected));
      if (!future) classes.push("void");
      if (i === selected) classes.push("selected");
      const lesson = this.session.lesson;
      const guided = selected === null ? escape.from : escape.to;
      if (lesson) {
        if (phase === "human" && i === guided) classes.push("guide");
        if (
          rank(i) === 1 &&
          file(i) >= 1 &&
          file(i) <= (lesson === "open" ? 4 : 2)
        )
          classes.push("rook-line");
        if (i !== escape.from && i !== guided)
          el.setAttribute("aria-disabled", "true");
      }
      let attacked = map.has(i);
      if (selected !== null && legal.includes(i) && (!lesson || i === guided)) {
        const risk = danger(p, { from: selected, to: i });
        attacked = risk.attacked;
        classes.push(piece ? "capture" : "legal");
        label.push(piece ? t.capture : t.legal);
        if (risk.attacked || risk.falling) classes.push("danger");
      }
      const showAttack = attacked && (this.threats || legal.includes(i));
      if (attacked) {
        label.push(t.risk);
        if (showAttack) classes.push("threat");
      }
      if (future && (i === prev?.from || i === prev?.to)) {
        classes.push(i === prev.from ? "origin" : "target");
        label.push(t.last + " " + coord(prev.from) + " → " + coord(prev.to));
      }
      if (piece && kind(piece) === "k") classes.push("king");
      let marker = "";
      if (future) {
        label.push(t.due + " " + future.due);
        if (future.warning) classes.push(future.warning);
        if (future.warning === "critical") label.push(t.critical);
        if (this.preview) marker = String(future.due);
        else if (future.warning === "amber") marker = "2";
        else if (future.warning === "critical") marker = "1";
      }
      el.className = classes.join(" ");
      el.setAttribute("aria-label", label.join(", "));
      el.innerHTML =
        (glyph && this.root.closest(".flat")
          ? '<i class="glyph" aria-hidden="true">' + glyph + "</i>"
          : "") +
        (marker ? '<span class="marker">' + marker + "</span>" : "") +
        (piece && kind(piece) === "k" ? '<span class="royal">♚</span>' : "") +
        (showAttack ? '<span class="attack">!</span>' : "");
    }
    const king = p.board.indexOf("K");
    const alerts = [];
    if (king >= 0 && forecast(p, king)?.warning === "critical")
      alerts.push(t.kingFall);
    if (map.has(king)) alerts.push(t.kingThreat);
    if (finalIsland(p))
      alerts.push(t.final + " · " + (25 - p.round) + " " + t.left);
    let hint = t.hint;
    if (selected !== null) {
      const type = kind(p.board[selected]!);
      const blocked = blockedReason(p, selected);
      hint =
        t.pieces[type] +
        " " +
        coord(selected) +
        " · " +
        (blocked ? t[blocked] : t.hints[type]);
    }
    return {
      alerts: alerts.join(" "),
      hint,
      prev: prev
        ? t.last + " " + coord(prev.from) + " → " + coord(prev.to)
        : "",
    };
  }
}
