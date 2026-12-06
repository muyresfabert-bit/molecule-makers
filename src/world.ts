import * as T from 'three';
import type { Lobe, Molecule } from './puzzles';

const sphere = new T.SphereGeometry(1, 32, 20);
const rod = new T.CylinderGeometry(.13, .13, 1, 16);
const up = new T.Vector3(0, 1, 0);
const color = (value: T.ColorRepresentation, roughness = .51) =>
  new T.MeshStandardMaterial({ color: value, roughness });

function orb(
  parent: T.Group, material: T.Material, x: number, y: number, z: number,
  width: number, height = width, depth = width,
) {
  const mesh = new T.Mesh(sphere, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  parent.add(mesh);
  return mesh;
}

function band(parent: T.Group, radius: number, tube: number, material: T.Material) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 10, 72), material);
  mesh.rotation.x = -Math.PI / 2;
  parent.add(mesh);
  return mesh;
}

function link(parent: T.Group, a: T.Vector3, b: T.Vector3, material: T.Material, width = 1) {
  const mesh = new T.Mesh(rod, material);
  const direction = b.clone().sub(a);
  mesh.position.copy(a).lerp(b, .5);
  mesh.scale.set(width, direction.length(), width);
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
  parent.add(mesh);
}

export function removeArt(root: T.Group) {
  const materials = new Set<T.Material>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse((item) => {
    if (!(item instanceof T.Mesh)) return;
    if (item.geometry !== sphere && item.geometry !== rod && !item.geometry.userData.gameArt) geometries.add(item.geometry);
    materials.add(item.material);
  });
  for (const material of materials) material.dispose();
  for (const geometry of geometries) geometry.dispose();
  root.removeFromParent();
}

export function moleculeArt(
  molecule: Pick<Molecule, 'lobes' | 'color'>,
  preview = false,
  lobeGeometry?: T.BufferGeometry,
) {
  const group = new T.Group();
  const pigment = new T.Color(molecule.color);
  const joints = preview
    ? new T.MeshBasicMaterial({ color: '#d6fffd', transparent: true, opacity: .19, depthWrite: false })
    : color(pigment.clone().multiplyScalar(.72));
  const center = new T.Vector3().fromArray(molecule.lobes[0].point);
  for (const [index, lobe] of molecule.lobes.entries()) {
    const point = new T.Vector3().fromArray(lobe.point);
    const tint = pigment.clone().lerp(new T.Color('#fff5eb'), index * .15);
    const surface = preview ? joints : color(tint, .25);
    if (!lobeGeometry) {
      orb(group, surface, ...lobe.point, lobe.radius);
    } else {
      const bead = new T.Mesh(lobeGeometry, surface);
      bead.position.copy(point);
      bead.scale.setScalar(lobe.radius);
      group.add(bead);
    }
    if (index) link(group, center, point, joints);
  }
  return group;
}

export function pocketArt(lobes: Lobe[], hue: string, cupGeometry?: T.BufferGeometry, lobeGeometry?: T.BufferGeometry) {
  const root = new T.Group();
  const shell = color(hue);
  const well = color('#263264');
  const rim = new T.MeshStandardMaterial({ color: '#b8ffe2', emissive: '#49cfb9', emissiveIntensity: .2 });
  for (const { point: [x, y, z], radius } of lobes) {
    const floor = -.78;
    const cup = cupGeometry
      ? new T.Mesh(cupGeometry, shell)
      : new T.Mesh(new T.SphereGeometry(radius * 1.13, 32, 16, 0, 2 * Math.PI, Math.PI / 2), shell);
    cup.position.set(x, y, z);
    root.add(cup);
    if (cupGeometry) {
      cup.scale.setScalar(radius);
    } else {
      const inner = new T.Mesh(
        new T.SphereGeometry(radius * .99, 30, 14, 0, 2 * Math.PI, Math.PI / 2),
        well,
      );
      inner.material.side = T.BackSide;
      inner.position.copy(cup.position);
      root.add(inner);
    }
    band(root, radius * 1.06, .043, rim).position.copy(cup.position);
    link(root, new T.Vector3(x, floor, z), new T.Vector3(x, y - radius * .73, z), shell, 1.55);
  }
  const ghost = moleculeArt({ lobes, color: '#d6fffd' }, true, lobeGeometry);
  root.add(ghost);
  return { root, ghost, rim };
}

export function star(parent: T.Group, x: number, y: number, z: number, size: number, material: T.Material) {
  const outline = new T.Shape();
  for (let index = 0; index < 10; index++) {
    const angle = Math.PI / 2 + index * Math.PI / 5;
    const radius = index % 2 ? .48 : 1;
    const point = [Math.cos(angle) * size * radius, Math.sin(angle) * size * radius] as const;
    if (index === 0) outline.moveTo(...point);
    else outline.lineTo(...point);
  }
  outline.closePath();
  const shape = new T.ExtrudeGeometry(outline, {
    depth: size * .32, bevelEnabled: true, bevelSegments: 3,
    bevelSize: size * .13, bevelThickness: size * .11, steps: 1,
  });
  const mesh = new T.Mesh(shape, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function lumiArt(model?: T.Group) {
  const root = new T.Group();
  const body = new T.Group();
  root.add(body);
  if (model) {
    const bounds = new T.Box3().setFromObject(model);
    const size = bounds.getSize(new T.Vector3());
    if (!bounds.isEmpty() && size.y > 0) {
      const center = bounds.getCenter(new T.Vector3());
      const scale = 2.15 / size.y;
      const framing = new T.Group();
      framing.scale.setScalar(scale);
      framing.position.set(-center.x * scale, -.95 - bounds.min.y * scale, -center.z * scale);
      framing.add(model);
      body.add(framing);
      return { kind: 'glb' as const, root, body };
    }
  }
  const custard = new T.MeshStandardMaterial({
    color: '#ffc34e', roughness: .31, emissive: '#ff9b41', emissiveIntensity: .07,
  });
  const blush = color('#ff8879');
  const eye = color('#252044', .25);
  const white = new T.MeshBasicMaterial({ color: '#fff9e6' });
  orb(body, custard, 0, 0, 0, 1.03, .91, .84);
  orb(body, custard, -.92, -.32, .04, .27, .3, .21).rotation.z = -.36;
  const wave = orb(body, custard, .93, -.27, .04, .26, .36, .21);
  wave.rotation.z = -.54;
  orb(body, custard, -.46, -.71, .34, .33, .24, .28);
  orb(body, custard, .46, -.71, .34, .33, .24, .28);
  const eyes = new T.Group();
  for (const x of [-.34, .34]) {
    const pupil = new T.Group();
    pupil.position.set(x, .13, .77);
    eyes.add(pupil);
    orb(pupil, eye, 0, 0, 0, .132, .177, .074);
    orb(pupil, white, -.032, .052, .065, .043);
  }
  body.add(eyes);
  orb(body, blush, -.53, -.11, .72, .14, .076, .033);
  orb(body, blush, .53, -.11, .72, .14, .076, .033);
  const smileLine = new T.QuadraticBezierCurve3(
    new T.Vector3(-.17, -.115, .83),
    new T.Vector3(0, -.31, .88),
    new T.Vector3(.17, -.115, .83),
  );
  body.add(new T.Mesh(new T.TubeGeometry(smileLine, 20, .036, 10, false), eye));
  const happy = orb(body, eye, 0, -.192, .84, .155, .104, .064);
  orb(body, custard, 0, .89, 0, .10, .25, .10);
  const crown = star(body, 0, 1.19, -.04, .25, color('#fff4a2', .24));
  return { kind: 'procedural' as const, root, body, eyes, happy, crown, wave, custard };
}

const themes = [
  { earth: '#534ca1', lawn: '#8a75c5', bloom: '#fda5ce', leaf: '#77dabb', base: '#7461b3', socket: '#5db8b2' },
  { earth: '#26597b', lawn: '#459a9b', bloom: '#b9f5ff', leaf: '#64cfec', base: '#3d7fa3', socket: '#63c7d3' },
  { earth: '#50458e', lawn: '#7d6ba9', bloom: '#feb18d', leaf: '#b2aafb', base: '#825aa0', socket: '#a18dd5' },
];

function plant(root: T.Group, x: number, y: number, z: number, scale: number, stem: T.Material, petal: T.Material) {
  const stalk = new T.Group();
  root.add(stalk);
  stalk.position.set(x, y, z);
  stalk.scale.setScalar(scale);
  const tip = new T.Vector3(.2, .58, 0);
  link(stalk, new T.Vector3(), tip, stem, .53);
  orb(stalk, stem, -.09, .22, .04, .25, .085, .14).rotation.z = .56;
  orb(stalk, petal, tip.x, tip.y, tip.z, .23, .21, .20);
  orb(stalk, petal, .30, .44, .11, .15);
  return stalk;
}

export function worldArt(index: number, compact: boolean, target: T.Vector3, home: T.Vector3) {
  const root = new T.Group();
  const theme = themes[index];
  const deep = color(theme.earth);
  const earth = color(theme.lawn);
  const lighter = color(theme.base);
  const leaves = color(theme.leaf);
  const flower = new T.MeshStandardMaterial({
    color: theme.bloom, emissive: theme.bloom, emissiveIntensity: .1, roughness: .39,
  });
  const span = compact ? 3.32 : 5.01;
  orb(root, deep, 0, -.73, .05, span, .58, 2.99);
  orb(root, lighter, 0, -.48, .05, span - .02, .45, 2.95);
  orb(root, earth, 0, -.27, .05, span - .17, .38, 2.78);
  const membrane = band(root, 1, .011, leaves);
  membrane.position.set(0, -.06, .05);
  membrane.scale.set(span - .34, 2.58, 1);
  const bridge = new T.Group();
  bridge.position.set(target.x, .1, target.z);
  root.add(bridge);
  orb(bridge, deep, 0, -.12, 0, 1.57, .30, 1.25);
  orb(bridge, lighter, 0, .025, 0, 1.49, .28, 1.19);
  const inlay = band(bridge, 1, .022, leaves);
  inlay.position.y = .225;
  inlay.scale.set(1.24, .91, 1);

  const pad = new T.Group();
  pad.position.set(home.x, .09, home.z);
  root.add(pad);
  orb(pad, lighter, 0, -.035, 0, .99, .21, .76);
  orb(pad, deep, 0, .07, 0, .84, .13, .637);
  const top = band(pad, .73, .036, leaves);
  top.scale.y = .82;
  top.position.y = .18;

  for (let i = 0; i < 30; i++) {
    const angle = i * Math.PI / 15;
    const x = Math.cos(angle) * (span - .53);
    const z = Math.sin(angle) * 2.52;
    orb(root, i % 3 ? lighter : leaves, x, -.11 + .07 * Math.sin(i), z, .057 + i % 4 * .022);
    if (i % 4 === 0) {
      plant(root, x * .97, -.045, z, .57 + .09 * (i % 5), leaves, flower);
    }
  }
  // Gather the reward animation around the pocket, where the player's gaze already is.
  const reaction = new T.Group();
  reaction.position.set(target.x, .18, target.z);
  root.add(reaction);
  const markers: T.Mesh[] = [];
  const gate: T.Mesh[] = [];
  let neighbor: T.Mesh | undefined;
  if (index === 0) {
    for (const [x, z] of [[-1.2, -.65], [-.79, -1.01], [.98, -.92], [1.2, -.4]]) {
      plant(reaction, x, 0, z, 1.06, leaves, flower);
    }
  } else if (index === 1) {
    const arch = band(reaction, 1, .14, leaves);
    arch.position.set(.1, 1.05, -1.09);
    arch.rotation.set(.02, -.18, 0);
    arch.scale.set(.96, .97, 1);
    for (const side of [-1, 1]) {
      gate.push(orb(reaction, lighter, .1 + side * .32, .95, -1.11, .38, .68, .10));
    }
    for (let i = 0; i < 8; i++) markers.push(orb(reaction, flower, 0, 0, 0, .075 + .018 * i));
  } else {
    const antenna = new T.Group();
    reaction.add(antenna);
    antenna.position.set(.47, .82, -1.22);
    orb(antenna, leaves, 0, 0, 0, .22, .81, .21);
    orb(antenna, flower, 0, .8, 0, .42);
    for (let i = 0; i < 3; i++) {
      const pulse = band(antenna, .44 + i * .12, .026, flower);
      pulse.position.y = .80 + i * .09;
      markers.push(pulse);
    }
    neighbor = orb(reaction, new T.MeshStandardMaterial({
      color: '#b187d1', roughness: .35, emissive: '#ff9f79', emissiveIntensity: .03,
    }), -1.5, .52, -1.35, .38, .33, .37);
  }
  markers.forEach((marker) => { marker.visible = false; });

  const loose = new T.Group();
  root.add(loose);
  const haze = new T.MeshBasicMaterial({ color: theme.leaf, transparent: true, opacity: .22, depthWrite: false });
  for (let i = 0; i < 36; i++) {
    const x = Math.sin(i * 68.47) * 10.5;
    const z = -2.1 + Math.cos(i * 12.7) * 6.9;
    const y = .33 + (i % 7) * .51;
    if (Math.abs(x) < 3.1 && z > -2.9) continue;
    orb(loose, haze, x, y, z, .02 + i % 9 * .02);
  }
  return { root, flower, markers, gate, neighbor };
}
