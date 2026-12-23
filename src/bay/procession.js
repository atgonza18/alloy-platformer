// A crowd the size of a few pixels still has to march, lift a lantern, and
// cheer with the town. Keep the same pose, dye slots and material programs
// as the close rigs. One batch per silhouette, no impostor textures.
import { Kit, MAT, slot, at, turn, rod, ball, crowdMesh, thingMesh, detail } from './tin.js';

export function procession(root, paint, count) {
  const kit = new Kit();
  const line = crowdMesh(paint, count, 0, false);
  detail(1);
  kit.add(turn([[.179, .205], [.098, .5]], 6), slot(0), MAT.coat);
  kit.add(at(ball([.175, .155, .16], 5, 3), 0, .622, 0), slot(3), MAT.face, 1);
  kit.add(at(turn([[.152, 0], [.116, .151], [.001, .184]], 5),
    0, .716, -.006, -.13), slot(2), MAT.hat, 4);
  for (const side of [-1, 1]) {
    kit.add(rod([side * .10, .45, 0], [side * .18, .245, .014], .04, .032, 3),
      slot(0, .92), MAT.enamel, side < 0 ? 2 : 3);
    kit.add(rod([side * .066, .237, 0], [side * .066, .012, .026], .037, .049, 3),
      slot(5), MAT.rubber, side < 0 ? 5 : 6);
  }
  // tin.js packs the joint in fin.w on people to fit the WebGL attribute limit.
  // Replace only static attributes in this batch. Never edit tin's shared body.
  const body = kit.bake(), { bone, fin } = body.attributes;
  for (let i = 0; i < fin.count; i++) fin.setW(i, bone.getX(i));
  const dst = line.mesh.geometry;
  for (const key of ['position', 'normal', 'color', 'fin']) dst.setAttribute(key, body.attributes[key]);
  dst.setIndex(body.index);
  line.tris = body.index.count / 3;

  // Same two colours, curved crown and contrasting hem as the full parasol.
  kit.add(turn([[.476, .553], [.303, .705], [.001, .802]], 8), slot(0), MAT.cloth);
  kit.add(turn([[.482, .514], [.476, .553]], 8), slot(1), MAT.cloth);
  kit.add(rod([0, 0, 0], [0, .795, 0], .009, .008, 3), [.82, .55, .16], MAT.metal);
  const canopy = thingMesh(paint, kit.bake(), count, { double: true, key: 'D' });

  // Paper globes double for balloons and the pinpoints of light at the quay.
  kit.add(ball([.109, .112, .109], 5, 3), slot(0), [10, 0, .8, 1.7]);
  const glints = thingMesh(paint, kit.bake(), count);
  line.mesh.name = 'folk-procession';
  canopy.mesh.name = 'folk-parasols';
  glints.mesh.name = 'folk-glints';
  root.add(line.mesh, canopy.mesh, glints.mesh);
  return { line, canopy, glints };
}
