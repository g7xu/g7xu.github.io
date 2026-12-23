import type { APIRoute, GetStaticPaths } from 'astro';
import { fragmentFile } from '../../../scripts/wiki-build';
import { FRAGMENT_HEAD } from '../../../scripts/wiki-data';
import { loadNotes } from '../../../scripts/wiki-notes';
import { renderNote } from '../../../scripts/wiki-render';

// The dev server keeps static paths until a module behind the route changes, so
// the vault has to be one for edits to show up. Production builds drop this.
if (import.meta.env.DEV) {
  import.meta.glob('/obs_notes/public/**/*.md', { query: '?raw', eager: true });
}

export const getStaticPaths = (() => {
  const notes = loadNotes();
  const ids = new Set(notes.map((note) => note.id));
  return notes.map((note) => ({
    params: { file: fragmentFile(note) },
    props: { content: note.content, ids },
  }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ content: string; ids: Set<string> }> = ({
  props,
}) =>
  new Response(FRAGMENT_HEAD + renderNote(props.content, props.ids), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
