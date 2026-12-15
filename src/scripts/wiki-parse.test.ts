import { describe, expect, it } from 'vitest';
import {
  addHeadingIds,
  convertWikiSyntax,
  embeddedImages,
  encodeHash,
  extractGraph,
  extractMath,
  idFromHash,
  linkedNotes,
  maskCode,
  slugifyHeading,
} from './wiki-parse';

const note = (id: string, content: string) => ({ id, folder: '', content });

describe('idFromHash', () => {
  it('reads back what encodeHash wrote', () => {
    const id = "Kleene's — 100% & 复盘 #1";
    expect(idFromHash(encodeHash(id))).toBe(id);
  });

  it('treats an empty or malformed hash as no note', () => {
    expect(idFromHash('')).toBe('');
    expect(idFromHash('#100%')).toBe('');
  });
});

describe('slugifyHeading', () => {
  it('lowercases, drops punctuation and hyphenates whitespace', () => {
    expect(slugifyHeading('  Hello, World!  ')).toBe('hello-world');
    expect(slugifyHeading('Two   spaces-and hyphen')).toBe(
      'two-spaces-and-hyphen',
    );
  });

  it('keeps letters and numbers from any script', () => {
    expect(slugifyHeading('复盘 Überblick: Lₚ 范数')).toBe(
      '复盘-überblick-lₚ-范数',
    );
  });
});

describe('addHeadingIds', () => {
  it('slugs the text of a heading and ignores inner tags', () => {
    expect(addHeadingIds('<h2>My <em>Title</em></h2><p>x</p>', [])).toBe(
      '<h2 id="my-title">My <em>Title</em></h2><p>x</p>',
    );
  });
});

describe('maskCode', () => {
  const visible = (source: string) => {
    const { text, restore } = maskCode(source);
    expect(restore(text)).toBe(source);
    return text.replace(/\uE000C\d+\uE001/g, '#');
  };

  it.each([
    ['a span', 'a `x` b', 'a # b'],
    ['a span holding backticks', 'a ``x ` y`` b', 'a # b'],
    ['a fence', 'a\n```js\nx\n```\nb', 'a\n#\nb'],
    ['an empty fence', '```\n```\nb', '#\nb'],
    ['a tilde fence', '~~~\n```\n~~~\nb', '#\nb'],
    ['a fence around a shorter one', '````\n```\n````\nb', '#\nb'],
    ['a fence in a callout', '> ```\n> x\n> ```\n> b', '#\n> b'],
    ['an unclosed fence', 'a\n```\nx', 'a\n#'],
  ])('hides %s', (_, source, expected) => {
    expect(visible(source)).toBe(expected);
  });

  it('does not let a stray backtick reach the next line', () => {
    expect(visible('- a ` b\n- c ` d')).toBe('- a ` b\n- c ` d');
  });
});

describe('linkedNotes and embeddedImages', () => {
  const source = [
    '[[A|alias]] [[B#Head]] [[C^block]] [[#Local]] `[[Code]]`',
    '![[a.png]] ![[b.SVG|300]] ![[Note#^block]] `![[code.png]]`',
  ].join('\n');

  it('lists link targets without alias, heading or block', () => {
    expect(linkedNotes(source)).toEqual(['A', 'B', 'C']);
  });

  it('lists only images', () => {
    expect(embeddedImages(source)).toEqual(['a.png', 'b.SVG']);
  });
});

describe('extractGraph', () => {
  const known = new Set(['A', 'B']);

  it('resolves an alias to the note it names', () => {
    const { edges } = extractGraph(
      [note('A', '[[B|shown]]'), note('B', '')],
      known,
    );
    expect(edges).toEqual([{ source: 'A', target: 'B' }]);
  });

  it('reads a table-escaped alias pipe as an alias', () => {
    const { edges, unresolvedIds } = extractGraph(
      [note('A', '| [[B\\|shown]] |'), note('B', '')],
      known,
    );
    expect(edges).toEqual([{ source: 'A', target: 'B' }]);
    expect(unresolvedIds).toEqual([]);
  });

  it('counts a pair of notes once, in either direction', () => {
    const { edges } = extractGraph(
      [note('A', '[[B]] [[B#h]]'), note('B', '[[A]]')],
      known,
    );
    expect(edges).toHaveLength(1);
  });

  it('skips self links, same-note headings and embeds', () => {
    const { edges } = extractGraph(
      [note('A', '[[A]] [[#local]] ![[B]]'), note('B', '')],
      known,
    );
    expect(edges).toEqual([]);
  });

  it('reports targets with no note as unresolved edges', () => {
    const { edges, unresolvedIds } = extractGraph(
      [note('A', '[[Ghost]]')],
      known,
    );
    expect(edges).toEqual([{ source: 'A', target: 'Ghost' }]);
    expect(unresolvedIds).toEqual(['Ghost']);
  });
});

describe('extractMath', () => {
  it('collects display math before inline math', () => {
    const { blocks, text } = extractMath('a $x+y$ b $$ z $$');
    expect(blocks).toEqual([
      { display: true, tex: 'z' },
      { display: false, tex: 'x+y' },
    ]);
    expect(text).not.toContain('$');
  });

  it('does not pair dollars across lines', () => {
    expect(extractMath('costs $5\nand $6').blocks).toEqual([]);
  });

  it('keeps matrix separators intact for KaTeX', () => {
    const tex = '\\begin{matrix} a & b \\\\ c & d \\end{matrix}';
    expect(extractMath(`$$${tex}$$`).blocks[0].tex).toBe(tex);
  });
});

describe('convertWikiSyntax', () => {
  const known = new Set(['Note']);
  const convert = (source: string) => convertWikiSyntax(source, known);

  it('turns image embeds into images under /wiki-images/', () => {
    expect(convert('![[a.png]]')).toContain(
      '<img src="/wiki-images/a.png" alt="a.png">',
    );
  });

  it('applies an embed width without letting it outgrow the panel', () => {
    expect(convert('![[a.svg|300]]')).toContain(
      'style="max-width:min(100%, 300px)"',
    );
    expect(convert('![[a.svg|300x200]]')).toContain('300px');
    expect(convert('![[a.svg|caption]]')).not.toContain('style');
  });

  it('removes embeds that are not images', () => {
    expect(convert('![[Note#^block]]')).toBe('');
  });

  it('links a known note', () => {
    expect(convert('[[Note]]')).toBe(
      '<a class="wiki-link" href="#Note" data-note-id="Note" title="Go to: Note">Note</a>',
    );
  });

  it('points the href at the encoded hash', () => {
    const id = '复盘 "A" & B';
    const html = convertWikiSyntax(`[[${id}]]`, new Set([id]));
    expect(html).toContain(`href="${encodeHash(id)}"`);
    expect(html).toContain('data-note-id="复盘 &#34;A&#34; &#38; B"');
  });

  it('shows the alias when there is one', () => {
    expect(convert('[[Note|Shown]]')).toContain('>Shown</a>');
  });

  it('carries a heading anchor as a slug', () => {
    expect(convert('[[Note#My Head]]')).toContain('data-heading="my-head"');
  });

  it('drops block references from the anchor', () => {
    const html = convert('[[Note#^abc]]');
    expect(html).toContain('data-note-id="Note"');
    expect(html).not.toContain('data-heading');
  });

  it('links a same-note heading by its text', () => {
    expect(convert('[[#My Head]]')).toBe(
      '<a class="wiki-link heading-link" data-heading="my-head" title="Jump to: My Head">My Head</a>',
    );
  });

  it('reads a table-escaped alias pipe on links and embeds', () => {
    expect(convert('[[Note\\|Shown]]')).toBe(
      '<a class="wiki-link" href="#Note" data-note-id="Note" title="Go to: Note">Shown</a>',
    );
    expect(convert('![[a.svg\\|300]]')).toContain(
      '<img src="/wiki-images/a.svg" alt="a.svg" style="max-width:min(100%, 300px)">',
    );
  });

  it('marks a missing note as unresolved and not navigable', () => {
    const html = convert('[[Ghost]]');
    expect(html).toContain('class="wiki-link unresolved"');
    expect(html).toContain('title="Note not found: Ghost"');
    expect(html).not.toContain('data-note-id');
    expect(html).not.toContain('href');
  });
});
