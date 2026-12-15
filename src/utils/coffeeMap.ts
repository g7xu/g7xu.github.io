/**
 * Build-time geometry for the /travel map: world countries, then the US state
 * and county grids, as SVG path data in one shared projection.
 *
 * Importing this from a client script would ship the atlases (megabytes of
 * JSON) to the browser. `scripts/travel.ts` reads what it needs from the DOM.
 */
import { geoContains, geoNaturalEarth1, geoPath } from 'd3-geo';
import type { GeoContext } from 'd3-geo';
import type {
  Feature,
  MultiLineString,
  MultiPolygon,
  Polygon,
  Position,
} from 'geojson';
import { feature, mesh } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import usCountiesJson from 'us-atlas/counties-10m.json';
import usStatesJson from 'us-atlas/states-10m.json';
import worldJson from 'world-atlas/countries-110m.json';
import { coffeeShops } from '../data/coffeeShops';

type Named = { name: string };
type Region = Feature<Polygon | MultiPolygon, Named>;
type Regions = GeometryCollection<Named>;
type Atlas<K extends string> = Topology<Record<K, Regions>>;

export interface LngLat {
  lng: number;
  lat: number;
}

export interface MapRegion {
  name: string;
  d: string;
  /** `x0,y0,x1,y1` in viewBox units, the box the client zooms to. */
  bounds: string;
  hasShop: boolean;
}

export interface Tier {
  regions: MapRegion[];
  /** Every border of the tier as one path; absent if `regions` covers them. */
  borders?: string;
}

// The bundler infers `type: string` for JSON, which TopoJSON's literal types
// reject, so each atlas is asserted to the shape its package documents.
const world = worldJson as unknown as Atlas<'countries'>;
const us = usStatesJson as unknown as Atlas<'states'>;
const usCounties = usCountiesJson as unknown as Atlas<'counties'>;

const featuresOf = (topology: Topology, regions: Regions) =>
  feature(topology, regions).features as Region[];

const countryFeatures = featuresOf(world, world.objects.countries).filter(
  (f) => f.properties.name !== 'Antarctica',
);
const stateFeatures = featuresOf(us, us.objects.states);
const countyFeatures = featuresOf(usCounties, usCounties.objects.counties);

/** A county's FIPS id starts with the two digits of its state's. */
const stateIdOf = (county: { id?: string | number }) =>
  String(county.id).slice(0, 2);

// --- Projection and path data ---

export const WIDTH = 975;
export const HEIGHT = 610;

const projection = geoNaturalEarth1().fitSize([WIDTH, HEIGHT], {
  type: 'FeatureCollection',
  features: countryFeatures,
});
const measure = geoPath(projection);

export const projectPoint = ({ lng, lat }: LngLat) => projection([lng, lat]);

/** One decimal is visibly jagged at the deepest (60x) zoom. */
const DECIMALS = 2;

/**
 * Serializes geometry as relative SVG commands, about half the size of
 * absolute ones. Coordinates are rounded before they are differenced, so
 * rounding error cannot build up along a path.
 */
class RelativePath implements GeoContext {
  private out = '';
  private x = 0;
  private y = 0;
  private start: [number, number] = [0, 0];

  private offsetTo(px: number, py: number) {
    const x = Math.round(px * 10 ** DECIMALS);
    const y = Math.round(py * 10 ** DECIMALS);
    const offset = [x - this.x, y - this.y];
    this.x = x;
    this.y = y;
    const [dx, dy] = offset.map((n) =>
      String(n / 10 ** DECIMALS).replace(/^(-?)0\./, '$1.'),
    );
    return { moved: offset.some(Boolean), dx, dy };
  }

  moveTo(px: number, py: number) {
    const { dx, dy } = this.offsetTo(px, py);
    this.start = [this.x, this.y];
    this.out += `m${dx} ${dy}`;
  }

  lineTo(px: number, py: number) {
    const { moved, dx, dy } = this.offsetTo(px, py);
    // SVG reads number pairs that follow an `m` as line segments.
    if (moved) this.out += ` ${dx} ${dy}`;
  }

  closePath() {
    [this.x, this.y] = this.start;
    this.out += 'z';
  }

  beginPath() {}

  arc() {
    throw new Error('RelativePath draws areas and lines, not points');
  }

  toString() {
    return this.out.replaceAll(' -', '-');
  }
}

export const toPathData = (geometry: Region | MultiLineString) => {
  const path = new RelativePath();
  geoPath(projection, path)(geometry);
  return path.toString();
};

// --- Which regions hold a shop ---

const US = 'United States of America';

/**
 * Simplified coastlines leave some shops just offshore: La Jolla by 4 km of
 * the country outline, Key West by 96 km. Regions further away are no match.
 */
const MAX_SNAP_KM = 100;
const KM_PER_DEGREE = 111.2;

const wrapLng = (degrees: number) => ((degrees + 540) % 360) - 180;

/** Flat-earth distance, accurate enough at the scale of `MAX_SNAP_KM`. */
const kmToBorder = (region: Region, { lng, lat }: LngLat) => {
  const { geometry } = region;
  const polygons =
    geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const lngScale = Math.cos((lat * Math.PI) / 180);

  const degreesToSegment = (a: Position, b: Position) => {
    const ax = wrapLng(a[0] - lng) * lngScale;
    const ay = a[1] - lat;
    const dx = wrapLng(b[0] - a[0]) * lngScale;
    const dy = b[1] - a[1];
    const along = -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1);
    const t = Math.min(1, Math.max(0, along));
    return Math.hypot(ax + t * dx, ay + t * dy);
  };

  let degrees = Infinity;
  for (const ring of polygons.flat()) {
    for (let i = 1; i < ring.length; i++) {
      degrees = Math.min(degrees, degreesToSegment(ring[i - 1], ring[i]));
    }
  }
  return degrees * KM_PER_DEGREE;
};

const regionAt = (regions: Region[], point: LngLat): Region | undefined => {
  const containing = regions.find((r) =>
    geoContains(r, [point.lng, point.lat]),
  );
  if (containing) return containing;

  let nearest: Region | undefined;
  let nearestKm = MAX_SNAP_KM;
  for (const region of regions) {
    const km = kmToBorder(region, point);
    if (km < nearestKm) {
      nearestKm = km;
      nearest = region;
    }
  }
  return nearest;
};

/** The regions a shop belongs to; only US shops have a state and county. */
export const locate = (point: LngLat) => {
  const country = regionAt(countryFeatures, point);
  if (country?.properties.name !== US) return { country };
  const state = regionAt(stateFeatures, point);
  // Within the state only, so a shop cannot snap to a county across the line.
  const county =
    state &&
    regionAt(
      countyFeatures.filter((c) => stateIdOf(c) === state.id),
      point,
    );
  return { country, state, county };
};

const located = coffeeShops.map(locate);
const shopCountries = new Set(located.map((l) => l.country));
const shopStates = new Set(located.map((l) => l.state));
const shopCounties = new Set(located.map((l) => l.county));
const shopStateIds = new Set(located.map((l) => l.state?.id));

// --- What the page draws ---

const toMapRegion = (region: Region, hasShop: boolean): MapRegion => ({
  name: region.properties.name,
  d: toPathData(region),
  bounds: measure.bounds(region).flat().map(Math.round).join(','),
  hasShop,
});

export const countries: Tier = {
  regions: countryFeatures.map((f) => toMapRegion(f, shopCountries.has(f))),
};

export const states: Tier = {
  regions: stateFeatures
    .filter((f) => shopStates.has(f))
    .map((f) => toMapRegion(f, true)),
  borders: toPathData(mesh(us, us.objects.states)),
};

/** Covers only the states with shops: all 3,000+ counties would dwarf the page. */
export const counties: Tier = {
  regions: countyFeatures
    .filter((f) => shopCounties.has(f))
    .map((f) => toMapRegion(f, true)),
  borders: toPathData(
    mesh(usCounties, {
      type: 'GeometryCollection',
      geometries: usCounties.objects.counties.geometries.filter((county) =>
        shopStateIds.has(stateIdOf(county)),
      ),
    } as Regions),
  ),
};
