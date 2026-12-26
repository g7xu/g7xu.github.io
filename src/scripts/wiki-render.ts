import katex from 'katex';
import { Marked } from 'marked';
import { calloutExtension } from './wiki-callouts';
import {
  multiColumnExtension,
  padMultiColumnMarkers,
} from './wiki-multi-column';
import {
  addHeadingIds,
  convertWikiSyntax,
  extractMath,
  maskCode,
  MATH_SLOT_RE,
  readerHref,
  type ExtractedMath,
  type LinkHref,
} from './wiki-parse';

const markdown = new Marked({
  breaks: true,
  extensions: [calloutExtension, multiColumnExtension],
});

function restoreMath(html: string, blocks: ExtractedMath[]): string {
  return html.replace(MATH_SLOT_RE, (_, i: string) => {
    const { display, tex } = blocks[Number(i)];
    try {
      return katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
      });
    } catch {
      return `<span class="math-error">${tex}</span>`;
    }
  });
}

/**
 * Renders one Obsidian note to HTML. `notes` decides which wiki links resolve
 * and `href` where they lead.
 *
 * Code stays masked until marked runs, because none of the rewrites before it
 * can tell code from prose.
 */
export function renderNote(
  content: string,
  notes: { has(id: string): boolean },
  href: LinkHref = readerHref,
): string {
  const code = maskCode(content);
  const linked = convertWikiSyntax(code.text, notes, code.restore, href);
  const { text, blocks } = extractMath(padMultiColumnMarkers(linked));
  const html = markdown.parse(code.restore(text), { async: false });
  return restoreMath(addHeadingIds(html, blocks), blocks);
}
