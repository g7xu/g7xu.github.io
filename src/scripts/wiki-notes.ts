// Build-time only. Like wiki-parse.ts, scripts/check-wiki.mjs loads this file
// with plain Node, so it may import types but not values from src/.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { WikiNote } from './wiki-parse';

export const NOTES_DIR = 'obs_notes/public';

/** Vault bookkeeping that is tracked with the notes but is not one of them. */
const UNPUBLISHED = new Set(['log.md']);

/**
 * Top-level folders that stay in the vault but off the site: every page here
 * is indexed under the owner's name, and these are personal working notes.
 */
const UNPUBLISHED_FOLDERS = new Set([
  'Job Application',
  'Personal Brand',
  'Personal Finance',
]);

const isPublished = (file: string) =>
  file.endsWith('.md') &&
  !UNPUBLISHED.has(file) &&
  !UNPUBLISHED_FOLDERS.has(file.split('/')[0]);

/** Paths are `/`-separated and relative to `root`; throws if `root` is missing. */
export function listFiles(root: string): string[] {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path
        .relative(root, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join('/'),
    )
    .sort();
}

/** Every published note in the vault. */
export function loadNotes(root: string = NOTES_DIR): WikiNote[] {
  return listFiles(root)
    .filter(isPublished)
    .map((file) => {
      const folder = path.posix.dirname(file);
      return {
        id: path.posix.basename(file, '.md'),
        folder: folder === '.' ? '' : folder,
        content: readFileSync(path.join(root, file), 'utf-8'),
      };
    });
}
