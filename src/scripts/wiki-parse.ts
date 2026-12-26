// Pure text transforms for the Obsidian vault. Keep this file free of relative
// imports: scripts/check-wiki.mjs loads it with plain Node, which cannot
// resolve the extensionless paths the rest of src/ uses. The browser loads it
// too, for the hash helpers, so it stays free of packages as well.

export interface WikiNote {
  id: string;
  /** `/`-separated path under the vault root; empty for top-level notes. */
  folder: string;
  content: string;
}

export interface WikiEdge {
  source: string;
  target: string;
}

type NoteLookup = { has(id: string): boolean };

/** The URL fragment that opens a note. */
export const encodeHash = (id: string) => '#' + encodeURIComponent(id);

/** Empty when the hash is empty or is not valid encoding. */
export function idFromHash(hash: string): string {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

// Extracted code and math leave numbered slots behind, delimited by
// private-use characters that notes never contain and marked passes through.
const SLOT_OPEN = '';
const SLOT_CLOSE = '';
const CODE_SLOT_RE = /C(\d+)/g;
export const MATH_SLOT_RE = /M(\d+)/g;

// Fences may sit inside lists and callouts, and an unclosed fence runs to the
// end of the note. Inline spans stay on one line so that a stray backtick
// cannot swallow the list item after it.
const FENCE =
  /^[ \t>]*(?<fence>`{3,}|~{3,})[^\n]*\n(?:[\s\S]*?\n)??[ \t>]*\k<fence>[`~]*[ \t]*$/;
const CODE_SPAN = /(?<!`)(?<ticks>`+)(?!`)[^\n]*?[^`\n]\k<ticks>(?!`)/;
const OPEN_FENCE = /^[ \t>]*(?:`{3,}|~{3,})[^`\n]*\n[\s\S]*/;
const CODE_RE = new RegExp(
  `${FENCE.source}|${CODE_SPAN.source}|${OPEN_FENCE.source}`,
  'gm',
);

export interface MaskedCode {
  text: string;
  restore: (text: string) => string;
}

/** Hides code so that the transforms run on `text` cannot rewrite it. */
export function maskCode(src: string): MaskedCode {
  const code: string[] = [];
  const text = src.replace(CODE_RE, (match) => {
    code.push(match);
    return `${SLOT_OPEN}C${code.length - 1}${SLOT_CLOSE}`;
  });
  return {
    text,
    restore: (masked) =>
      masked.replace(CODE_SLOT_RE, (_, i: string) => code[Number(i)]),
  };
}

/**
 * Anchors are computed twice, from a link's Markdown source and from the
 * rendered heading, so anything that only one of the two can contain (markup
 * characters, backslashes, underscores) has to be dropped here.
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
};

/** Takes the HTML while math is still in slots, so ids come from the TeX source. */
export function addHeadingIds(html: string, math: ExtractedMath[]): string {
  return html.replace(
    /<(h[1-6])>([\s\S]*?)<\/\1>/g,
    (_, tag: string, inner: string) => {
      const text = inner
        .replace(/<[^>]+>/g, '')
        .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity])
        .replace(MATH_SLOT_RE, (_slot, i: string) => math[Number(i)].tex);
      return `<${tag} id="${slugifyHeading(text)}">${inner}</${tag}>`;
    },
  );
}

const WIKI_LINK_RE = /(?<!!)\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const EMBED_RE = /!\[\[([^\]]+)\]\]/g;

/** Inside a Markdown table, Obsidian writes the alias pipe as `\|`. */
const cleanLinkTarget = (target: string) => target.trim().replace(/\\$/, '');

/** Splits `Note#Heading^block`; either part is empty when absent. */
function parseLinkTarget(target: string): { note: string; heading: string } {
  const hash = target.indexOf('#');
  const note = hash === -1 ? target : target.slice(0, hash);
  const heading = hash === -1 ? '' : target.slice(hash + 1);
  return {
    note: note.split('^')[0].trim(),
    heading: heading.split('^')[0].trim(),
  };
}

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp']);

/** Null for embeds of other notes, which the wiki does not render. */
function parseImageEmbed(
  inner: string,
): { filename: string; width?: string } | null {
  const [target, size] = inner.split('|');
  const filename = cleanLinkTarget(target);
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  if (!IMAGE_EXTENSIONS.has(extension)) return null;
  return { filename, width: size?.trim().match(/^\d+/)?.[0] };
}

/** Notes that `content` links to, in order and with repeats. */
export function linkedNotes(content: string): string[] {
  const code = maskCode(content);
  return [...code.text.matchAll(WIKI_LINK_RE)]
    .map(([, target]) => parseLinkTarget(code.restore(cleanLinkTarget(target))))
    .map(({ note }) => note)
    .filter(Boolean);
}

export function embeddedImages(content: string): string[] {
  return [...maskCode(content).text.matchAll(EMBED_RE)].flatMap(
    ([, inner]) => parseImageEmbed(inner)?.filename ?? [],
  );
}

/**
 * One edge per linked pair of notes, whichever way the links point. Targets
 * with no note behind them are kept, and listed in `unresolvedIds`.
 */
export function extractGraph(
  notes: WikiNote[],
  known: NoteLookup,
): {
  edges: WikiEdge[];
  unresolvedIds: string[];
} {
  const edges: WikiEdge[] = [];
  const seen = new Set<string>();
  const unresolved = new Set<string>();
  for (const note of notes) {
    for (const target of linkedNotes(note.content)) {
      if (target === note.id) continue;
      const key = [note.id, target].sort().join('||');
      if (seen.has(key)) continue;
      seen.add(key);
      if (!known.has(target)) unresolved.add(target);
      edges.push({ source: note.id, target });
    }
  }
  return { edges, unresolvedIds: [...unresolved] };
}

export interface ExtractedMath {
  display: boolean;
  tex: string;
}

/**
 * Has to run before marked, which would escape the `&` column separators and
 * collapse the `\\` row breaks of a matrix.
 */
export function extractMath(src: string): {
  text: string;
  blocks: ExtractedMath[];
} {
  const blocks: ExtractedMath[] = [];
  const slot = (display: boolean) => (_: string, tex: string) => {
    blocks.push({ display, tex: tex.trim() });
    return `${SLOT_OPEN}M${blocks.length - 1}${SLOT_CLOSE}`;
  };
  const text = src
    .replace(/\$\$([\s\S]+?)\$\$/g, slot(true))
    .replace(/(?<!\$)\$(?!\$)([^\n$]+?)(?<!\$)\$(?!\$)/g, slot(false));
  return { text, blocks };
}

/**
 * Gives a wiki link its address. `note` is empty for a link to a heading of the
 * note being rendered, and `heading` is a slug or empty. A link gets no href
 * when nothing is returned.
 */
export type LinkHref = (note: string, heading: string) => string | undefined;

/**
 * Addresses for the graph reader, which opens a note by its hash and scrolls to
 * headings itself. A fragment is rendered without knowing which note it is, so
 * links to its own headings are left for the reader to address.
 */
export const readerHref: LinkHref = (note) =>
  note ? encodeHash(note) : undefined;

/** `$` is escaped too, or extractMath would pair it up inside the attribute. */
const escapeAttribute = (value: string) =>
  value.replace(/[&"<>$]/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Rewrites Obsidian embeds and links as HTML. Link text may still hold code
 * slots, but attributes cannot: `restore` puts their code back as plain text.
 */
export function convertWikiSyntax(
  content: string,
  notes: NoteLookup,
  restore: MaskedCode['restore'] = (text) => text,
  href: LinkHref = readerHref,
): string {
  const hrefAttribute = (note: string, heading: string) => {
    const address = href(note, heading);
    return address === undefined ? '' : ` href="${escapeAttribute(address)}"`;
  };
  return content
    .replace(EMBED_RE, (_, inner: string) => {
      const image = parseImageEmbed(inner);
      if (!image) return '';
      const { filename, width } = image;
      const style = width ? ` style="max-width:min(100%, ${width}px)"` : '';
      return `\n\n<img src="/wiki-images/${filename}" alt="${filename}"${style}>\n\n`;
    })
    .replace(WIKI_LINK_RE, (_, target: string, alias?: string) => {
      const source = cleanLinkTarget(target);
      const { note, heading } = parseLinkTarget(restore(source));
      const slug = slugifyHeading(heading);

      if (!note && heading) {
        const text = alias?.trim() ?? source.replace(/^#\s*/, '');
        return `<a class="wiki-link heading-link"${hrefAttribute('', slug)} data-heading="${slug}" title="${escapeAttribute(`Jump to: ${heading}`)}">${text}</a>`;
      }

      const text = alias?.trim() ?? source;
      if (!notes.has(note)) {
        return `<a class="wiki-link unresolved" title="${escapeAttribute(`Note not found: ${note}`)}">${text}</a>`;
      }
      const title = heading ? `Go to: ${note} § ${heading}` : `Go to: ${note}`;
      const anchor = heading ? ` data-heading="${slug}"` : '';
      return `<a class="wiki-link"${hrefAttribute(note, slug)} data-note-id="${escapeAttribute(note)}"${anchor} title="${escapeAttribute(title)}">${text}</a>`;
    });
}
