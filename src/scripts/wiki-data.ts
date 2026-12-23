// What the build hands to the browser. Runs on both sides, so it must not pull
// in Markdown, KaTeX or Node modules.

export interface PublishedNote {
  id: string;
  /** `/`-separated path under the vault root; empty for top-level notes. */
  folder: string;
  /** Names the note's fragment; see `fragmentUrl`. */
  file: string;
}

/**
 * The graph addresses its nodes by index: the notes in order, then the
 * unresolved link targets.
 */
export interface WikiData {
  notes: PublishedNote[];
  unresolvedIds: string[];
  edges: [source: number, target: number][];
  /** Settled x and y of every node, around an origin at the graph's center. */
  positions: [x: number, y: number][];
}

/** Served from src/pages/learning-wiki/notes/[file].html.ts. */
export const fragmentUrl = (file: string) =>
  `/learning-wiki/notes/${file}.html`;

/** Opens every fragment, because a static host cannot send it as a header. */
export const FRAGMENT_HEAD = '<meta name="robots" content="noindex">\n';
