import { describe, expect, it } from 'vitest';
import { renderNote } from './wiki-render';

const known = new Set(['Note', 'A & B']);
const render = (...lines: string[]) => renderNote(lines.join('\n'), known);

describe('code', () => {
  it('shows wiki syntax and math inside code as written', () => {
    expect(render('Write `[[Note]]`, `![[a.png]]` or `$x$`.')).toBe(
      '<p>Write <code>[[Note]]</code>, <code>![[a.png]]</code> or <code>$x$</code>.</p>\n',
    );
    expect(render('```', '[[Note]] $x$', '--- column-break', '```')).toBe(
      '<pre><code>[[Note]] $x$\n--- column-break\n</code></pre>\n',
    );
  });

  it('renders a code span inside a link alias', () => {
    const html = render('[[Note|the `a[0]` trick]]');
    expect(html).toContain('data-note-id="Note"');
    expect(html).toContain('>the <code>a[0]</code> trick</a>');
  });

  it('renders code spans and aliased links in a table', () => {
    const html = render(
      '| a | b |',
      '| - | - |',
      '| `[[x]]` | [[Note\\|`y`]] |',
    );
    expect(html).toContain('<td><code>[[x]]</code></td>');
    expect(html).toMatch(/<td><a [^>]*><code>y<\/code><\/a><\/td>/);
  });

  it('leaves code in a callout alone', () => {
    const html = render('> [!tip] T', '> ```', '> [[Note]]', '> ```');
    expect(html).toContain('<pre><code>[[Note]]\n</code></pre>');
  });
});

describe('heading anchors', () => {
  it.each([
    ["Floyd's cycle detection (tortoise & hare)"],
    ['What "multimodal" data is'],
    ['The $K_{3}$ and $a<b$ cases'],
    ['The $\\alpha$-$\\beta$ search'],
    ['Using `snake_case` & `<div>`'],
    ['A **bold** claim, an *italic* one'],
    ['复盘：什么是回顾？'],
    ['Überblick — naïve'],
    ['1. First & last'],
  ])('a link to "%s" finds its heading', (heading) => {
    const html = render(`[[#${heading}]]`, '', `## ${heading}`);
    const anchor = html.match(/data-heading="([^"]+)"/)?.[1];
    expect(anchor).toBeTruthy();
    expect(html).toContain(`<h2 id="${anchor}">`);
  });

  it('keeps math in a link to a heading out of its title', () => {
    const html = render('[[Note#The $K$ matrix|see]]');
    expect(html).toContain('title="Go to: Note § The &#36;K&#36; matrix"');
    expect(html).not.toContain('katex');
  });
});

describe('callouts', () => {
  it('renders the title and a Markdown body', () => {
    const html = render('> [!warning] Mind <this>', '> **bold** [[Note]]');
    expect(html).toContain('class="callout callout-warning"');
    expect(html).toContain('Mind &lt;this&gt;</span>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('data-note-id="Note"');
  });

  it('names an untitled callout after its type', () => {
    expect(render('> [!tip]', '> x')).toContain('>Tip</span>');
  });

  it('ends with the quote, and leaves unknown types as quotes', () => {
    expect(render('> [!note] T', '> in', '', 'out')).toMatch(
      /in<\/p>\n<\/div><\/div><p>out<\/p>/,
    );
    expect(render('> [!nope] T')).toContain('<blockquote>');
  });
});

describe('multi-column regions', () => {
  it('splits columns and applies their sizes', () => {
    const columns = render(
      '--- start-multi-column',
      'Number of Columns: 2',
      'Column Size: [2, 1]',
      '---',
      'left $x$',
      '--- column-break',
      '- right',
      '--- end-multi-column',
      'after',
    );
    expect(columns).toContain('style="grid-template-columns: 2fr 1fr;"');
    expect(columns.match(/class="multi-column-col"/g)).toHaveLength(2);
    expect(columns).toContain('class="katex"');
    expect(columns).toContain('<li>right</li>');
    expect(columns).toContain('<p>after</p>');
  });

  it('shares the width equally without settings', () => {
    const html = render(
      '--- start-multi-column',
      'a',
      '--- column-break',
      'b',
      '--- end-multi-column',
    );
    expect(html).toContain('grid-template-columns: repeat(2, 1fr);');
  });
});

it('renders inline and display math', () => {
  const html = render('$x$', '', '$$y$$');
  expect(html.match(/class="katex"/g)).toHaveLength(2);
  expect(html.match(/katex-display/g)).toHaveLength(1);
});

it('renders math without touching its separators', () => {
  const html = render('$$\\begin{matrix} a & b \\\\ c & d \\end{matrix}$$');
  expect(html).toContain('katex-display');
  expect(html).not.toContain('katex-error');
});
