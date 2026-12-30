import {
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from "three";
import { squares, rank, file, intact, type Position } from "../game/state";
import { figurine, tile } from "./models";

export class BoardView {
  private renderer = new WebGLRenderer({ alpha: true, antialias: true });
  private scene = new Scene();
  private camera = new OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  private last?: Position;
  private demo = false;
  private blocks = squares.map((i) => {
    const block = tile((rank(i) + file(i)) % 2 === 1);
    block.position.set(file(i) - 3.5, 0, 3.5 - rank(i));
    this.scene.add(block);
    return block;
  });
  constructor(
    private host: HTMLElement,
    private overlay: HTMLElement,
  ) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    host.prepend(this.renderer.domElement);
    const sun = new DirectionalLight(0xffedcf, 2.05);
    sun.position.set(-4, 8, 4);
    this.scene.add(new HemisphereLight(0xfff9ed, 0xc3ccff, 1.66), sun);
    new ResizeObserver(() => this.fit()).observe(host);
  }
  show(position: Position, home: boolean) {
    if (this.last === position && home === this.demo) return;
    this.last = position;
    this.demo = home;
    for (const i of squares) {
      const block = this.blocks[i],
        piece = position.board[i];
      block.clear();
      block.visible = intact(position, i);
      if (piece) block.add(figurine(piece));
    }
    this.fit();
  }
  private fit() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    const cam = this.camera;
    const elevation = ((this.demo ? 42 : w < 600 ? 75 : 65) * Math.PI) / 180;
    const azimuth = this.demo ? -0.33 : 0;
    const scale = Math.min(
      w / (this.demo ? 10.8 : 8.2),
      h / (this.demo ? 9.5 : 9.1),
    );
    cam.left = -w / scale / 2;
    cam.right = -cam.left;
    cam.top = h / scale / 2;
    cam.bottom = -cam.top;
    cam.position
      .set(
        Math.sin(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(azimuth) * Math.cos(elevation),
      )
      .multiplyScalar(30);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    this.overlay.style.width = scale * 8 + "px";
    this.overlay.style.height = scale * 8 * Math.sin(elevation) + "px";
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, cam);
  }
}
