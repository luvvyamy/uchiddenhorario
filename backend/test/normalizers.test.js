import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHtmlEntities,
  cleanFacultyName,
  formatTime,
  normalizeSection,
} from '../src/uc/normalizers.js';

test('decodeHtmlEntities handles Spanish accents, umlauts, punctuation, and numeric entities', () => {
  assert.equal(
    decodeHtmlEntities('Programaci&oacute;n &amp; Dise&ntilde;o de Ping&uuml;inos &#39;26 &#x21;'),
    "Programación & Diseño de Pingüinos '26 !"
  );
  assert.equal(decodeHtmlEntities(null), null);
});

test('cleanFacultyName reverses Banner Last1|Last2, First format cleanly', () => {
  assert.equal(cleanFacultyName('P&eacute;rez|G&oacute;mez, Mar&iacute;a'), 'María Pérez Gómez');
  assert.equal(cleanFacultyName('SoloNombre'), 'SoloNombre');
  assert.equal(cleanFacultyName(''), null);
});

test('formatTime formats 4-digit HHMM strings and rejects invalid inputs', () => {
  assert.equal(formatTime('0830'), '08:30');
  assert.equal(formatTime('1700'), '17:00');
  assert.equal(formatTime(''), null);
  assert.equal(formatTime(null), null);
});

test('normalizeSection shapes Banner raw JSON into clean frontend contract', () => {
  const raw = {
    courseReferenceNumber: '12345',
    subjectCourse: 'IIC2133',
    courseTitle: 'Estructuras de Datos y Algoritmos',
    sequenceNumber: '1',
    creditHours: 10,
    campusDescription: 'San Joaqu&iacute;n',
    instructionalMethodDescription: 'Presencial',
    seatsAvailable: 12,
    maximumEnrollment: 60,
    enrollment: 48,
    waitAvailable: 0,
    waitCapacity: 0,
    openSection: true,
    faculty: [{ displayName: 'Rojas|D&iacute;az, Ana', emailAddress: 'ana@uc.cl' }],
    meetingsFaculty: [
      {
        meetingTime: {
          meetingType: 'CLAS',
          meetingTypeDescription: 'C&aacute;tedra',
          beginTime: '1000',
          endTime: '1120',
          monday: true,
          wednesday: true,
          buildingDescription: 'Aulas Lassen',
          room: 'B14',
          startDate: '03/09/2027',
          endDate: '06/26/2027',
        },
      },
      {
        meetingTime: {
          meetingType: 'INT1',
          meetingTypeDescription: 'Interrogaci&oacute;n 1',
          beginTime: '1830',
          endTime: '2030',
          thursday: true,
          buildingDescription: null,
          room: 'SIN SALA',
          startDate: '04/15/2027',
          endDate: '04/15/2027',
        },
      },
    ],
  };

  const section = normalizeSection(raw);
  assert.equal(section.nrc, '12345');
  assert.equal(section.campus, 'San Joaquín');
  assert.deepEqual(section.instructors, [{ name: 'Ana Rojas Díaz', email: 'ana@uc.cl' }]);
  assert.equal(section.meetings.length, 2);
  assert.deepEqual(section.meetings[0].days, ['monday', 'wednesday']);
  assert.equal(section.meetings[0].beginTime, '10:00');
  assert.equal(section.meetings[0].room, 'B14');
  assert.equal(section.meetings[1].room, null);
});
