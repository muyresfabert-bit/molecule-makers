import { BufferGeometry, Group, Mesh, Vector3 } from 'three';

export interface GameArt {
  lobe?: BufferGeometry;
  cup?: BufferGeometry;
  lumi?: Group;
}

const models = import.meta.glob<string>([
  './art/molecule-lobe.glb', './art/protein-cup.glb', './art/lumi.glb',
], {
  eager: true, import: 'default', query: '?url',
});

export async function loadGameArt(): Promise<GameArt> {
  const lobeUrl = models['./art/molecule-lobe.glb'];
  const cupUrl = models['./art/protein-cup.glb'];
  const lumiUrl = models['./art/lumi.glb'];
  if (!lobeUrl && !cupUrl && !lumiUrl) return {};
  const [{ GLTFLoader }, { mergeGeometries }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/utils/BufferGeometryUtils.js'),
  ]);
  const loader = new GLTFLoader();

  async function read(url: string | undefined, cup: boolean) {
    if (!url) return;
    const { scene } = await loader.loadAsync(url);
    scene.updateMatrixWorld(true);
    const parts: BufferGeometry[] = [];
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const original = node.geometry as BufferGeometry;
      const geometry = original.index ? original.toNonIndexed() : original.clone();
      for (const name of Object.keys(geometry.attributes)) {
        if (name !== 'position' && name !== 'normal') geometry.deleteAttribute(name);
      }
      if (!geometry.hasAttribute('normal')) geometry.computeVertexNormals();
      parts.push(geometry.applyMatrix4(node.matrixWorld));
    });
    if (!parts.length) throw new Error('No GLB mesh geometry');
    const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts);
    if (!geometry) throw new Error('Could not merge GLB meshes');
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox!;
    const size = bounds.getSize(new Vector3());
    if (![size.x, size.y, size.z].every((axis) => Number.isFinite(axis) && axis > 0)) {
      throw new Error('Invalid GLB mesh bounds');
    }
    const center = bounds.getCenter(new Vector3());
    if (cup) {
      geometry.translate(-center.x, -bounds.max.y, -center.z);
      geometry.scale(2.34 / size.x, 1.55 / size.y, 2.34 / size.z);
    } else {
      geometry.translate(-center.x, -center.y, -center.z);
      geometry.scale(2 / size.x, 2 / size.y, 2 / size.z);
    }
    geometry.computeBoundingSphere();
    geometry.userData.gameArt = true;
    return geometry;
  }

  function optional<T>(result: PromiseSettledResult<T>): T | undefined {
    if (result.status === 'fulfilled') return result.value;
    console.warn('A game model could not be loaded.', result.reason);
    return undefined;
  }

  const [lobe, cup, lumi] = await Promise.allSettled([
    read(lobeUrl, false),
    read(cupUrl, true),
    lumiUrl ? loader.loadAsync(lumiUrl).then(({ scene }) => scene) : undefined,
  ]);
  return { lobe: optional(lobe), cup: optional(cup), lumi: optional(lumi) };
}
