import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSearchRequestQuery, buildBannerSearchParams } from '../src/uc/searchParams.js';

test('parseSearchRequestQuery normalizes sigla, days, times, and pagination safely', () => {
  const parsed = parseSearchRequestQuery({
    term: '202720',
    subjectCourse: 'iic2133',
    campus: 'SJ',
    openOnly: 'true',
    day_monday: 'true',
    day_wednesday: 'true',
    startHour: '08',
    startMin: '30',
    startAmpm: 'AM',
    pageMaxSize: '999',
  });

  assert.equal(parsed.term, '202720');
  assert.equal(parsed.subjectCourse, 'IIC2133');
  assert.equal(parsed.pageOffset, 0);
  assert.equal(parsed.pageMaxSize, 50);
  assert.deepEqual(parsed.filters.daysOfWeek, [1, 3]);
  assert.deepEqual(parsed.filters.startTime, { hour: '08', min: '30', ampm: 'AM' });
  assert.equal(parsed.filters.endTime, null);
  assert.equal(parsed.filters.openOnly, true);
});

test('buildBannerSearchParams maps filters onto Banner parameter names accurately', () => {
  const params = buildBannerSearchParams({
    subjectCourse: 'IIC2133',
    term: '202720',
    uniqueSessionId: 'nwsef12345',
    filters: {
      campus: 'SJ',
      openOnly: true,
      daysOfWeek: [1, 3],
      startTime: { hour: '10', min: '00', ampm: 'AM' },
    },
  });

  assert.equal(params.get('txt_term'), '202720');
  assert.equal(params.get('txt_subjectcoursecombo'), 'IIC2133');
  assert.equal(params.get('txt_campus'), 'SJ');
  assert.equal(params.get('chk_open_only'), 'true');
  assert.equal(params.get('chk_include_1'), 'true');
  assert.equal(params.get('chk_include_3'), 'true');
  assert.equal(params.get('select_start_hour'), '10');
  assert.equal(params.get('uniqueSessionId'), 'nwsef12345');
});
