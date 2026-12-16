import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutDayBlocks } from '../src/lib/horarioLayout.js';

test('layoutDayBlocks safely drops null-time blocks instead of crashing', () => {
  const placed = layoutDayBlocks([
    { entry: { nrc: '1' }, block: { beginTime: null, endTime: null } },
    { entry: { nrc: '2' }, block: { beginTime: '10:00', endTime: '11:20' } },
  ]);

  assert.equal(placed.length, 1);
  assert.equal(placed[0].entry.nrc, '2');
  assert.equal(placed[0].column, 0);
  assert.equal(placed[0].columnCount, 1);
});

test('layoutDayBlocks packs chained overlaps into minimum columns instead of cluster.length', () => {
  // A (08:30-09:50) overlaps B (09:00-11:00); B overlaps C (10:00-11:20); A and C do NOT overlap.
  const placed = layoutDayBlocks([
    { entry: { nrc: 'A' }, block: { beginTime: '08:30', endTime: '09:50' } },
    { entry: { nrc: 'B' }, block: { beginTime: '09:00', endTime: '11:00' } },
    { entry: { nrc: 'C' }, block: { beginTime: '10:00', endTime: '11:20' } },
  ]);

  const byNrc = Object.fromEntries(placed.map((item) => [item.entry.nrc, item]));
  assert.equal(byNrc.A.columnCount, 2);
  assert.equal(byNrc.B.columnCount, 2);
  assert.equal(byNrc.C.columnCount, 2);
  assert.equal(byNrc.A.column, 0);
  assert.equal(byNrc.B.column, 1);
  assert.equal(byNrc.C.column, 0);
});
