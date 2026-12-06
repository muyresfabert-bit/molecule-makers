import { Quaternion, Vector3 } from 'three';

export interface Lobe {
  point: [number, number, number];
  radius: number;
}

export interface Molecule {
  name: string;
  color: string;
  lobes: Lobe[];
}

const lobe = (x: number, y: number, z: number, radius: number): Lobe => ({
  point: [x, y, z],
  radius,
});

const berry: Molecule = {
  name: 'Berry Trio', color: '#ff826c',
  lobes: [lobe(0, 0, 0, .45), lobe(-.68, 0, -.32, .36), lobe(.55, 0, -.57, .27)],
};
const fin: Molecule = {
  name: 'Bubble Fin', color: '#a68bfd',
  lobes: [lobe(0, 0, 0, .44), lobe(-.65, .30, -.38, .32), lobe(.47, .63, -.39, .25)],
};
const sprout: Molecule = {
  name: 'Orbit Sprout', color: '#ffb848',
  lobes: [lobe(0, 0, 0, .44), lobe(-.62, .46, -.42, .32), lobe(.32, .7, .43, .23)],
};
const fan: Molecule = {
  name: 'Flat Fan', color: sprout.color,
  lobes: sprout.lobes.map(({ point: [x, , z], radius }) => lobe(x, 0, z, radius)),
};
const tail: Molecule = {
  name: 'Long Tail', color: sprout.color,
  lobes: [lobe(0, 0, 0, .44), lobe(-.8, .15, -.53, .32), lobe(.54, .15, .48, .23)],
};

const quarter = Math.PI / 2;
export const turnAxis = new Vector3(0, 1, 0);
export const tipAxis = new Vector3(1, 0, 0);
export const turn = (axis: Vector3, steps: number) =>
  new Quaternion().setFromAxisAngle(axis, steps * quarter);

export const stations = [
  {
    title: 'Spark Garden',
    task: 'I’m Lumi! Drag the spark into its pocket.',
    reward: 'Lumi lights up!',
    celebrate: 'You brought the Spark Garden back to life.',
    clue: 'Ask your explorer where the big bump goes.',
    question: 'What else fits just right when you line up its shape?',
    pocket: berry.lobes,
    molecules: [berry],
    start: new Quaternion(),
    axis: null,
  },
  {
    title: 'Bubble Passage',
    task: 'Open the bubble gate. Flip the piece to fit.',
    reward: 'The gate is open!',
    celebrate: 'Now bubbles can flow through the passage.',
    clue: 'Find the highest cup. Which way should the small bump point?',
    question: 'What changed about the small bump when you flipped it?',
    pocket: fin.lobes,
    molecules: [fin],
    start: turn(tipAxis, -1),
    axis: tipAxis,
  },
  {
    title: 'Signal Reef',
    task: 'Find the piece that can send Lumi’s message.',
    reward: 'Message sent!',
    celebrate: 'The signal reached a cell on the other side of the reef.',
    clue: 'The flat piece has the right outline. Which one has the right heights?',
    question: 'Which raised bump helped you find the right piece?',
    pocket: sprout.lobes,
    molecules: [fan, tail, sprout],
    start: turn(turnAxis, 1),
    axis: turnAxis,
  },
];

export type Station = typeof stations[number];
export type Fit = 'match' | 'position' | 'orientation' | 'shape';

const lobePosition = new Vector3();
const socketPosition = new Vector3();
const identity = new Quaternion();

function aligned(shape: Lobe[], pocket: Lobe[], orientation: Quaternion, offset: Vector3) {
  return shape.length === pocket.length && pocket.every((socket) => {
    socketPosition.fromArray(socket.point);
    return shape.some((piece) =>
      Math.abs(piece.radius - socket.radius) < .015 &&
      lobePosition.fromArray(piece.point).applyQuaternion(orientation).add(offset)
        .distanceTo(socketPosition) < .25,
    );
  });
}

export function checkFit(shape: Lobe[], pocket: Lobe[], orientation: Quaternion, offset: Vector3): Fit {
  if (offset.length() > .45) return 'position';
  if (aligned(shape, pocket, orientation, offset)) return 'match';
  const centered = new Vector3();
  if (!aligned(shape, pocket, identity, centered)) return 'shape';
  return aligned(shape, pocket, orientation, centered) ? 'position' : 'orientation';
}

const center = new Vector3();
const snapDistance = .78;
const snapAngle = Math.PI / 12;

export function assistedFit(shape: Lobe[], pocket: Lobe[], orientation: Quaternion, offset: Vector3): Fit {
  if (offset.length() > snapDistance) return 'position';
  const centeredFit = checkFit(shape, pocket, identity, center);
  if (centeredFit !== 'match') return centeredFit;
  if (orientation.angleTo(identity) <= snapAngle) return centeredFit;
  return checkFit(shape, pocket, orientation, offset) === 'match' ? 'match' : 'orientation';
}
