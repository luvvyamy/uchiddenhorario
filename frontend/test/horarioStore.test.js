import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addHorarioEntry,
  removeHorarioEntry,
  setHorarioColor,
  findConflicts,
  blockKey,
} from '../src/lib/horarioStore.js';

const courseA = {
  nrc: '10001',
  subjectCourse: 'IIC2133',
  title: 'Algoritmos',
  section: '1',
  weeklySchedule: [
    { type: 'CLAS', days: ['monday', 'wednesday'], beginTime: '10:00', endTime: '11:20' },
  ],
};

const courseB = {
  nrc: '10002',
  subjectCourse: 'MAT1630',
  title: 'Cálculo III',
  section: '2',
  weeklySchedule: [
    { type: 'CLAS', days: ['monday'], beginTime: '11:00', endTime: '12:20' },
    { type: 'AYU', days: ['friday'], beginTime: null, endTime: null },
  ],
};

test('add/remove/setColor manage horario entries immutably without duplicates', () => {
  let list = [];
  list = addHorarioEntry(list, courseA);
  list = addHorarioEntry(list, courseA); // duplicate NRC ignored
  assert.equal(list.length, 1);

  list = setHorarioColor(list, '10001', '#ff00aa');
  assert.equal(list[0].color, '#ff00aa');

  list = removeHorarioEntry(list, '10001');
  assert.equal(list.length, 0);
});

test('findConflicts flags only the overlapping day and ignores null-time blocks', () => {
  const entries = addHorarioEntry(addHorarioEntry([], courseA), courseB);
  const conflicts = findConflicts(entries);

  assert.equal(conflicts.has(blockKey('10001', courseA.weeklySchedule[0], 'monday')), true);
  assert.equal(conflicts.has(blockKey('10002', courseB.weeklySchedule[0], 'monday')), true);
  assert.equal(conflicts.has(blockKey('10001', courseA.weeklySchedule[0], 'wednesday')), false);
});
