import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { loadNotes } from './wiki-notes';

let root: string;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'wiki-notes-'));
});

afterEach(() => {
  rmSync(root, { recursive: true });
});

function write(file: string, content = '') {
  const full = path.join(root, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content);
}

it('names notes after their file and keeps the folder path', () => {
  write('index.md', 'home');
  write('Vision/Geometry/Ideal Points.md', 'points');
  write('Vision/sketch.png');
  expect(loadNotes(root)).toEqual([
    { id: 'Ideal Points', folder: 'Vision/Geometry', content: 'points' },
    { id: 'index', folder: '', content: 'home' },
  ]);
});

it('leaves out the vault log, but not a note that shares its name', () => {
  write('log.md');
  write('Math/log.md');
  expect(loadNotes(root).map((note) => note.folder)).toEqual(['Math']);
});

it('leaves out the personal folders, however deep the note sits', () => {
  write('Personal Finance/Budgeting.md');
  write('Job Application/Prep/Checklist.md');
  write('Math/Personal Finance/Interest.md');
  expect(loadNotes(root).map((note) => note.id)).toEqual(['Interest']);
});

it('throws when the vault is missing', () => {
  expect(() => loadNotes(path.join(root, 'gone'))).toThrow();
});
