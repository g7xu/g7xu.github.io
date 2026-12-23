/**
 * Language tagging for hand-authored bilingual text.
 *
 * Chinese text is tagged `lang="zh-Hans"` so it picks up the CJK font stack in
 * global.css and is pronounced correctly by screen readers. Imported by both
 * the client-side toggle and build-time templates, so it must stay DOM-free.
 */

const HAN = /\p{Script=Han}/u;

export function hasHan(text: string): boolean {
  return HAN.test(text);
}

export function langFor(text: string): string {
  return hasHan(text) ? 'zh-Hans' : 'en';
}

/**
 * Props for `<Bi>` from a post's two titles. Frontmatter does not name either
 * title's language, so the Han test decides which side each one feeds.
 */
export function titlePair(
  title: string,
  titleAlt: string,
): { en: string; zh: string; initial: 'en' | 'zh' } {
  return hasHan(title)
    ? { en: titleAlt, zh: title, initial: 'zh' }
    : { en: title, zh: titleAlt, initial: 'en' };
}
