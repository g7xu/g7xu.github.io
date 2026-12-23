// Build-time only: turns the vault into what the browser needs.

import { createHash } from 'node:crypto';
import type { WikiData } from './wiki-data';
import { settleLayout } from './wiki-layout';
import { extractGraph, type WikiNote } from './wiki-parse';

/**
 * Hashing the path gives a name that is safe in any URL and differs between
 * notes that share a title across folders.
 */
export function fragmentFile({ folder, id }: WikiNote): string {
  return createHash('sha256')
    .update(`${folder}/${id}`)
    .digest('hex')
    .slice(0, 10);
}

export function buildWikiData(notes: WikiNote[]): WikiData {
  const { edges, unresolvedIds } = extractGraph(
    notes,
    new Set(notes.map((note) => note.id)),
  );
  const indexes = new Map(
    [...notes.map((note) => note.id), ...unresolvedIds].map((id, i) => [id, i]),
  );
  const indexed = edges.map(({ source, target }): [number, number] => [
    indexes.get(source)!,
    indexes.get(target)!,
  ]);
  return {
    notes: notes.map((note) => ({
      id: note.id,
      folder: note.folder,
      file: fragmentFile(note),
    })),
    unresolvedIds,
    edges: indexed,
    positions: settleLayout(notes.length + unresolvedIds.length, indexed),
  };
}
