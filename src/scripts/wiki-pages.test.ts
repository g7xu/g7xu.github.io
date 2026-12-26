import { describe, expect, it } from 'vitest';
import {
  assignSlugs,
  collectLinks,
  demoteHeadings,
  describeNote,
  groupByFolder,
  pageHref,
  slugifyTitle,
} from './wiki-pages';
import { renderNote } from './wiki-render';

describe('slugifyTitle', () => {
  it.each([
    ['Regular language', 'regular-language'],
    ['401(k) Employer Match', '401k-employer-match'],
    ['OAuth 2.0', 'oauth-2-0'],
    [
      'Lance vs Parquet — AI-native storage',
      'lance-vs-parquet-ai-native-storage',
    ],
    ["Kleene's theorem", 'kleenes-theorem'],
    ['HTML & CSS', 'html-css'],
    ['snake_case/and.dots', 'snake-case-and-dots'],
    ['- RT-2 -', 'rt-2'],
    ['机器学习 笔记', '机器学习-笔记'],
    ['Théorème de Bézout', 'théorème-de-bézout'],
  ])('%s → %s', (title, slug) => {
    expect(slugifyTitle(title)).toBe(slug);
  });

  it('gives one slug to both Unicode forms of a title', () => {
    expect(slugifyTitle('Café'.normalize('NFD'))).toBe(
      slugifyTitle('Café'.normalize('NFC')),
    );
  });
});

describe('assignSlugs', () => {
  const note = (id: string, folder = '') => ({ id, folder });

  it('tells notes with one title apart by their folder', () => {
    expect(
      assignSlugs([
        note('Overview', 'Machine Learning'),
        note('Overview', 'Computer Vision/Geometry'),
        note('Neural Network', 'Machine Learning'),
      ]),
    ).toEqual([
      'machine-learning-overview',
      'computer-vision-geometry-overview',
      'neural-network',
    ]);
  });

  it('does not depend on the order of the notes', () => {
    const notes = [note('Overview', 'A'), note('Overview', 'B'), note('C')];
    const reversed = assignSlugs([...notes].reverse()).reverse();
    expect(reversed).toEqual(assignSlugs(notes));
  });

  it('refuses notes that their folder does not tell apart', () => {
    expect(() => assignSlugs([note('C++', 'Code'), note('C', 'Code')])).toThrow(
      /"Code\/C\+\+" and "Code\/C" would share/,
    );
    expect(() =>
      assignSlugs([note('A B'), note('B', 'A'), note('B', 'X')]),
    ).toThrow(/would share/);
  });

  it('refuses a title that leaves nothing for a slug', () => {
    expect(() => assignSlugs([note('???', 'Open')])).toThrow(/"Open\/\?\?\?"/);
  });
});

it('lists pages by folder and then by title', () => {
  expect(
    groupByFolder([
      { id: 'b', folder: 'Zed' },
      { id: 'index', folder: '' },
      { id: 'a', folder: 'Zed' },
    ]),
  ).toEqual([
    { folder: '', pages: [{ id: 'index', url: '/learning-wiki/index/' }] },
    {
      folder: 'Zed',
      pages: [
        { id: 'a', url: '/learning-wiki/a/' },
        { id: 'b', url: '/learning-wiki/b/' },
      ],
    },
  ]);
});

describe('pageHref', () => {
  const slugs = new Map([
    ['Note', 'note'],
    ['A & B', 'a-b'],
  ]);
  const render = (source: string) => renderNote(source, slugs, pageHref(slugs));

  it('sends links to the other notes’ pages', () => {
    expect(render('[[Note]]')).toContain('href="/learning-wiki/note/"');
    expect(render('[[A & B#Some Heading|x]]')).toContain(
      'href="/learning-wiki/a-b/#some-heading"',
    );
  });

  it('sends a link to one of the note’s own headings to its anchor', () => {
    const html = render('## Proof idea\n\n[[#Proof idea]]');
    expect(html).toContain('<h2 id="proof-idea">');
    expect(html).toContain('href="#proof-idea"');
  });

  it('leaves a link to a missing note without an address', () => {
    expect(render('[[Missing]]')).not.toContain('href');
  });
});

describe('demoteHeadings', () => {
  it('keeps the page title as the only h1', () => {
    expect(
      demoteHeadings(
        '<h1 id="a">A</h1><h2 id="b">B</h2><pre><code>&lt;h1&gt;</code></pre><h6>F</h6>',
      ),
    ).toBe(
      '<h2 id="a">A</h2><h3 id="b">B</h3><pre><code>&lt;h1&gt;</code></pre><h6>F</h6>',
    );
  });

  it('leaves a note alone that starts at the second level', () => {
    const html = '<h2 id="a">A</h2><h3 id="b">B</h3><hr>';
    expect(demoteHeadings(html)).toBe(html);
  });
});

it('collects links in both directions, once each', () => {
  const links = collectLinks([
    { id: 'A', folder: '', content: '[[B]] [[B#Part]] [[A]] [[Missing]]' },
    { id: 'B', folder: '', content: '[[C]] `[[A]]`' },
    { id: 'C', folder: '', content: '[[A]] [[B]]' },
  ]);
  expect(links.get('A')).toEqual({ outgoing: ['B'], incoming: ['C'] });
  expect(links.get('B')).toEqual({ outgoing: ['C'], incoming: ['A', 'C'] });
});

describe('describeNote', () => {
  it('reads the opening prose as plain text', () => {
    expect(
      describeNote(
        [
          '---',
          'tags:',
          '  - moc',
          '---',
          '**Summary**: A *language* is [[Regular language|regular]] if some `DFA` recognizes it, see [[Formal language#Strings]] and [the book](https://example.com).',
          '',
          '**Last updated**: 2026-12-02',
          '',
          '## Definition',
        ].join('\n'),
      ),
    ).toBe(
      'A language is regular if some DFA recognizes it, see Formal language and the book.',
    );
  });

  it('skips what is not prose', () => {
    expect(
      describeNote(
        [
          '# Title',
          '',
          '```js',
          'const skipped = true;',
          '```',
          '',
          '| a | b |',
          '| - | - |',
          '',
          '![[figure.png|300]]',
          '',
          '$$',
          'x^2',
          '$$',
          '',
          '> [!tip] Remember',
          '> - Keep the <span class="bilingual" data-alt="中文">text</span>.',
        ].join('\n'),
      ),
    ).toBe('Keep the text.');
  });

  it('keeps math that reads as text and drops the sentence around the rest', () => {
    expect(
      describeNote(
        'If $A$ is regular, so is $\\overline{A}$. A DFA with $n$ states runs in $O(n)$ time.',
      ),
    ).toBe('A DFA with n states runs in O(n) time.');
  });

  it('ends on a whole sentence, and not at an abbreviation', () => {
    const description = describeNote(
      `GSIs vs. LSIs, e.g. for one table, is the first choice that a new DynamoDB schema has to make. ${'Filler words follow. '.repeat(10)}`,
    );
    expect(description).toMatch(/^GSIs vs\. LSIs.* make\. .*follow\.$/);
    expect(description.length).toBeLessThanOrEqual(155);
  });

  it('cuts a long sentence at a word and marks the cut', () => {
    const description = describeNote('word '.repeat(60));
    expect(description).toMatch(/^(word )+word…$/);
    expect(description.length).toBeLessThanOrEqual(155);
  });

  it('is empty for a note without prose', () => {
    expect(describeNote('# Only a heading\n\n![[figure.png]]')).toBe('');
  });
});
