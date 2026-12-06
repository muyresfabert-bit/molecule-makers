import * as T from 'three';
import { assistedFit, type Fit, type Molecule, type Station } from './puzzles';
import type { GameArt } from './game-art';
import { lumiArt, moleculeArt, pocketArt, removeArt, star, worldArt } from './world';

type Move = { from: T.Vector3; rotation: T.Quaternion; start: number; duration: number };
const eased = (t: number) => 1 - (1 - T.MathUtils.clamp(t, 0, 1)) ** 3;

export class Lab {
  private renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera();
  private ray = new T.Raycaster();
  private field = new T.Plane(new T.Vector3(0, 1, 0), -1.02);
  private target = new T.Vector3();
  private home = new T.Vector3();
  private rawPosition = new T.Vector3();
  private exact = new T.Quaternion();
  private readyPose = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 18);
  private pose = new T.Quaternion();
  private lumi: ReturnType<typeof lumiArt>;
  private lumiShadow = new T.Mesh(new T.PlaneGeometry(2.35, 1.65), new T.MeshBasicMaterial({
    color: '#271e46', transparent: true, depthWrite: false, opacity: .27,
  }));
  private reward = new T.Group();
  private particles = new T.Group();
  private world?: ReturnType<typeof worldArt>;
  private pocket?: ReturnType<typeof pocketArt>;
  private piece?: T.Group;
  private practicePiece?: T.Group;
  private station?: Station;
  private molecule?: Molecule;
  private level = 0;
  private active = false;
  private flipped = false;
  private demoStart = 0;
  private solvedAt = 0;
  private retryAt = 0;
  private compact = false;
  private lastFrame = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private drag?: { id: number; x: number; y: number; offset: T.Vector3; moved: boolean };
  private move?: Move;
  private pieceAnchor: HTMLElement;
  private pocketAnchor: HTMLElement;
  private homeAnchor: HTMLElement;
  private demo: HTMLElement;
  private trail: HTMLElement;

  constructor(
    private stage: HTMLElement,
    private onFit: (fit: Fit) => void,
    private onFlip: (flipped: boolean) => void,
    private art: GameArt,
  ) {
    this.lumi = lumiArt(this.art.lumi);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.07;
    const canvas = this.renderer.domElement;
    canvas.dataset.lobeMesh = this.art.lobe ? 'glb' : 'procedural';
    canvas.dataset.cupMesh = this.art.cup ? 'glb' : 'procedural';
    canvas.dataset.lumiMesh = this.lumi.kind;
    canvas.setAttribute('aria-label', 'Lumi’s 3D world');
    canvas.setAttribute('aria-describedby', 'keyboard-help');
    canvas.tabIndex = 0;
    this.stage.prepend(canvas);
    this.pieceAnchor = stage.querySelector('[data-testid="piece-anchor"]')!;
    this.pocketAnchor = stage.querySelector('[data-testid="pocket-anchor"]')!;
    this.homeAnchor = stage.querySelector('[data-testid="home-anchor"]')!;
    this.demo = stage.querySelector('[data-testid="drag-demo"]')!;
    this.trail = stage.querySelector('.demo-path')!;

    this.scene.add(new T.HemisphereLight('#e8ecff', '#9082d1', 2.35));
    const key = new T.DirectionalLight('#ffe9c7', 3.0);
    key.position.set(-4, 7, 5);
    const fill = new T.DirectionalLight('#b7c7ff', 1.85);
    fill.position.set(5, 3, -3);
    const shadowImage = document.createElement('canvas');
    shadowImage.width = shadowImage.height = 64;
    const shadowInk = shadowImage.getContext('2d')!;
    const falloff = shadowInk.createRadialGradient(32, 32, 3, 32, 32, 32);
    falloff.addColorStop(0, '#ffffff');
    falloff.addColorStop(1, '#ffffff00');
    shadowInk.fillStyle = falloff;
    shadowInk.fillRect(0, 0, 64, 64);
    this.lumiShadow.material.map = new T.CanvasTexture(shadowImage);
    this.lumiShadow.rotation.x = -Math.PI / 2;
    this.scene.add(key, fill, this.lumi.root, this.lumiShadow, this.reward, this.particles);
    this.lumi.root.rotation.y = .14;

    const gold = new T.MeshStandardMaterial({
      color: '#ffcd67', emissive: '#ff9a20', emissiveIntensity: .35, roughness: .28,
    });
    const glitter = new T.MeshBasicMaterial({ color: '#ffef9f' });
    star(this.reward, 0, 0, 0, .42, gold);
    const geometry = new T.IcosahedronGeometry(.063, 0);
    for (let i = 0; i < 22; i++) this.particles.add(new T.Mesh(geometry, glitter));
    this.reward.visible = this.particles.visible = false;

    canvas.addEventListener('pointerdown', this.pointerDown);
    canvas.addEventListener('pointermove', this.pointerMove);
    canvas.addEventListener('pointerup', this.pointerEnd);
    canvas.addEventListener('pointercancel', this.pointerEnd);
    canvas.addEventListener('lostpointercapture', this.pointerEnd);
    canvas.addEventListener('keydown', this.keyDown);
    new ResizeObserver(this.resize).observe(stage);
    this.resize();
    requestAnimationFrame(this.tick);
  }

  reset(station: Station, index: number) {
    this.releasePointer();
    this.station = station;
    this.level = index;
    this.active = false;
    this.solvedAt = 0;
    this.retryAt = 0;
    this.stage.classList.remove('magnetized', 'holding');
    this.reward.visible = this.particles.visible = false;
    this.stopDemo();
    if (this.practicePiece) removeArt(this.practicePiece);
    this.practicePiece = undefined;
    if (this.pocket) removeArt(this.pocket.root);
    this.pocket = pocketArt(station.pocket, ['#4bb8a6', '#459eac', '#8859be'][index], this.art.cup, this.art.lobe);
    this.scene.add(this.pocket.root);
    this.layout();
    this.select(station.molecules[0]);
    if (index === 0) this.showDemo();
    this.draw();
  }

  select(molecule: Molecule) {
    if (!this.station || this.active) return;
    this.releasePointer();
    if (this.piece) removeArt(this.piece);
    this.molecule = molecule;
    this.piece = moleculeArt(molecule, false, this.art.lobe);
    this.flipped = false;
    this.pose.copy(this.station.axis ? this.station.start : this.readyPose);
    this.rawPosition.copy(this.home);
    this.piece.position.copy(this.home);
    this.piece.quaternion.copy(this.pose);
    this.move = undefined;
    this.scene.add(this.piece);
    this.onFlip(false);
    this.draw();
  }

  flip() {
    if (!this.station?.axis || !this.piece || this.active || this.drag) return;
    this.flipped = !this.flipped;
    this.pose.copy(this.flipped ? this.readyPose : this.station.start);
    this.easeTo(250);
    this.onFlip(this.flipped);
  }

  showDemo() {
    if (!this.molecule || this.active || this.drag) return;
    if (!this.practicePiece) {
      this.practicePiece = moleculeArt(this.molecule, true, this.art.lobe);
      this.scene.add(this.practicePiece);
    }
    this.demo.hidden = false;
    this.trail.hidden = false;
    this.demoStart = performance.now();
    this.traceDemo();
  }

  private stopDemo() {
    this.demo.hidden = true;
    this.trail.hidden = true;
    if (this.practicePiece) this.practicePiece.visible = false;
  }

  private releasePointer() {
    const id = this.drag?.id;
    this.drag = undefined;
    if (id !== undefined && this.renderer.domElement.hasPointerCapture(id)) {
      this.renderer.domElement.releasePointerCapture(id);
    }
    this.stage.classList.remove('holding', 'magnetized');
  }

  private layout() {
    this.target.set(this.compact ? 1.28 : 2.05, 1.02, -.58);
    this.home.set(this.compact ? -.78 : -.76, 1.02, 1.95);
    this.lumi.root.position.set(this.compact ? -1.73 : -2.62, 1.03, -.76);
    this.lumiShadow.position.set(this.lumi.root.position.x, .09, this.lumi.root.position.z);
    if (!this.station) return;
    this.pocket!.root.position.copy(this.target);
    if (this.world) removeArt(this.world.root);
    this.world = worldArt(this.level, this.compact, this.target, this.home);
    this.scene.add(this.world.root);
    this.releasePointer();
    this.move = undefined;
    this.rawPosition.copy(this.active ? this.target : this.home);
    if (this.active && this.piece) this.piece.position.copy(this.target);
  }

  private resize = () => {
    const { clientWidth: width, clientHeight: height } = this.stage;
    if (!width || !height) return;
    const compact = width < 720;
    const pixelRatio = Math.min(devicePixelRatio, compact ? 1.5 : 1.7);
    if (pixelRatio !== this.renderer.getPixelRatio()) this.renderer.setPixelRatio(pixelRatio);
    if (this.compact !== compact) {
      this.compact = compact;
      this.layout();
    }
    const aspect = width / height;
    const viewWidth = Math.max(compact ? 7.2 : 11.6, aspect * (compact ? 4.85 : 5.35));
    const focusY = compact ? .43 : .49;
    this.camera.position.set(.18, 5.9 + focusY, 9.9);
    this.camera.lookAt(0, focusY, 0);
    this.camera.left = -viewWidth / 2;
    this.camera.right = viewWidth / 2;
    this.camera.top = viewWidth / aspect / 2;
    this.camera.bottom = -this.camera.top;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.draw();
    this.traceDemo();
  };

  private screen(point: T.Vector3) {
    const view = point.clone().project(this.camera);
    return { x: (view.x + 1) / 2, y: (1 - view.y) / 2 };
  }

  private pin(el: HTMLElement, point: T.Vector3) {
    const { x, y } = this.screen(point);
    el.style.left = (x * 100) + '%';
    el.style.top = (y * 100) + '%';
  }

  private traceDemo() {
    if (this.demo.hidden) return;
    const a = this.screen(this.home);
    const b = this.screen(this.target);
    const x = (b.x - a.x) * this.stage.clientWidth;
    const y = (b.y - a.y) * this.stage.clientHeight;
    this.pin(this.trail, this.home.clone().lerp(this.target, .24));
    this.trail.style.width = (Math.hypot(x, y) * .57) + 'px';
    this.trail.style.transform = 'rotate(' + Math.atan2(y, x) + 'rad)';
  }

  private draw() {
    this.renderer.render(this.scene, this.camera);
    if (this.piece) this.pin(this.pieceAnchor, this.piece.position);
    this.pin(this.pocketAnchor, this.target);
    this.pin(this.homeAnchor, this.home);
  }

  private tick = (now: number) => {
    requestAnimationFrame(this.tick);
    if ((!this.piece || document.hidden) || now - this.lastFrame < 28) return;
    this.lastFrame = now;
    const time = now / 1000;
    const reduced = this.reduced.matches;
    const reactionTime = reduced ? 1050 : now - this.solvedAt;
    const cue = this.active ? Math.min(1, reactionTime / 1050) : 0;
    const body = this.lumi.body;
    const bounce = this.active ? Math.sin(cue * Math.PI) : 0;
    const retry = this.retryAt ? Math.max(0, 1 - (now - this.retryAt) / 540) : 0;
    body.position.y = reduced ? 0 : .035 + Math.sin(time * 2.25) * .032 + bounce * .42;
    body.rotation.x = reduced ? 0 : .13 * Math.sin(retry * Math.PI);
    body.rotation.y = reduced ? 0 : .13 * Math.sin(time * 1.28) - (this.drag ? .20 : 0);
    body.rotation.z = reduced ? 0 : Math.sin(time * 1.8) * .035 + .13 * bounce;
    body.scale.set(1 - .045 * bounce, 1 + .075 * bounce, 1 - .045 * bounce);
    this.lumiShadow.scale.setScalar(1 - .16 * bounce);
    this.lumiShadow.material.opacity = .27 - bounce * .09;
    if (this.lumi.kind === 'procedural') {
      this.lumi.crown.rotation.y = reduced ? 0 : Math.sin(time * 2.2) * .31;
      this.lumi.wave.rotation.z = -.54 - cue * .9 + (reduced ? 0 : Math.sin(time * 4) * cue * .24);
      this.lumi.eyes.scale.y = !reduced && time % 4.9 < .14 ? .15 : 1;
      this.lumi.happy.visible = this.active;
      this.lumi.custard.emissiveIntensity = this.active ? .21 : .07;
    }

    if (!this.demo.hidden) {
      const phase = reduced ? .51 : eased(((now - this.demoStart) % 2700 - 380) / 1750);
      const point = this.home.clone().lerp(this.target, phase);
      this.pin(this.demo, point);
      const fade = !reduced && (now - this.demoStart) % 2700 > 2270;
      this.demo.classList.toggle('fading', fade);
      if (this.practicePiece) {
        this.practicePiece.position.copy(point);
        this.practicePiece.quaternion.copy(this.readyPose).slerp(this.exact, phase);
        this.practicePiece.visible = !reduced && !fade && phase > .08 && phase < .95;
      }
    }

    if (this.move) {
      const weight = reduced ? 1 : eased((now - this.move.start) / this.move.duration);
      this.piece.position.copy(this.move.from).lerp(this.rawPosition, weight);
      this.piece.quaternion.copy(this.move.rotation).slerp(this.pose, weight);
      if (weight === 1) this.move = undefined;
    } else if (!this.drag) {
      this.piece.position.copy(this.rawPosition);
      this.piece.quaternion.copy(this.pose);
    }
    if (this.active) this.animateReward(cue, time);
    this.draw();
  };

  private animateReward(cue: number, time: number) {
    const reduced = this.reduced.matches;
    this.reward.position.copy(this.target).add(new T.Vector3(.09, reduced ? 1.45 : .6 + 1.28 * eased(cue), .3));
    this.reward.scale.setScalar(reduced ? 1 : .4 + eased(cue) * .6);
    this.reward.rotation.y = reduced ? 0 : Math.sin(time * 2.1) * .45;
    this.particles.visible = !reduced && cue < 1;
    for (const [index, spark] of this.particles.children.entries()) {
      const angle = index * 2.399;
      const radius = .24 + cue * (1.28 + index % 4 * .25);
      spark.position.set(this.target.x + Math.cos(angle) * radius, 1.05 + cue * (1 + index % 5 * .19), this.target.z + Math.sin(angle) * radius);
      spark.scale.setScalar(1.2 - cue);
    }
    if (!this.world) return;
    this.world.flower.emissiveIntensity = .48;
    this.world.gate.forEach((door, index) => {
      door.position.x = .1 + (index === 0 ? -1 : 1) * (.32 + .64 * eased(cue));
    });
    if (this.world.neighbor && this.world.neighbor.material instanceof T.MeshStandardMaterial) {
      this.world.neighbor.material.emissiveIntensity = .13 + .8 * eased(cue);
    }
    for (const [i, marker] of this.world.markers.entries()) {
      marker.visible = true;
      if (this.level === 1) {
        const phase = reduced ? i / 8 : (time * .45 + i / 8) % 1;
        marker.position.set(-1.1 + phase * 2.65, .36 + phase * 1.65, -1.19 + Math.sin(i) * .2);
      } else if (i < 3) {
        const scale = reduced ? 1 : .82 + .45 * Math.sin(time * 3.2 - i);
        marker.scale.set(scale, scale, scale);
      }
    }
  }

  private evaluate(point: T.Vector3) {
    return assistedFit(this.molecule!.lobes, this.station!.pocket, this.pose, point.clone().sub(this.target));
  }

  private easeTo(duration: number) {
    this.move = {
      from: this.piece!.position.clone(),
      rotation: this.piece!.quaternion.clone(),
      start: performance.now(), duration,
    };
  }

  private drop() {
    const result = this.evaluate(this.rawPosition);
    if (result === 'match') {
      this.active = true;
      this.solvedAt = performance.now();
      this.rawPosition.copy(this.target);
      this.pose.copy(this.exact);
      this.pocket!.ghost.visible = false;
      this.pocket!.rim.emissiveIntensity = 1.25;
      this.reward.visible = true;
      this.stopDemo();
    } else {
      this.retryAt = performance.now();
      this.rawPosition.copy(this.home);
      this.pocket!.rim.emissiveIntensity = .2;
    }
    this.easeTo(result === 'match' ? 250 : 230);
    this.onFit(result);
  }

  private cast(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ray.setFromCamera(new T.Vector2(
      (clientX - rect.left) / rect.width * 2 - 1,
      1 - (clientY - rect.top) / rect.height * 2,
    ), this.camera);
    return this.ray.ray.intersectPlane(this.field, new T.Vector3());
  }

  private pointerDown = (event: PointerEvent) => {
    if (this.active || this.drag || event.button !== 0 || !this.piece) return;
    const point = this.cast(event.clientX, event.clientY);
    if (!point || (point.distanceTo(this.piece.position) > .76 && !this.ray.intersectObject(this.piece, true).length)) return;
    this.stopDemo();
    this.move = undefined;
    this.rawPosition.copy(this.piece.position);
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, offset: this.rawPosition.clone().sub(point), moved: false };
    this.renderer.domElement.setPointerCapture(event.pointerId);
    this.stage.classList.add('holding');
  };

  private pointerMove = (event: PointerEvent) => {
    if (this.drag?.id !== event.pointerId || !this.piece) return;
    if (Math.hypot(event.clientX - this.drag.x, event.clientY - this.drag.y) > 7) this.drag.moved = true;
    if (!this.drag.moved) return;
    const point = this.cast(event.clientX, event.clientY);
    if (!point) return;
    this.rawPosition.copy(point).add(this.drag.offset);
    this.piece.position.copy(this.rawPosition);
    this.piece.quaternion.copy(this.pose);
    const close = this.evaluate(this.rawPosition) === 'match';
    if (close) {
      this.piece.position.lerp(this.target, .52);
      this.piece.quaternion.slerp(this.exact, .57);
    }
    this.stage.classList.toggle('magnetized', close);
    this.pocket!.rim.emissiveIntensity = close ? 1.28 : .2;
  };

  private pointerEnd = (event: PointerEvent) => {
    if (this.drag?.id !== event.pointerId) return;
    const moved = this.drag.moved;
    this.releasePointer();
    if (event.type === 'pointerup' && moved) {
      this.drop();
    } else if (event.type === 'pointerup') {
      this.flip();
      if (!this.station?.axis && this.level === 0) this.showDemo();
    } else {
      this.rawPosition.copy(this.home);
      this.pocket!.rim.emissiveIntensity = .2;
      this.easeTo(200);
    }
  };

  private keyDown = (event: KeyboardEvent) => {
    if (this.active || !this.piece || this.drag) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    this.stopDemo();
    if (event.key === 'Enter') {
      this.drop();
      return;
    }
    if (event.key === ' ') {
      this.flip();
      return;
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    const view = this.screen(this.rawPosition);
    const step = Math.min(rect.width * .067, 26);
    const dx = event.key === 'ArrowRight' ? step : event.key === 'ArrowLeft' ? -step : 0;
    const dy = event.key === 'ArrowDown' ? step : event.key === 'ArrowUp' ? -step : 0;
    const x = T.MathUtils.clamp(view.x * rect.width + dx, 18, rect.width - 18);
    const y = T.MathUtils.clamp(view.y * rect.height + dy, 18, rect.height - 18);
    const point = this.cast(rect.left + x, rect.top + y);
    if (point) {
      this.move = undefined;
      this.rawPosition.copy(point);
      this.piece.position.copy(point);
      this.draw();
    }
  };
}
