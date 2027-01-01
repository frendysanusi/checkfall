import { projection } from "./projection";
import { Quality } from "./quality";
import { motionFrame, type Presentation } from "../app/presentation";
import {
  DirectionalLight,
  Mesh,
  InstancedMesh,
  HemisphereLight,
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
import { intact, squares, type Position } from "../game/state";
import { ring } from "../game/schedule";
import { skyline } from "./skybound";
import { court } from "./court";
import { opening } from "./opening";
import { chapter, direct, duration } from "./prologue";

export class BoardView {
  private quality = new Quality();
  private observer = new ResizeObserver(() => this.fit());
  private visibility = () => this.animate();
  private renderer = new WebGLRenderer({ alpha: true, antialias: true });
  private scene = new Scene();
  private camera = new PerspectiveCamera(36, 1, 0.1, 100);
  private lens = new PerspectiveCamera(36, 1, 0.1, 70);
  private sky = skyline();
  private plane = new Plane(new Vector3(0, 1, 0), 0);
  private ray = new Raycaster();
  private last?: Position;
  private demo = false;
  private sequence?: Presentation;
  private started = 0;
  private idle = false;
  private skyTime = 0;
  private motion = false;
  private frame = 0;
  private lastFrame = 0;
  private court = court();
  private opening = opening();
  private elapsed = duration;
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
      this.sky.root,
      this.court.group,
      this.opening.group,
    );
    this.observer.observe(host);
    document.addEventListener("visibilitychange", this.visibility);
  }
  dispose() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    document.removeEventListener("visibilitychange", this.visibility);
    this.scene.traverse((node) => {
      if (node instanceof Mesh) {
        if (node instanceof InstancedMesh) node.dispose();
        node.geometry.dispose();
        for (const mat of Array.isArray(node.material)
          ? node.material
          : [node.material]) {
          mat.map?.dispose();
          mat.dispose();
        }
      }
      if (node instanceof DirectionalLight) node.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
  private sample(dt: number) {
    if (!this.quality.sample(dt)) return;
    const low = this.quality.low;
    this.host.dataset.quality = low ? "low" : "high";
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, low ? 0.85 : 1.5),
    );
    this.renderer.shadowMap.enabled = !low;
    this.renderer.shadowMap.needsUpdate = true;
    this.sky.detail(!low);
    this.fit();
  }
  show(
    position: Position,
    home: boolean,
    reducedMotion: boolean,
    flourish = false,
    sequence?: Presentation,
    idle = false,
  ) {
    if (
      this.sequence === sequence &&
      this.idle === idle &&
      this.last === position &&
      home === this.demo &&
      this.motion === !reducedMotion
    )
      return;
    if (home && !this.demo)
      this.elapsed = flourish && !reducedMotion ? 0 : duration;
    if (reducedMotion || !home) this.elapsed = duration;
    const takeoff = sequence && sequence !== this.sequence;
    this.sequence = sequence;
    this.idle = idle;
    this.last = position;
    this.demo = home;
    this.motion = !reducedMotion;
    this.opening.group.visible = home;
    this.court.group.visible = !home;
    this.scene.fog = home
      ? new Fog(0xffecc9, 11.6, 24)
      : new Fog(0x98d6e6, 25, 42);
    if (!home) this.court.show(position, sequence);
    this.renderer.shadowMap.needsUpdate = true;
    this.fit();
    // Start the stride clock once the first pose and its shaders are ready.
    if (takeoff) this.started = performance.now();
    this.animate();
  }

  private animate() {
    cancelAnimationFrame(this.frame);
    if (!this.motion || document.hidden) return;
    this.lastFrame = performance.now();
    if (!this.demo) {
      const draw = (now: number) => {
        if (this.sequence || now - this.lastFrame >= 100) {
          if (this.sequence) this.sample(now - this.lastFrame);
          this.skyTime += Math.max(
            0,
            Math.min(0.12, (now - this.lastFrame) / 1000),
          );
          this.lastFrame = now;
          const ms = Math.max(0, now - this.started);
          this.court.show(
            this.last!,
            this.sequence,
            ms,
            now / 1000,
            this.quality.low ? 1 : 4,
          );
          if (this.sequence) {
            this.renderer.shadowMap.needsUpdate = true;
            const frame = motionFrame(this.sequence, ms);
            this.host.dataset.effect = frame.f > 0 ? "quake" : "move";
            if (this.sequence.decisive) {
              this.camera.zoom = 1 + 0.125 * Math.sin(frame.f * Math.PI);
              this.camera.updateProjectionMatrix();
            }
          }
          this.sky.animate(this.skyTime);
          this.renderer.render(this.scene, this.camera);
        }
        this.frame = requestAnimationFrame(draw);
      };
      if (this.sequence || this.idle) this.frame = requestAnimationFrame(draw);
      return;
    }
    this.lastFrame = performance.now();
    const draw = (now: number) => {
      if (
        now - this.lastFrame >=
        (this.elapsed < duration ? 0 : this.quality.low ? 100 : 50)
      ) {
        if (this.elapsed < duration) this.sample(now - this.lastFrame);
        const before = this.elapsed;
        this.elapsed += Math.min(0.12, (now - this.lastFrame) / 1000);
        if (before < duration) this.renderer.shadowMap.needsUpdate = true;
        this.lastFrame = now;
        this.drawHome(Math.sin(this.elapsed / 4.8) * 0.106);
      }
      this.frame = requestAnimationFrame(draw);
    };
    this.frame = requestAnimationFrame(draw);
  }

  onChapter?: (n: number) => void;
  private shot = -1;
  cinema(play: boolean) {
    if (!this.demo || !this.motion) return;
    this.elapsed = play ? 0 : duration;
    this.renderer.shadowMap.needsUpdate = true;
    this.drawHome(0);
    this.animate();
  }
  private drawHome(orbit: number) {
    this.opening.animate(this.elapsed);
    this.sky.animate(this.elapsed);
    const cam = this.lens;
    direct(cam, this.elapsed, orbit);
    const scene = chapter(this.elapsed);
    if (this.shot !== scene) {
      this.shot = scene;
      this.onChapter?.(scene);
    }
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
  private resize(width: number, height: number) {
    const size = this.renderer.getSize(new Vector2());
    if (size.x !== width || size.y !== height)
      this.renderer.setSize(width, height);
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
      this.resize(width, height);
      canvas.style.left = width / 2 - bounds.left + "px";
      canvas.style.top = height / 2 - bounds.top + "px";
      this.lens.setViewOffset(w, h, -bounds.left, -bounds.top, width, height);
      this.lens.fov =
        (2 * Math.atan(Math.max(0.385, (0.411 * h) / w)) * 180) / Math.PI;
      this.lens.updateProjectionMatrix();
      this.sky.place(true, 0);
      this.drawHome(0);
      return;
    }
    this.resize(w, h);
    canvas.style.left = canvas.style.top = "50%";
    const cam = this.camera;
    cam.zoom = 1;
    if (!this.sequence) delete this.host.dataset.effect;

    // Only change the framing once an entire ring has gone. Keep all 64 grid
    // cells for navigation and collapse outside tracks without moving the center.
    const edge = Math.min(
      3,
      ...squares
        .filter(
          (i) => this.last && intact(this.sequence?.before ?? this.last, i),
        )
        .map(ring),
    );
    const { span, distance, elevation, scale, offset, focal, fov } = projection(
      w,
      h,
      edge,
    );
    const tracks = squares
      .slice(0, 8)
      .map((i) => (i < edge || i >= 8 - edge ? "0px" : "1fr"))
      .join(" ");
    this.overlay.style.gridTemplateRows = tracks;
    this.overlay.style.gridTemplateColumns = tracks;
    this.overlay.dataset.edge = String(edge);
    cam.fov = fov;
    cam.setViewOffset(w, h, 0, offset, w, h);
    this.sky.place(false, w / (2 * scale));
    this.sky.animate(this.skyTime);
    cam.position.set(
      0,
      Math.sin(elevation) * distance,
      Math.cos(elevation) * distance,
    );
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    this.overlay.style.width = this.overlay.style.height = scale * span + "px";
    this.overlay.style.top = "calc(50% - " + offset + "px)";
    this.overlay.style.transform =
      "translate(-50%, -50%) perspective(" +
      focal +
      "px) rotateX(" +
      (Math.PI / 2 - elevation) +
      "rad)";
    this.renderer.render(this.scene, cam);
  }
}
