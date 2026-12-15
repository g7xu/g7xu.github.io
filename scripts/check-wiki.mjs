// Fails the build on wiki content that the site would silently show broken.
// The vault is read through the site's own modules, which Node runs directly by
// stripping their types.
//
// Dangling wiki-links only warn: the graph draws them as unresolved nodes, and
// they often mark notes still to be written.

import { listFiles, loadNotes, NOTES_DIR } from '../src/scripts/wiki-notes.ts';
import { embeddedImages, linkedNotes } from '../src/scripts/wiki-parse.ts';

const ATTACHMENTS_DIR = 'obs_notes/attachments';

const notes = loadNotes();
const noteIds = new Set(notes.map((note) => note.id));
// Compared exactly rather than with existsSync: macOS ignores case locally,
// but the deployed site does not.
const attachments = new Set(listFiles(ATTACHMENTS_DIR));

const errors = [];
const danglingSources = new Map();

if (notes.length === 0) {
  errors.push(`no notes found under ${NOTES_DIR}/`);
}

for (const { id, folder, content } of notes) {
  for (const filename of embeddedImages(content)) {
    if (!attachments.has(filename)) {
      const file = [folder, `${id}.md`].filter(Boolean).join('/');
      errors.push(`${file}: missing image ${filename}`);
    }
  }

  for (const target of linkedNotes(content)) {
    if (target !== id && !noteIds.has(target)) {
      danglingSources.set(target, danglingSources.get(target) ?? id);
    }
  }
}

if (danglingSources.size > 0) {
  console.warn(
    `check-wiki: ${danglingSources.size} dangling wiki-link target(s)`,
  );
  for (const [target, source] of danglingSources) {
    console.warn(`  ${target} (first linked from ${source})`);
  }
}

if (errors.length > 0) {
  console.error(`check-wiki: ${errors.length} error(s)`);
  for (const error of errors) {
    console.error(`  ${error}`);
  }
  process.exitCode = 1;
} else {
  console.log(`check-wiki: ${notes.length} notes OK`);
}
