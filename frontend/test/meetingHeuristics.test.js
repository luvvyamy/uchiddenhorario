import test from 'node:test';
import assert from 'node:assert/strict';
import { looksLikeOneOff } from '../src/lib/meetingHeuristics.js';

test('looksLikeOneOff distinguishes regular classes from single-day and full-term placeholder assessments', () => {
  // Single-day Interrogación
  assert.equal(looksLikeOneOff({ startDate: '04/15/2027', endDate: '04/15/2027' }), true);
  // Full-term placeholder (>= 120 days)
  assert.equal(looksLikeOneOff({ startDate: '03/01/2027', endDate: '07/20/2027' }), true);
  // Regular teaching semester (~105 days)
  assert.equal(looksLikeOneOff({ startDate: '03/09/2027', endDate: '06/22/2027' }), false);
  // TAV (~25 days)
  assert.equal(looksLikeOneOff({ startDate: '01/05/2026', endDate: '01/30/2026' }), false);
  // Missing dates fail safe to false
  assert.equal(looksLikeOneOff({ startDate: null, endDate: null }), false);
});
