import { expect, it } from 'vitest';
import { buildWikiData, fragmentFile } from './wiki-build';

const note = (id: string, content = '', folder = '') => ({
  id,
  folder,
  content,
});

it('gives every note its own URL-safe file name', () => {
  const files = [
    note('Same', '', 'A'),
    note('Same', '', 'B'),
    note('Lance vs Parquet — AI-native & 复盘'),
  ].map(fragmentFile);
  expect(new Set(files).size).toBe(3);
  for (const file of files) expect(file).toMatch(/^[0-9a-f]{10}$/);
});

it('indexes edges into the notes followed by the unresolved targets', () => {
  const data = buildWikiData([note('A', '[[B]] [[Ghost]]'), note('B')]);
  expect(data.edges).toEqual([
    [0, 1],
    [0, 2],
  ]);
  expect(data.unresolvedIds).toEqual(['Ghost']);
  expect(data.positions).toHaveLength(3);
  for (const point of data.positions) {
    expect(point.every(Number.isFinite)).toBe(true);
  }
});

it('publishes no note content', () => {
  expect(
    JSON.stringify(buildWikiData([note('A', 'private words')])),
  ).not.toContain('private words');
});
