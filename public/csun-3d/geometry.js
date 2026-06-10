/**
 * CSUN dual-view tube-letter logo — mesh generator.
 *
 * Inspired by John Banks' 1975 ferro-cement sculpture at California State
 * University, Northridge: four organic tube letters that read "csun" from
 * one direction and, because every letter sweeps diagonally through depth,
 * read "csun" again from a second viewing direction 90 degrees around.
 *
 * Pure math, zero dependencies. Used by the browser viewer (public/csun-3d)
 * and by scripts/generate-csun-stl.mjs. All sizes are millimetres.
 *
 * How the trick works: each letter's skeleton stroke (x(t), y(t)) is given a
 * depth coordinate z(t) = shear * x(t), i.e. the letter is sheared 45 deg
 * through depth. Its silhouette along -z is the letter (x, y); its silhouette
 * along +x is (z, y) = the same letter again. Letters are then spaced along
 * the (spacingX, spacingZ) diagonal so both views lay them out left-to-right.
 * An "organic wobble" is split evenly between x and z (+d / -d) so both
 * silhouettes stay equally readable while the tubes get the hand-formed,
 * tangled look of the sculpture.
 */

export const defaultParams = {
  letterHeight: 50, // cap-to-base letter height, mm
  tubeRadius: 6, // tube (stroke) radius, mm
  spacingX: 46, // letter pitch along the front-view axis, mm
  spacingZ: 44, // letter pitch through depth (side-view axis), mm
  shear: 1.0, // depth shear; 1 = side view reads at full letter width
  wobble: 3.5, // organic out-of-plane wobble amplitude, mm
  wobbleFreq: 1.5, // wobble cycles per letter stroke
  withBase: true,
  baseThickness: 8, // plank thickness, mm
  baseMargin: 6, // plank outline margin around the letters, mm
  embed: 4, // how deep tube bottoms sink into the plank, mm
  pathSamples: 96, // samples along each letter stroke
  radialSegments: 28, // tube cross-section segments
  capRings: 8, // rings in each hemispherical end cap
};

/* ------------------------------------------------------------------ */
/* Letter skeletons                                                    */
/* ------------------------------------------------------------------ */

function arcPoints(cx, cy, rx, ry, degFrom, degTo, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = ((degFrom + ((degTo - degFrom) * i) / (n - 1)) * Math.PI) / 180;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}

// Control points (Catmull-Rom) for each lowercase stroke, roughly in a
// [-1, 1] em square; each is normalized afterwards so y spans exactly [-1, 1].
const SKELETONS = {
  c: arcPoints(0, 0, 0.85, 1.0, 50, 310, 13),
  s: [
    [0.45, 0.68], [0.28, 0.84], [0.0, 0.88], [-0.28, 0.76], [-0.43, 0.5],
    [-0.36, 0.22], [-0.12, 0.06], [0.14, -0.05], [0.35, -0.22],
    [0.43, -0.48], [0.3, -0.74], [0.03, -0.87], [-0.27, -0.82], [-0.46, -0.64],
  ],
  u: [
    [-0.43, 0.85], [-0.45, 0.4], [-0.45, -0.1], [-0.37, -0.58],
    [-0.12, -0.82], [0.16, -0.76], [0.37, -0.46], [0.45, 0.0],
    [0.45, 0.45], [0.45, 0.85],
  ],
  n: [
    [-0.45, -0.85], [-0.45, -0.35], [-0.45, 0.15], [-0.39, 0.58],
    [-0.16, 0.82], [0.15, 0.8], [0.38, 0.56], [0.45, 0.15],
    [0.45, -0.35], [0.45, -0.85],
  ],
};

export const LETTERS = ['c', 's', 'u', 'n'];

function catmullRom(a, b, c, d, t) {
  return (
    0.5 *
    (2 * b +
      (-a + c) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (-a + 3 * b - 3 * c + d) * t * t * t)
  );
}

function sampleStroke(ctrl, samples) {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]];
  const nSeg = ctrl.length - 1;
  const out = [];
  for (let i = 0; i < samples; i++) {
    const f = Math.min((i / (samples - 1)) * nSeg, nSeg - 1e-9);
    const s = Math.floor(f);
    const t = f - s;
    out.push([
      catmullRom(P[s][0], P[s + 1][0], P[s + 2][0], P[s + 3][0], t),
      catmullRom(P[s][1], P[s + 1][1], P[s + 2][1], P[s + 3][1], t),
    ]);
  }
  return out;
}

// Scale uniformly so y spans [-1, 1], and center x.
function normalizeStroke(pts) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const s = 2 / (maxY - minY);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return pts.map(([x, y]) => [(x - cx) * s, (y - cy) * s]);
}

/* ------------------------------------------------------------------ */
/* Vector helpers                                                      */
/* ------------------------------------------------------------------ */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => scale(a, 1 / (len(a) || 1));

function rotateAroundAxis(v, axis, angle) {
  // Rodrigues rotation, axis must be unit length.
  const c = Math.cos(angle), s = Math.sin(angle);
  return add(
    add(scale(v, c), scale(cross(axis, v), s)),
    scale(axis, dot(axis, v) * (1 - c))
  );
}

/* ------------------------------------------------------------------ */
/* Tube mesh with hemispherical end caps (single watertight mesh)      */
/* ------------------------------------------------------------------ */

function tubeMesh(path, radius, radialSegments, capRings) {
  const m = radialSegments;
  const n = path.length;

  // Tangents via central differences.
  const tangents = [];
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(n - 1, i + 1)];
    tangents.push(norm(sub(b, a)));
  }

  // Parallel-transport frames.
  const normals = [];
  let ref = Math.abs(tangents[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let nrm = norm(sub(ref, scale(tangents[0], dot(ref, tangents[0]))));
  normals.push(nrm);
  for (let i = 1; i < n; i++) {
    const axis = cross(tangents[i - 1], tangents[i]);
    const l = len(axis);
    if (l > 1e-9) {
      const angle = Math.atan2(l, dot(tangents[i - 1], tangents[i]));
      nrm = rotateAroundAxis(nrm, scale(axis, 1 / l), angle);
    }
    nrm = norm(sub(nrm, scale(tangents[i], dot(nrm, tangents[i]))));
    normals.push(nrm);
  }

  // Ring descriptors: caps reuse the end frames so vertices line up.
  // Each ring: { center, n, b, r }
  const rings = [];
  const startT = tangents[0], endT = tangents[n - 1];
  const startN = normals[0], endN = normals[n - 1];
  const startB = cross(startT, startN), endB = cross(endT, endN);

  for (let k = capRings; k >= 1; k--) {
    const beta = (k / capRings) * (Math.PI / 2);
    rings.push({
      center: add(path[0], scale(startT, -radius * Math.sin(beta))),
      n: startN, b: startB, r: radius * Math.cos(beta),
    });
  }
  for (let i = 0; i < n; i++) {
    rings.push({
      center: path[i],
      n: normals[i], b: cross(tangents[i], normals[i]), r: radius,
    });
  }
  for (let k = 1; k <= capRings; k++) {
    const beta = (k / capRings) * (Math.PI / 2);
    rings.push({
      center: add(path[n - 1], scale(endT, radius * Math.sin(beta))),
      n: endN, b: endB, r: radius * Math.cos(beta),
    });
  }

  const positions = [];
  const indices = [];

  const startPole = add(path[0], scale(startT, -radius));
  positions.push(...startPole); // index 0
  const ringStartIndex = (ri) => 1 + ri * m;
  for (const ring of rings) {
    for (let j = 0; j < m; j++) {
      const th = (2 * Math.PI * j) / m;
      const p = add(
        ring.center,
        add(scale(ring.n, ring.r * Math.cos(th)), scale(ring.b, ring.r * Math.sin(th)))
      );
      positions.push(...p);
    }
  }
  const endPoleIndex = 1 + rings.length * m;
  positions.push(...add(path[n - 1], scale(endT, radius)));

  // Start pole fan.
  for (let j = 0; j < m; j++) {
    const j1 = (j + 1) % m;
    indices.push(0, ringStartIndex(0) + j1, ringStartIndex(0) + j);
  }
  // Ring-to-ring quads (outward winding for flow along +t).
  for (let i = 0; i < rings.length - 1; i++) {
    const a = ringStartIndex(i), b = ringStartIndex(i + 1);
    for (let j = 0; j < m; j++) {
      const j1 = (j + 1) % m;
      indices.push(a + j, a + j1, b + j);
      indices.push(a + j1, b + j1, b + j);
    }
  }
  // End pole fan.
  const last = ringStartIndex(rings.length - 1);
  for (let j = 0; j < m; j++) {
    const j1 = (j + 1) % m;
    indices.push(last + j, last + j1, endPoleIndex);
  }

  return {
    positions: new Float32Array(positions),
    indices: new Uint32Array(indices),
  };
}

/* ------------------------------------------------------------------ */
/* Base plank (box, yawed to follow the letter diagonal)               */
/* ------------------------------------------------------------------ */

function boxMesh(center, halfExtents, yaw) {
  const [hx, hy, hz] = halfExtents;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const corners = [];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = sx * hx, z = sz * hz;
        corners.push([
          center[0] + x * c + z * s,
          center[1] + sy * hy,
          center[2] - x * s + z * c,
        ]);
      }
  // corner index = sx*4 + sy*2 + sz (0/1 encoding)
  const idx = (sx, sy, sz) => sx * 4 + sy * 2 + sz;
  const quads = [
    [idx(0,0,0), idx(0,0,1), idx(0,1,1), idx(0,1,0)], // -x
    [idx(1,0,1), idx(1,0,0), idx(1,1,0), idx(1,1,1)], // +x
    [idx(0,0,0), idx(1,0,0), idx(1,0,1), idx(0,0,1)], // -y
    [idx(0,1,1), idx(1,1,1), idx(1,1,0), idx(0,1,0)], // +y
    [idx(1,0,0), idx(0,0,0), idx(0,1,0), idx(1,1,0)], // -z
    [idx(0,0,1), idx(1,0,1), idx(1,1,1), idx(0,1,1)], // +z
  ];
  const positions = new Float32Array(corners.flat());
  const indices = [];
  for (const [a, b2, c2, d] of quads) indices.push(a, b2, c2, a, c2, d);
  return { positions, indices: new Uint32Array(indices) };
}

/* ------------------------------------------------------------------ */
/* Logo assembly                                                       */
/* ------------------------------------------------------------------ */

export function buildLogo(userParams = {}) {
  const p = { ...defaultParams, ...userParams };
  const half = p.letterHeight / 2;

  const meshes = [];
  let minY = Infinity;
  const allXZ = []; // letter vertices projected to the plank frame

  const yaw = Math.atan2(p.spacingZ, p.spacingX); // plank direction
  const cy = Math.cos(yaw), sy = Math.sin(yaw);

  LETTERS.forEach((letter, i) => {
    const stroke = normalizeStroke(sampleStroke(SKELETONS[letter], p.pathSamples));
    const phase = i * 2.1 + 0.7;
    const ox = (i - (LETTERS.length - 1) / 2) * p.spacingX;
    const oz = (i - (LETTERS.length - 1) / 2) * p.spacingZ;

    const path = stroke.map(([sx, sy2], k) => {
      const t = k / (stroke.length - 1);
      const x0 = sx * half;
      const env = Math.sin(Math.PI * t); // keep stroke endpoints clean
      const d = p.wobble * Math.sin(2 * Math.PI * p.wobbleFreq * t + phase) * env;
      return [x0 + d + ox, sy2 * half, p.shear * x0 - d + oz];
    });

    const mesh = tubeMesh(path, p.tubeRadius, p.radialSegments, p.capRings);
    mesh.name = letter;
    meshes.push(mesh);

    for (let v = 0; v < mesh.positions.length; v += 3) {
      const x = mesh.positions[v], y = mesh.positions[v + 1], z = mesh.positions[v + 2];
      minY = Math.min(minY, y);
      allXZ.push([x * cy + z * sy, -x * sy + z * cy]); // rotate into plank frame
    }
  });

  if (p.withBase) {
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const [u, v] of allXZ) {
      minU = Math.min(minU, u); maxU = Math.max(maxU, u);
      minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    }
    minU -= p.baseMargin; maxU += p.baseMargin;
    minV -= p.baseMargin; maxV += p.baseMargin;
    const baseTop = minY + p.embed;
    const cu = (minU + maxU) / 2, cv = (minV + maxV) / 2;
    const base = boxMesh(
      [cu * cy - cv * sy, baseTop - p.baseThickness / 2, cu * sy + cv * cy],
      [(maxU - minU) / 2, p.baseThickness / 2, (maxV - minV) / 2],
      yaw
    );
    base.name = 'base';
    meshes.push(base);
  }

  return { meshes, params: p };
}

export function computeBounds(meshes) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of meshes) {
    for (let v = 0; v < mesh.positions.length; v += 3) {
      for (let a = 0; a < 3; a++) {
        min[a] = Math.min(min[a], mesh.positions[v + a]);
        max[a] = Math.max(max[a], mesh.positions[v + a]);
      }
    }
  }
  return { min, max, size: sub(max, min) };
}

/* ------------------------------------------------------------------ */
/* Exporters (Z-up for slicers; model sits on the Z=0 build plate)     */
/* ------------------------------------------------------------------ */

// Viewer space is Y-up; printers are Z-up. (x, y, z) -> (x, -z, y), then
// shift so the lowest point rests on the plate and the model is centered.
function printTransform(meshes) {
  const { min, max } = computeBounds(meshes);
  const cx = (min[0] + max[0]) / 2;
  const cz = -(min[2] + max[2]) / 2; // becomes print-Y center
  return ([x, y, z]) => [x - cx, -z - cz, y - min[1]];
}

export function toBinarySTL(meshes) {
  const xf = printTransform(meshes);
  let triCount = 0;
  for (const m of meshes) triCount += m.indices.length / 3;
  const buffer = new ArrayBuffer(84 + triCount * 50);
  const dv = new DataView(buffer);
  new Uint8Array(buffer, 0, 80).set(
    new TextEncoder().encode('CSUN dual-view tube logo (mm)').subarray(0, 80)
  );
  dv.setUint32(80, triCount, true);
  let off = 84;
  for (const mesh of meshes) {
    const P = mesh.positions, I = mesh.indices;
    for (let t = 0; t < I.length; t += 3) {
      const pts = [I[t], I[t + 1], I[t + 2]].map((vi) =>
        xf([P[vi * 3], P[vi * 3 + 1], P[vi * 3 + 2]])
      );
      const nv = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
      for (const v of [nv, ...pts])
        for (let a = 0; a < 3; a++) {
          dv.setFloat32(off, v[a], true);
          off += 4;
        }
      dv.setUint16(off, 0, true);
      off += 2;
    }
  }
  return buffer;
}

export function toOBJ(meshes) {
  const xf = printTransform(meshes);
  let out = '# CSUN dual-view tube logo (mm, Z-up)\n';
  let vOffset = 1;
  for (const mesh of meshes) {
    out += `o ${mesh.name || 'part'}\n`;
    const P = mesh.positions, I = mesh.indices;
    for (let v = 0; v < P.length; v += 3) {
      const [x, y, z] = xf([P[v], P[v + 1], P[v + 2]]);
      out += `v ${x.toFixed(4)} ${y.toFixed(4)} ${z.toFixed(4)}\n`;
    }
    for (let t = 0; t < I.length; t += 3) {
      out += `f ${vOffset + I[t]} ${vOffset + I[t + 1]} ${vOffset + I[t + 2]}\n`;
    }
    vOffset += P.length / 3;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Validation helper: every directed edge must have exactly one twin   */
/* ------------------------------------------------------------------ */

export function checkWatertight(mesh) {
  const edges = new Map();
  const I = mesh.indices;
  for (let t = 0; t < I.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const a = I[t + e], b = I[t + ((e + 1) % 3)];
      const key = `${a}|${b}`;
      edges.set(key, (edges.get(key) || 0) + 1);
    }
  }
  let bad = 0;
  for (const [key, count] of edges) {
    const [a, b] = key.split('|');
    if (count !== 1 || edges.get(`${b}|${a}`) !== 1) bad++;
  }
  return { ok: bad === 0, badEdges: bad, totalEdges: edges.size };
}
