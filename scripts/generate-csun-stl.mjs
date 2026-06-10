#!/usr/bin/env node
/**
 * Generate print-ready CSUN logo files (binary STL + OBJ, millimetres, Z-up)
 * from the shared geometry module, verify every shell is watertight, and
 * print ASCII silhouettes of the two reading directions as a sanity check.
 *
 * Usage: node scripts/generate-csun-stl.mjs [outDir]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildLogo,
  computeBounds,
  toBinarySTL,
  toOBJ,
  checkWatertight,
} from '../public/csun-3d/geometry.js';

const outDir = process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), '..', 'out');
mkdirSync(outDir, { recursive: true });

const { meshes } = buildLogo();
const { size } = computeBounds(meshes);

let allOk = true;
for (const mesh of meshes) {
  const res = checkWatertight(mesh);
  console.log(
    `${mesh.name.padEnd(5)} watertight=${res.ok} edges=${res.totalEdges} bad=${res.badEdges} tris=${mesh.indices.length / 3}`
  );
  if (!res.ok) allOk = false;
}

console.log(
  `\nOverall size: ${size[0].toFixed(1)} x ${size[1].toFixed(1)} x ${size[2].toFixed(1)} mm (W x H x D)`
);

// ASCII silhouette of the letter tubes (base excluded) from a view axis.
function silhouette(label, ax) {
  // ax = 0: side view, plot (z, y); ax = 2: front view, plot (x, y).
  const letterMeshes = meshes.filter((m) => m.name !== 'base');
  const H = ax === 2 ? [(v) => v[0]] : [(v) => v[2]];
  const horiz = H[0];
  let minH = Infinity, maxH = -Infinity, minY = Infinity, maxY = -Infinity;
  const pts = [];
  for (const m of letterMeshes) {
    for (let i = 0; i < m.positions.length; i += 3) {
      const v = [m.positions[i], m.positions[i + 1], m.positions[i + 2]];
      const h = horiz(v);
      pts.push([h, v[1]]);
      minH = Math.min(minH, h); maxH = Math.max(maxH, h);
      minY = Math.min(minY, v[1]); maxY = Math.max(maxY, v[1]);
    }
  }
  const COLS = 110, ROWS = 26;
  const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(' '));
  for (const [h, y] of pts) {
    const cIdx = Math.min(COLS - 1, Math.round(((h - minH) / (maxH - minH)) * (COLS - 1)));
    const rIdx = Math.min(ROWS - 1, Math.round(((maxY - y) / (maxY - minY)) * (ROWS - 1)));
    grid[rIdx][cIdx] = '#';
  }
  console.log(`\n${label}\n${grid.map((r) => r.join('')).join('\n')}`);
}

silhouette('FRONT view (looking along -Z) — should read "csun":', 2);
silhouette('SIDE view (looking along +X, from the west) — should read "csun":', 0);

const stl = Buffer.from(toBinarySTL(meshes));
const obj = toOBJ(meshes);
writeFileSync(join(outDir, 'csun-logo.stl'), stl);
writeFileSync(join(outDir, 'csun-logo.obj'), obj);
console.log(`\nWrote ${join(outDir, 'csun-logo.stl')} (${(stl.length / 1024).toFixed(0)} KB)`);
console.log(`Wrote ${join(outDir, 'csun-logo.obj')}`);

if (!allOk) {
  console.error('ERROR: at least one shell is not watertight');
  process.exit(1);
}
