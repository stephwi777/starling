import { expect, test } from 'vitest'
import { buildFlybys } from './build-flybys.mjs'



// FIXTURE

const FIELDS = ['des', 'orbit_id', 'jd', 'cd', 'dist', 'dist_min', 'dist_max', 'v_rel', 'v_inf', 't_sigma_f', 'h', 'diameter', 'diameter_sigma', 'fullname']

const CAD = {
  fields: FIELDS,
  data: [
    ['99942', '1', '2462240.4', '2029-Apr-13 21:46', '0.000254', '0', '0', '7.42', '5.84', '< 00:01', '19.09', '0.34', null, '   99942 Apophis (2004 MN4)'],
    ['2020 AB', '1', '2461400', '2027-Jan-01 00:00', '0.04', '0', '0', '10.1', '10', '< 00:01', '21.5', null, null, '       (2020 AB)'],
    ['2026 TT', '1', '2461400', '2027-Feb-01 00:00', '0.001', '0', '0', '12.3', '12', '< 00:01', '28.1', null, null, '       (2026 TT)'],
    ['2026 FAR', '1', '2461400', '2027-Mar-01 00:00', '0.03', '0', '0', '9.9', '9', '< 00:01', '27.4', null, null, '       (2026 FAR)'],
  ],
}



// TESTS

test('flybys keep big asteroids and very close small ones', () => {
  const { approaches } = buildFlybys(CAD, '2026-12-07')

  expect(approaches.map(approach => approach.name)).toEqual(['Apophis', '2020 AB', '2026 TT'])
})

test('each flyby keeps its time, distance, size and speed', () => {
  const [apophis] = buildFlybys(CAD, '2026-12-07').approaches

  expect(apophis).toEqual({ name: 'Apophis', date: '2029-04-13T21:46:00Z', au: 0.000254, h: 19.09, km: 0.34, speed: 7.42 })
})
