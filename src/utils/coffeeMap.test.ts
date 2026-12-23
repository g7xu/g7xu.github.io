import { describe, expect, it } from 'vitest';
import type { MultiLineString } from 'geojson';
import {
  HEIGHT,
  WIDTH,
  counties,
  countries,
  locate,
  projectPoint,
  states,
  toPathData,
} from './coffeeMap';

const namesAt = (lat: number, lng: number) => {
  const { country, state, county } = locate({ lat, lng });
  return [country, state, county].map((region) => region?.properties.name);
};

describe('locate', () => {
  it('finds the country, state and county of a US shop', () => {
    expect(namesAt(33.0388, -96.6628)).toEqual([
      'United States of America',
      'Texas',
      'Collin',
    ]);
  });

  it('snaps a shop just off the simplified coast to the right regions', () => {
    const laJolla = namesAt(32.84077, -117.27424);
    expect(laJolla).toEqual([
      'United States of America',
      'California',
      'San Diego',
    ]);
    const keyWest = namesAt(24.555, -81.8);
    expect(keyWest).toEqual(['United States of America', 'Florida', 'Monroe']);
  });

  it('gives shops outside the US a country only', () => {
    expect(namesAt(35.66, 139.7)).toEqual(['Japan', undefined, undefined]);
    expect(namesAt(51.507, -0.1276)).toEqual([
      'United Kingdom',
      undefined,
      undefined,
    ]);
    // Closer to San Diego County than La Jolla is to the country outline.
    expect(namesAt(32.53, -117.04)).toEqual(['Mexico', undefined, undefined]);
  });

  it('matches nothing in the open ocean', () => {
    expect(namesAt(30, -40)).toEqual([undefined, undefined, undefined]);
  });
});

describe('toPathData', () => {
  it('writes relative commands that return to the projected points', () => {
    const points = [
      { lng: -117, lat: 33 },
      { lng: -97, lat: 30 },
      { lng: 2.3, lat: 48.9 },
    ];
    const line: MultiLineString = {
      type: 'MultiLineString',
      coordinates: [points.map(({ lng, lat }) => [lng, lat])],
    };
    const d = toPathData(line);
    expect(d).toMatch(/^m[-.\d ]+$/);

    const numbers = d.match(/-?\d*\.?\d+/g)!.map(Number);
    const end = [0, 1].map((axis) =>
      numbers
        .filter((_, i) => i % 2 === axis)
        .reduce((sum, offset) => sum + offset, 0),
    );
    const [x, y] = projectPoint(points[2])!;
    expect(Math.abs(end[0] - x)).toBeLessThan(0.006);
    expect(Math.abs(end[1] - y)).toBeLessThan(0.006);
  });
});

describe('tiers', () => {
  it('gives every country a path and leaves out Antarctica', () => {
    const names = countries.regions.map((r) => r.name);
    expect(names).toContain('Japan');
    expect(names).not.toContain('Antarctica');
    expect(countries.regions.every((r) => r.d.startsWith('m'))).toBe(true);
  });

  it('keeps states and counties only where there is a shop', () => {
    for (const tier of [states, counties]) {
      expect(tier.regions.length).toBeGreaterThan(0);
      expect(tier.regions.every((r) => r.hasShop)).toBe(true);
      expect(tier.borders).toMatch(/^m/);
    }
  });

  it('keeps zoom targets inside the map', () => {
    for (const { bounds } of [...states.regions, ...counties.regions]) {
      const [x0, y0, x1, y1] = bounds.split(',').map(Number);
      expect(Math.min(x0, y0)).toBeGreaterThanOrEqual(0);
      expect(x1).toBeLessThanOrEqual(WIDTH);
      expect(y1).toBeLessThanOrEqual(HEIGHT);
    }
  });
});
