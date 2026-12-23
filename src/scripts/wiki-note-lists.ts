import type { PublishedNote } from './wiki-data';

/** An empty query matches everything. */
export function matchesQuery(id: string, query: string): boolean {
  return id.toLowerCase().includes(query.toLowerCase());
}

function makeNoteButton(note: PublishedNote, className: string) {
  const button = makeButton(className);
  button.dataset.noteId = note.id;
  button.textContent = note.id;
  return button;
}

function makeButton(className: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  return button;
}

function emptyMessage(query: string): HTMLElement {
  const message = document.createElement('p');
  message.className = 'note-list-empty';
  message.textContent = `No notes match “${query}”`;
  return message;
}

// ── Folder tree ──
interface Folder {
  name: string;
  path: string;
  folders: Map<string, Folder>;
  notes: PublishedNote[];
}

function buildFolders(notes: PublishedNote[]): Folder {
  const root: Folder = { name: '', path: '', folders: new Map(), notes: [] };
  for (const note of notes) {
    let folder = root;
    for (const name of note.folder.split('/').filter(Boolean)) {
      let child = folder.folders.get(name);
      if (!child) {
        child = {
          name,
          path: `${folder.path}/${name}`,
          folders: new Map(),
          notes: [],
        };
        folder.folders.set(name, child);
      }
      folder = child;
    }
    folder.notes.push(note);
  }
  return root;
}

function folderHasMatch(folder: Folder, query: string): boolean {
  return (
    folder.notes.some((note) => matchesQuery(note.id, query)) ||
    [...folder.folders.values()].some((child) => folderHasMatch(child, query))
  );
}

export interface NoteTree {
  filter(query: string): void;
  select(id: string | null): void;
}

/** Buttons carry `data-note-id`; what a click on one does is up to the caller. */
export function createNoteTree(
  container: HTMLElement,
  notes: PublishedNote[],
): NoteTree {
  const root = buildFolders(notes);
  const expandedPaths = new Set<string>();
  let selectedId: string | null = null;

  function renderFolder(folder: Folder, parent: HTMLElement, query: string) {
    const folders = [...folder.folders.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const child of folders) {
      if (!folderHasMatch(child, query)) continue;

      const wrap = document.createElement('div');
      wrap.className = 'tree-folder';
      const label = makeButton('tree-folder-label');
      const marker = document.createElement('span');
      marker.ariaHidden = 'true';
      label.append(marker, child.name);
      const children = document.createElement('div');
      children.className = 'tree-children';
      renderFolder(child, children, query);

      const setExpanded = (expanded: boolean) => {
        marker.textContent = expanded ? '▾ ' : '▸ ';
        label.ariaExpanded = String(expanded);
        children.classList.toggle('collapsed', !expanded);
      };
      // A search opens every folder that has a match, without remembering it.
      setExpanded(expandedPaths.has(child.path) || query !== '');
      label.addEventListener('click', () => {
        const expanded = label.ariaExpanded !== 'true';
        if (expanded) expandedPaths.add(child.path);
        else expandedPaths.delete(child.path);
        setExpanded(expanded);
      });

      wrap.append(label, children);
      parent.append(wrap);
    }

    const matches = folder.notes
      .filter((note) => matchesQuery(note.id, query))
      .sort((a, b) => a.id.localeCompare(b.id));
    for (const note of matches) {
      const item = makeNoteButton(note, 'tree-note');
      item.title = note.folder ? `${note.folder}/${note.id}` : note.id;
      parent.append(item);
    }
  }

  // Updates the items in place: rebuilding the tree would drop keyboard focus.
  function markSelected() {
    for (const item of container.querySelectorAll<HTMLElement>('.tree-note')) {
      const active = item.dataset.noteId === selectedId;
      item.classList.toggle('active', active);
      item.ariaCurrent = active ? 'true' : null;
    }
  }

  function filter(query: string) {
    container.replaceChildren();
    renderFolder(root, container, query);
    if (!container.hasChildNodes()) container.append(emptyMessage(query));
    markSelected();
  }

  filter('');
  return {
    filter,
    select(id) {
      selectedId = id;
      markSelected();
    },
  };
}

// ── Phone list ──

/** A flat list under folder headings. Its buttons follow `createNoteTree`. */
export function createPhoneList(
  container: HTMLElement,
  notes: PublishedNote[],
): { filter(query: string): void } {
  const sorted = [...notes].sort(
    (a, b) => a.folder.localeCompare(b.folder) || a.id.localeCompare(b.id),
  );

  function filter(query: string) {
    container.replaceChildren();
    let lastFolder = '';
    for (const note of sorted) {
      if (!matchesQuery(note.id, query)) continue;
      if (note.folder !== lastFolder) {
        lastFolder = note.folder;
        const heading = document.createElement('div');
        heading.className = 'mobile-note-folder';
        heading.textContent = note.folder;
        container.append(heading);
      }
      container.append(makeNoteButton(note, 'mobile-note-item'));
    }
    if (!container.hasChildNodes()) container.append(emptyMessage(query));
  }

  filter('');
  return { filter };
}
