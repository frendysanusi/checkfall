import {
  DirectionalLight,
  HemisphereLight,
  OrthographicCamera,
  PerspectiveCamera,
  Scene,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  WebGLRenderer,
  PCFShadowMap,
  Fog,
} from "three";
import {
  squares,
  rank,
  file,
  intact,
  type Position,
  type Piece,
} from "../game/state";
import { figurine, tile } from "./models";
import { skyline } from "./skybound";

// A separate composition lets Home use a close perspective lens. This never
// mutates a position and is replaced in full on Play.
const tableau: Record<number, Piece> = {
  1: "P",
  3: "N",
  9: "B",
  10: "K",
  12: "p",
  16: "R",
  20: "n",
  26: "q",
  27: "k",
  33: "p",
  36: "r",
};
export class BoardView {
  private renderer = new WebGLRenderer({ alpha: true, antialias: true });
  private scene = new Scene();
  private camera = new OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
  private lens = new PerspectiveCamera(36, 1, 0.1, 70);
  private sky = skyline();
  private plane = new Plane(new Vector3(0, 1, 0), 0);
  private ray = new Raycaster();
  private last?: Position;
  private demo = false;
  private motion = false;
  private frame = 0;
  private lastFrame = 0;
  private blocks = squares.map((i) => {
    const block = tile((rank(i) + file(i)) % 2 === 1, i % 7);
    this.scene.add(block);
    return block;
  });
  constructor(
    private host: HTMLElement,
    private overlay: HTMLElement,
  ) {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    host.prepend(this.renderer.domElement);
    const sun = new DirectionalLight(0xffedcd, 2.65);
    sun.position.set(-5, 8, 4);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -6,
      right: 6,
      top: 6,
      bottom: -6,
      near: 0.3,
      far: 23,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.012;
    sun.shadow.bias = -0.0003;
    sun.shadow.radius = 2.2;
    const rim = new DirectionalLight(0xffce95, 1.18);
    rim.position.set(3, 2, -6);
    this.scene.add(
      new HemisphereLight(0xfff5ec, 0xa0baff, 1.13),
      sun,
      rim,
      this.sky,
    );
    new ResizeObserver(() => this.fit()).observe(host);
    document.addEventListener("visibilitychange", () => this.animate());
  }
  show(position: Position, home: boolean, reducedMotion: boolean) {
    if (
      this.last === position &&
      home === this.demo &&
      this.motion === !reducedMotion
    )
      return;
    this.last = position;
    this.demo = home;
    this.motion = !reducedMotion;
    this.sky.visible = home;
    this.scene.fog = home ? new Fog(0xffebc8, 12, 24) : null;
    for (const i of squares) {
      const block = this.blocks[i],
        piece = home ? tableau[i] : position.board[i];
      block.clear();
      const origin = home ? 2 : 3.5;
      block.position.set(file(i) - origin, 0, origin - rank(i));
      block.visible = home
        ? file(i) < 5 && rank(i) < 5 && ![0, 4, 32].includes(i)
        : intact(position, i);
      if (!block.visible) continue;
      if (piece) {
        const toy = figurine(piece);
        if (home) {
          toy.rotation.y = piece === piece.toUpperCase() ? -0.15 : -0.82;
          toy.scale.setScalar(1.08);
        } else {
          toy.scale.set(0.94, 0.8, 0.94);
          toy.position.z = 0.133;
        }
        block.add(toy);
      }
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.fit();
    this.animate();
  }

  private animate() {
    cancelAnimationFrame(this.frame);
    if (!this.demo || !this.motion || document.hidden) return;
    const draw = (now: number) => {
      if (now - this.lastFrame >= 50) {
        this.lastFrame = now;
        this.drawHome(Math.sin(now / 4800) * 0.125);
      }
      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  }

  private drawHome(orbit: number) {
    const angle = -0.44 + orbit;
    const cam = this.lens;
    cam.position.set(Math.sin(angle) * 8.5, 4.38, Math.cos(angle) * 8.5);
    cam.lookAt(0, 0.22, 0);
    this.renderer.render(this.scene, cam);
  }
  hit(x: number, y: number) {
    if (this.demo || !this.last) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const cursor = new Vector2(
      ((x - rect.left) * 2) / rect.width - 1,
      1 - ((y - rect.top) * 2) / rect.height,
    );
    this.ray.setFromCamera(cursor, this.camera);
    const point = this.ray.ray.intersectPlane(this.plane, new Vector3());
    if (!point) return null;
    const col = Math.floor(point.x + 4),
      row = Math.floor(4 - point.z);
    const index = row * 8 + col;
    if (col < 0 || row < 0 || col >= 8 || row >= 8 || !intact(this.last, index))
      return null;
    return index;
  }
  private fit() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    const canvas = this.renderer.domElement;
    if (this.demo) {
      // Extend the sky across the page while keeping the diorama centered in its
      // designated layout slot. Clouds can pass behind the title without a seam.
      const bounds = this.host.getBoundingClientRect();
      const width = document.documentElement.clientWidth,
        height = document.documentElement.clientHeight;
      this.renderer.setSize(width, height);
      canvas.style.left = width / 2 - bounds.left + "px";
      canvas.style.top = height / 2 - bounds.top + "px";
      this.lens.setViewOffset(w, h, -bounds.left, -bounds.top, width, height);
      this.lens.fov =
        (2 * Math.atan(Math.max(0.347, (0.42 * h) / w)) * 180) / Math.PI;
      this.lens.updateProjectionMatrix();
      this.drawHome(0);
      return;
    }
    this.renderer.setSize(w, h);
    canvas.style.left = canvas.style.top = "50%";
    const cam = this.camera;
    const elevation = ((w < 600 ? 55 : 50) * Math.PI) / 180;
    // Frame the whole footprint and the tallest crown and rock base.
    const height = 8 * Math.sin(elevation) + 3.75 * Math.cos(elevation);
    const scale = Math.min(w / 8.18, h / (height + 0.1));
    cam.left = -w / scale / 2;
    cam.right = -cam.left;
    cam.top = h / scale / 2;
    cam.bottom = -cam.top;
    cam.position.set(0, Math.sin(elevation) * 30, Math.cos(elevation) * 30);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    this.overlay.style.width = scale * 8 + "px";
    this.overlay.style.height = scale * 8 * Math.sin(elevation) + "px";
    this.renderer.render(this.scene, cam);
  }
}
