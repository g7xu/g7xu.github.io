// Build-time only: the static page that every note gets beside the graph, so
// that it can be read and linked to without running a script.

import {
  encodeHash,
  linkedNotes,
  slugifyHeading,
  type LinkHref,
  type WikiNote,
} from './wiki-parse';

export const WIKI_URL = '/learning-wiki/';

/** Served from src/pages/learning-wiki/[slug].astro. */
export const pageUrl = (slug: string) => `${WIKI_URL}${slug}/`;

/** The graph page with the note open in its reader. */
export const graphUrl = (id: string) => WIKI_URL + encodeHash(id);

/**
 * A title as one lowercase path segment. Dots, underscores and slashes
 * separate words, so `OAuth 2.0` keeps its two digits apart, and the result
 * has no doubled, leading or trailing hyphen. NFC keeps a title typed on macOS
 * and the same title typed elsewhere on one address.
 */
export function slugifyTitle(title: string): string {
  return slugifyHeading(title.normalize('NFC').replace(/[._/\\]+/g, ' '))
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * One slug per note, in the order given. A note keeps the slug of its title
 * unless another note has the same one; those notes are told apart by their
 * folder. Throws on a title with nothing to make a slug from, and on notes
 * that the folder does not tell apart either.
 */
export function assignSlugs(
  notes: Pick<WikiNote, 'id' | 'folder'>[],
): string[] {
  const plain = notes.map((note) => slugifyTitle(note.id));
  const uses = new Map<string, number>();
  for (const slug of plain) uses.set(slug, (uses.get(slug) ?? 0) + 1);

  const owners = new Map<string, string>();
  return notes.map((note, i) => {
    const file = [note.folder, note.id].filter(Boolean).join('/');
    if (!plain[i]) throw new Error(`No slug can be made for note "${file}"`);
    const slug =
      uses.get(plain[i]) === 1
        ? plain[i]
        : [slugifyTitle(note.folder), plain[i]].filter(Boolean).join('-');
    const owner = owners.get(slug);
    if (owner !== undefined) {
      throw new Error(
        `Notes "${owner}" and "${file}" would share the address ${pageUrl(slug)}`,
      );
    }
    owners.set(slug, file);
    return slug;
  });
}

export interface FolderPages {
  /** `/`-separated path under the vault root; empty for top-level notes. */
  folder: string;
  pages: { id: string; url: string }[];
}

/** Every note's page, by folder and then by title. */
export function groupByFolder(
  notes: Pick<WikiNote, 'id' | 'folder'>[],
): FolderPages[] {
  const slugs = assignSlugs(notes);
  const folders = new Map<string, FolderPages>();
  notes.forEach(({ id, folder }, i) => {
    if (!folders.has(folder)) folders.set(folder, { folder, pages: [] });
    folders.get(folder)!.pages.push({ id, url: pageUrl(slugs[i]) });
  });
  for (const { pages } of folders.values()) {
    pages.sort((a, b) => a.id.localeCompare(b.id));
  }
  return [...folders.values()].sort((a, b) => a.folder.localeCompare(b.folder));
}

/** Sends wiki links to the notes' pages; `slugs` is keyed by note id. */
export const pageHref =
  (slugs: ReadonlyMap<string, string>): LinkHref =>
  (note, heading) => {
    const slug = slugs.get(note);
    const anchor = heading ? `#${heading}` : '';
    if (!note) return anchor;
    return slug === undefined ? undefined : pageUrl(slug) + anchor;
  };

/**
 * Moves every heading one level down when the note has top-level headings of
 * its own, so that the page's title stays the only `h1`. Ids are untouched.
 */
export function demoteHeadings(html: string): string {
  if (!/<h1[\s>]/.test(html)) return html;
  return html.replace(
    /<(\/?)h([1-5])(?=[\s>])/g,
    (_, close: string, level: string) => `<${close}h${Number(level) + 1}`,
  );
}

export interface NoteLinks {
  /** Ids of the notes this one links to. */
  outgoing: string[];
  /** Ids of the notes that link to this one. */
  incoming: string[];
}

/**
 * Both directions for every note, keyed by id and sorted by title. Links to
 * the note itself and to notes that do not exist are left out.
 */
export function collectLinks(notes: WikiNote[]): Map<string, NoteLinks> {
  const links = new Map<string, NoteLinks>(
    notes.map((note) => [note.id, { outgoing: [], incoming: [] }]),
  );
  for (const note of notes) {
    for (const target of new Set(linkedNotes(note.content))) {
      if (target === note.id || !links.has(target)) continue;
      links.get(note.id)!.outgoing.push(target);
      links.get(target)!.incoming.push(note.id);
    }
  }
  for (const { outgoing, incoming } of links.values()) {
    outgoing.sort((a, b) => a.localeCompare(b));
    incoming.sort((a, b) => a.localeCompare(b));
  }
  return links;
}

const FRONTMATTER = /^---\n[\s\S]*?\n---\n/;
const FENCED_CODE =
  /^[ \t>]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t>]*\1[^\n]*$|$(?![\s\S]))/gm;
/** TeX that reads as plain text, such as a variable name or `O(n)`. */
const PLAIN_TEX = /^[\w\s+\-=<>()[\],.|']+$/;
/** Stands in for math that has no plain reading, until its sentence is dropped. */
const UNREADABLE = '\0';
/** Vault bookkeeping lines that open most notes without describing them. */
const BOOKKEEPING = /^(last updated|sources?|tags?|status)\s*:/i;
const NOT_PROSE = /^(#{1,6}\s|\||-{3,}\s*$|<)/;
/** A period after one of these abbreviations does not end the sentence. */
const SENTENCE_BREAK =
  /(?<=[.?!]["”)]?)(?<!\b(?:vs|e\.g|i\.e|etc|cf|al)\.)\s+(?=["“(]?[\p{Lu}\p{N}])/u;

/** Markdown source of one block as the text a reader would see. */
function plainText(block: string): string {
  return block
    .replace(/^[ \t]*>[ \t]?(\[![a-z]+\][^\n]*)?/gim, '')
    .replace(/^[ \t]*(?:[-*+]|\d+\.)[ \t]+/gm, '')
    .replace(/!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(
      /\[\[([^\]|]*)(?:\\?\|([^\]]+))?\]\]/g,
      (_, target: string, alias?: string) =>
        alias ?? target.replace(/^#/, '').split('#')[0],
    )
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\$([^$\n]+)\$/g, (_, tex: string) =>
      PLAIN_TEX.test(tex) ? tex.trim() : UNREADABLE,
    )
    .replace(/\*\*|==|`|(?<![\w*])\*(?=\S)|(?<=\S)\*(?![\w*])/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ends on a whole sentence when enough of them fit, otherwise on a whole word. */
function truncate(sentences: string[], limit: number): string {
  const text = sentences.join(' ');
  if (text.length <= limit) return text;
  let whole = '';
  for (const sentence of sentences) {
    const longer = whole ? `${whole} ${sentence}` : sentence;
    if (longer.length > limit) break;
    whole = longer;
  }
  if (whole.length >= limit / 2) return whole;
  const head = text.slice(0, limit - 1);
  const word = head.lastIndexOf(' ');
  return (
    head
      .slice(0, word === -1 ? head.length : word)
      .replace(/[\s,;:(—-]+$/, '') + '…'
  );
}

/**
 * The note's opening prose as plain text of at most `limit` characters, for
 * the page's meta description. Empty when the note has no prose.
 */
export function describeNote(content: string, limit = 155): string {
  const blocks = content
    .replace(FRONTMATTER, '')
    .replace(FENCED_CODE, '')
    .replace(/\$\$[\s\S]+?\$\$/g, '')
    .split(/\n\s*\n/);
  const sentences: string[] = [];
  let length = 0;
  for (const block of blocks) {
    if (NOT_PROSE.test(block.trim())) continue;
    const text = plainText(block).replace(/^summary\s*:\s*/i, '');
    if (BOOKKEEPING.test(text)) continue;
    for (const sentence of text.split(SENTENCE_BREAK)) {
      if (!sentence || sentence.includes(UNREADABLE)) continue;
      sentences.push(sentence);
      length += sentence.length + 1;
    }
    if (length >= limit / 2) break;
  }
  return truncate(sentences, limit);
}
