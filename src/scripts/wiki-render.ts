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
  restoreMath,
} from './wiki-parse';

const markdown = new Marked({
  breaks: true,
  extensions: [calloutExtension, multiColumnExtension],
});

/**
 * Renders one Obsidian note to HTML. `notes` decides which wiki links resolve.
 *
 * Code stays masked until marked runs, because none of the rewrites before it
 * can tell code from prose.
 */
export function renderNote(
  content: string,
  notes: { has(id: string): boolean },
): string {
  const code = maskCode(content);
  const linked = convertWikiSyntax(code.text, notes, code.restore);
  const { text, blocks } = extractMath(padMultiColumnMarkers(linked));
  const html = markdown.parse(code.restore(text), { async: false });
  return restoreMath(addHeadingIds(html, blocks), blocks);
}
