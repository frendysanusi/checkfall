import type { Presentation } from "./presentation";

// Short nonmusical impacts. Every node is local to a gesture-unlocked context.
export class Effects {
  private ctx?: AudioContext;
  private nodes = new Set<AudioScheduledSourceNode>();
  constructor(public muted: boolean) {}
  unlock() {
    if (this.muted) return;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
    } catch {
      /* Sound is optional. */
    }
  }
  stop() {
    for (const node of this.nodes) node.stop();
    this.nodes.clear();
  }
  private strike(
    hz: number,
    length: number,
    level: number,
    delay = 0,
    rough = false,
  ) {
    const c = this.ctx;
    if (!c || this.muted) return;
    try {
      const start = c.currentTime + delay;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      gain.connect(c.destination);
      let node: AudioScheduledSourceNode;
      if (rough) {
        const noise = c.createBuffer(
          1,
          Math.ceil(c.sampleRate * length),
          c.sampleRate,
        );
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const source = c.createBufferSource();
        source.buffer = noise;
        const filter = c.createBiquadFilter();
        filter.frequency.value = hz;
        source.connect(filter).connect(gain);
        node = source;
      } else {
        const osc = c.createOscillator();
        osc.frequency.setValueAtTime(hz, start);
        osc.frequency.exponentialRampToValueAtTime(hz * 0.26, start + length);
        osc.connect(gain);
        node = osc;
      }
      node.onended = () => {
        node.disconnect();
        gain.disconnect();
        this.nodes.delete(node);
      };
      node.start(start);
      node.stop(start + length);
      this.nodes.add(node);
    } catch {
      /* Invalidated or unavailable audio device. */
    }
  }
  select() {
    this.strike(850, 0.07, 0.07);
  }
  play(s: Presentation, instant: boolean) {
    const delay = instant ? 0 : s.moveMs / 1000;
    if (!instant && !s.knight) {
      for (let j = 1; j < s.steps; j++) {
        this.strike(
          235 + (j % 2) * 40,
          0.061,
          0.047,
          delay * (0.16 + (0.66 * j) / s.steps),
        );
      }
    }
    this.strike(s.action.captured ? 190 : 360, 0.14, 0.14, delay * 0.82);
    if (!s.falling.size) return;
    this.strike(100, 0.68, 0.16, delay);
    this.strike(620, 0.72, 0.54, delay, true);
    for (let i = 0; i < 8; i++)
      this.strike(
        900 + i * 245,
        0.12,
        0.08,
        delay + 0.022 * i + (instant ? 0 : s.fallMs * 0.00021),
        true,
      );
  }
}
