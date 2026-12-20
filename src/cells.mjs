import { BufferGeometry, BufferAttribute } from 'three';

// Batch already placed scenery, including triangle soup and indexed meshes.
// Preserve all authored vertices (including hard seams) at their original
// precision. Preallocate the indices to avoid a second, boxed JS array.
export function mergeCell(pieces, attributes, stats) {
  let vertices = 0, count = 0;
  for (const g of pieces) {
    const n = g.attributes.position.count;
    vertices += n;
    count += g.index ? g.index.count : n;
  }
  // 65535 is reserved for primitive restart in WebGL 2.
  const idx = vertices <= 65535 ? new Uint16Array(count) : new Uint32Array(count);
  const geometry = new BufferGeometry();
  let bytes = idx.byteLength;
  for (const name of attributes) {
    // Preserve packed texture coordinates when combining scenery.
    const first = pieces[0].attributes[name], size = first.itemSize;
    const ArrayType = first.array.constructor;
    const array = new ArrayType(vertices*size);
    bytes += array.byteLength;
    geometry.setAttribute(name,new BufferAttribute(array,size,first.normalized));
  }
  let offset = 0, k = 0;
  for (const g of pieces) {
    const n = g.attributes.position.count;
    for (const name of attributes) {
      const attr = g.attributes[name];
      geometry.attributes[name].array.set(attr.array,offset*attr.itemSize);
    }
    if (g.index) {
      const src=g.index.array;
      for(let j=0;j<src.length;j++) idx[k++]=offset+src[j];
    } else {
      for(let j=0;j<n;j++) idx[k++]=offset+j;
    }
    offset += n;
  }
  geometry.setIndex(new BufferAttribute(idx,1));
  stats.bytes += bytes;
  stats.vertices += vertices;
  stats.triangles += count/3;
  return geometry;
}
