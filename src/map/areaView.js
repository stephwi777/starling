import COUNTRY_BOUNDS from './countryBounds.json'
import { TOWN_ZOOM } from './view.js'



// SETTINGS

const COUNTRY = /^(PCL|TERR)/
const COUNTRY_KM = 1200
const KM_PER_DEGREE = 111.32
const EDGE = 85

const SIZES_KM = {
  CONT: 6000,
  OCN: 6000,
  SEA: 1600,
  DSRT: 1400,
  MTS: 1000,
  ADM1: 600,
  RGN: 500,
  PEN: 500,
  ISLS: 500,
  GULF: 500,
  BAY: 160,
  ADM2: 120,
  LKS: 120,
  ISL: 80,
  LK: 80,
}



// BOX

function boxAround(latitude, longitude, km) {
  const half = km / 2 / KM_PER_DEGREE
  const wide = Math.min(half / Math.cos((latitude * Math.PI) / 180), 179)
  const south = Math.max(latitude - half, -EDGE)
  const north = Math.min(latitude + half, EDGE)

  return { bounds: [longitude - wide, south, longitude + wide, north] }
}



// AREA VIEW

export function areaView({ feature, country, latitude, longitude }) {
  if (COUNTRY.test(feature)) return COUNTRY_BOUNDS[country] ? { bounds: COUNTRY_BOUNDS[country] } : boxAround(latitude, longitude, COUNTRY_KM)

  if (SIZES_KM[feature]) return boxAround(latitude, longitude, SIZES_KM[feature])

  return { center: [longitude, latitude], zoom: TOWN_ZOOM }
}
