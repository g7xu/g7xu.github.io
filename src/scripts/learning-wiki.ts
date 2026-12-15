import { upgradeBilingualSpans } from './bilingual';
import type { WikiData } from './wiki-data';
import { loadFragment, prefetchFragment } from './wiki-fragments';
import { createGraph } from './wiki-graph';
import {
  createNoteTree,
  createPhoneList,
  matchesQuery,
} from './wiki-note-lists';
import { encodeHash, idFromHash } from './wiki-parse';

const data: WikiData = JSON.parse(
  document.getElementById('wiki-data')!.textContent,
);

if (data.notes.length === 0) {
  // The page shows its own empty state and has none of the elements used here.
  throw new Error('No wiki notes found');
}

const notesById = new Map(data.notes.map((note) => [note.id, note]));

const shell = document.getElementById('wiki-shell')!;
const leftPanel = document.getElementById('left-panel')!;
const drawerToggle = document.getElementById('mobile-toggle')!;
const fileTree = document.getElementById('file-tree')!;
const phoneItems = document.getElementById('mobile-note-items')!;
const rightPanel = document.getElementById('right-panel')!;
const readerScroll = rightPanel.querySelector<HTMLElement>(
  '.right-panel-content',
)!;
const noteTitle = document.getElementById('note-title')!;
const noteBody = document.getElementById('note-body')!;
const closeBtn = document.getElementById('close-btn')!;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let selectedId: string | null = null;

function prefetch(id: string | undefined) {
  const note = id === undefined ? undefined : notesById.get(id);
  if (note) prefetchFragment(note.file);
}

const tree = createNoteTree(fileTree, data.notes);
const phoneList = createPhoneList(phoneItems, data.notes);
const graph = createGraph(document.getElementById('graph-panel')!, data, {
  onOpen: (id) => selectNote(id),
  onHover: prefetch,
});

// ── Reader ──
function scrollToHeading(slug: string) {
  const heading = noteBody.querySelector<HTMLElement>(
    `[id="${CSS.escape(slug)}"]`,
  );
  if (!heading) return;
  const top =
    heading.getBoundingClientRect().top -
    readerScroll.getBoundingClientRect().top +
    readerScroll.scrollTop;
  readerScroll.scrollTo({
    top,
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
  highlightSection(heading);
}

function highlightSection(heading: HTMLElement) {
  const level = Number(heading.tagName.slice(1));
  const section: Element[] = [heading];
  let el = heading.nextElementSibling;
  while (el) {
    const next = el.tagName.match(/^H([1-6])$/);
    if (next && Number(next[1]) <= level) break;
    section.push(el);
    el = el.nextElementSibling;
  }
  for (const node of section) node.classList.add('section-highlight');
  setTimeout(() => {
    for (const node of section) node.classList.remove('section-highlight');
  }, 1600);
}

/** Replaces the note; a followed link goes with it, so focus moves up first. */
function setBody(...content: Node[]) {
  if (noteBody.contains(document.activeElement)) readerScroll.focus();
  noteBody.replaceChildren(...content);
  readerScroll.scrollTop = 0;
}

function makeMessage(text: string): HTMLElement {
  const message = document.createElement('p');
  message.className = 'reader-message';
  message.setAttribute('role', 'status');
  message.textContent = text;
  return message;
}

/** Counts up with every note shown, so that a slow response can tell it is stale. */
let latestRequest = 0;

async function showNote(id: string, heading?: string) {
  const request = ++latestRequest;
  noteTitle.textContent = id;
  noteBody.ariaBusy = 'true';
  const slow = setTimeout(() => setBody(makeMessage('Loading…')), 200);

  let html: string | null = null;
  try {
    html = await loadFragment(notesById.get(id)!.file);
  } catch {
    // Reported in the reader, once it is known to still be wanted.
  }
  clearTimeout(slow);
  if (request !== latestRequest) return;
  noteBody.ariaBusy = null;

  if (html === null) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'reader-retry';
    retry.textContent = 'Try again';
    retry.addEventListener('click', () => showNote(id, heading));
    setBody(makeMessage('This note could not be loaded.'), retry);
    return;
  }

  const template = document.createElement('template');
  template.innerHTML = html;
  setBody(template.content);
  // The renderer does not know which note it is in, so links to the note's own
  // headings arrive without an address.
  for (const link of noteBody.querySelectorAll('.heading-link')) {
    link.setAttribute('href', encodeHash(id));
  }
  upgradeBilingualSpans(noteBody);
  if (heading) scrollToHeading(heading);
}

/** What had focus when the reader opened, so that closing can give it back. */
let opener: HTMLElement | null = null;

const isRendered = (el: HTMLElement) => el.getClientRects().length > 0;

function openReader() {
  if (!rightPanel.classList.contains('open')) {
    opener = document.activeElement as HTMLElement | null;
    noteBody.replaceChildren();
    rightPanel.classList.add('open');
  }
  if (leftPanel.classList.contains('mobile-open')) {
    if (leftPanel.contains(document.activeElement)) {
      opener = drawerToggle;
      drawerToggle.focus();
    }
    setDrawerOpen(false);
  }
  // On phones the reader replaces the list that held focus.
  if (opener && !isRendered(opener)) closeBtn.focus();
}

function selectNote(id: string, heading?: string) {
  if (!notesById.has(id)) return;
  selectedId = id;
  openReader();
  void showNote(id, heading);
  tree.select(id);
  graph.select(id);
  // Assigning the hash pushes a history entry, so back and forward step
  // through notes.
  if (idFromHash(location.hash) !== id) location.hash = encodeHash(id);
}

function closeNote() {
  const hadFocus = rightPanel.contains(document.activeElement);
  rightPanel.classList.remove('open');
  if (hadFocus && opener && isRendered(opener)) opener.focus();
  selectedId = null;
  latestRequest++;
  tree.select(null);
  graph.select(null);
  // Assigning an empty hash would leave a dangling '#' in the URL.
  history.replaceState(null, '', location.pathname + location.search);
}

/** Follows the URL hash; ids that name no note leave the reader as it is. */
function openFromHash() {
  const id = idFromHash(location.hash);
  if (!id) {
    if (selectedId !== null) closeNote();
    return;
  }
  if (id === selectedId || !notesById.has(id)) return;
  selectNote(id);
  graph.pulse(id);
}

closeBtn.addEventListener('click', closeNote);
window.addEventListener('hashchange', openFromHash);

noteBody.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLElement>(
    '.wiki-link:not(.unresolved)',
  );
  // Modified clicks follow the href, which opens the note in a new tab.
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const { noteId = selectedId, heading } = link.dataset;
  if (!noteId) return;
  if (noteId === selectedId && heading) {
    scrollToHeading(heading);
    return;
  }
  selectNote(noteId, heading);
  graph.pulse(noteId);
});

// ── Note lists ──
for (const list of [fileTree, phoneItems]) {
  list.addEventListener('click', (e) => {
    const item = (e.target as Element).closest<HTMLElement>('[data-note-id]');
    if (item) selectNote(item.dataset.noteId!);
  });
}

for (const area of [fileTree, phoneItems, noteBody]) {
  for (const type of ['pointerover', 'focusin']) {
    area.addEventListener(type, (e) => {
      const item = (e.target as Element).closest<HTMLElement>('[data-note-id]');
      prefetch(item?.dataset.noteId);
    });
  }
}

const searchInput = document.getElementById('search') as HTMLInputElement;
searchInput.addEventListener('input', () => {
  const query = searchInput.value.trim();
  tree.filter(query);
  graph.dim((id) => matchesQuery(id, query));
});

const phoneSearch = document.getElementById(
  'mobile-search',
) as HTMLInputElement;
phoneSearch.addEventListener('input', () => {
  phoneList.filter(phoneSearch.value.trim());
});

// ── Left panel toggles ──
// The tree is a collapsible column on wide screens and a drawer over the graph
// on medium ones. Each has its own button and its own state.
function setDrawerOpen(open: boolean) {
  leftPanel.classList.toggle('mobile-open', open);
  drawerToggle.ariaExpanded = String(open);
}

drawerToggle.addEventListener('click', () => {
  setDrawerOpen(!leftPanel.classList.contains('mobile-open'));
});

const sidebarToggle = document.getElementById('sidebar-toggle')!;

// Must agree with the server-rendered .collapsed markup in learning-wiki.astro.
let sidebarOpen = false;

sidebarToggle.addEventListener('click', () => {
  sidebarOpen = !sidebarOpen;
  leftPanel.classList.toggle('collapsed', !sidebarOpen);
  shell.classList.toggle('panel-collapsed', !sidebarOpen);
  sidebarToggle.textContent = sidebarOpen ? '◀' : '▶';
  sidebarToggle.title = sidebarOpen ? 'Hide sidebar' : 'Show sidebar';
  sidebarToggle.ariaExpanded = String(sidebarOpen);
  // Waits out the panel's 0.22s width transition.
  setTimeout(graph.resize, 250);
});

let resizeTimer: ReturnType<typeof setTimeout> | undefined;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(graph.resize, 150);
});

openFromHash();
