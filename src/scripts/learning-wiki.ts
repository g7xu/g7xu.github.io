import * as d3 from 'd3';
import { upgradeBilingualSpans } from './bilingual';
import { encodeHash, extractGraph, type WikiNote } from './wiki-parse';
import { renderNote } from './wiki-render';

declare global {
  interface Window {
    __WIKI_NOTES__: WikiNote[];
  }
}

interface SimNode extends d3.SimulationNodeDatum {
  id: string;
  folder: string;
  content: string;
  unresolved?: boolean;
}

interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  source: string | SimNode;
  target: string | SimNode;
}

const NOTES: WikiNote[] = window.__WIKI_NOTES__ || [];

if (NOTES.length === 0) {
  // The page shows its own empty state and has none of the elements used here.
  throw new Error('No wiki notes found');
}

const NOTE_BY_ID = new Map(NOTES.map((n) => [n.id, n]));

const noteTitle = document.getElementById('note-title')!;
const noteBody = document.getElementById('note-body')!;
const rightPanel = document.getElementById('right-panel')!;
const readerScroll = rightPanel.querySelector<HTMLElement>(
  '.right-panel-content',
)!;
const closeBtn = document.getElementById('close-btn')!;
const shell = document.getElementById('wiki-shell')!;
const leftPanel = document.getElementById('left-panel')!;
const drawerToggle = document.getElementById('mobile-toggle')!;
const fileTree = document.getElementById('file-tree')!;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// ── State ──
let selectedId: string | null = null;
let searchQuery = '';

/** The note id in the URL; empty when there is none or it is not valid encoding. */
function idFromHash(): string {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return '';
  }
}

const { edges, unresolvedIds } = extractGraph(NOTES, NOTE_BY_ID);

const neighbors = new Map<string, Set<string>>();
for (const n of NOTES) neighbors.set(n.id, new Set());
for (const id of unresolvedIds) neighbors.set(id, new Set());
for (const e of edges) {
  const s = e.source as string;
  const t = e.target as string;
  neighbors.get(s)?.add(t);
  neighbors.get(t)?.add(s);
}

// The radius floor flattens every note under ~6 links into the same small
// dot, while hubs keep growing until the cap at ~99 links — so big hubs
// visibly pop. Unresolved phantoms get the same floor; they are faded via
// color, not size. SIZE_SCALE converts the formula's units to screen pixels.
const SIZE_SCALE = 0.5;
const RADIUS_BY_ID = new Map<string, number>();
for (const [id, hood] of neighbors) {
  RADIUS_BY_ID.set(
    id,
    SIZE_SCALE * Math.max(8, Math.min(3 * Math.sqrt(hood.size + 1), 30)),
  );
}
function nodeRadius(id: string): number {
  return RADIUS_BY_ID.get(id) ?? SIZE_SCALE * 8;
}

// ── Folder tree ──
interface FolderNode {
  name: string;
  path: string;
  folders: Map<string, FolderNode>;
  notes: WikiNote[];
}

function makeFolder(name: string, path: string): FolderNode {
  return { name, path, folders: new Map(), notes: [] };
}

function buildFolderTree(notes: WikiNote[]): FolderNode {
  const root = makeFolder('', '');
  for (const note of notes) {
    if (!note.folder) {
      root.notes.push(note);
      continue;
    }
    const segments = note.folder.split('/');
    let cursor = root;
    let accPath = '';
    for (const seg of segments) {
      accPath = accPath ? `${accPath}/${seg}` : seg;
      if (!cursor.folders.has(seg)) {
        cursor.folders.set(seg, makeFolder(seg, accPath));
      }
      cursor = cursor.folders.get(seg)!;
    }
    cursor.notes.push(note);
  }
  return root;
}

const FOLDER_TREE = buildFolderTree(NOTES);
const expandedFolders = new Set<string>();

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

/** `query` is already lower-cased; empty matches everything. */
function noteMatches(note: WikiNote, query: string): boolean {
  return !query || note.id.toLowerCase().includes(query);
}

function folderHasMatch(folder: FolderNode, query: string): boolean {
  return (
    folder.notes.some((n) => noteMatches(n, query)) ||
    [...folder.folders.values()].some((child) => folderHasMatch(child, query))
  );
}

function renderFolder(
  folder: FolderNode,
  container: HTMLElement,
  query: string,
) {
  const folders = [...folder.folders.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const notes = [...folder.notes].sort((a, b) => a.id.localeCompare(b.id));

  for (const child of folders) {
    if (query && !folderHasMatch(child, query)) continue;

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
    setExpanded(expandedFolders.has(child.path) || query !== '');
    label.addEventListener('click', () => {
      const expanded = label.ariaExpanded !== 'true';
      if (expanded) expandedFolders.add(child.path);
      else expandedFolders.delete(child.path);
      setExpanded(expanded);
    });

    wrap.append(label, children);
    container.appendChild(wrap);
  }

  for (const note of notes) {
    if (!noteMatches(note, query)) continue;
    const item = makeButton('tree-note');
    item.dataset.id = note.id;
    item.textContent = note.id;
    item.title = note.folder ? `${note.folder}/${note.id}` : note.id;
    item.addEventListener('click', () => selectNote(note.id));
    container.appendChild(item);
  }
}

function buildTree() {
  fileTree.replaceChildren();
  renderFolder(FOLDER_TREE, fileTree, searchQuery.toLowerCase());
  if (!fileTree.hasChildNodes()) fileTree.append(emptyMessage(searchQuery));
  updateTreeSelection();
}

// Updates the items in place: rebuilding the tree would drop keyboard focus.
function updateTreeSelection() {
  for (const item of fileTree.querySelectorAll<HTMLElement>('.tree-note')) {
    const active = item.dataset.id === selectedId;
    item.classList.toggle('active', active);
    item.ariaCurrent = active ? 'true' : null;
  }
}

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
  const level = parseInt(heading.tagName.slice(1), 10);
  const section: HTMLElement[] = [heading];
  let el = heading.nextElementSibling as HTMLElement | null;
  while (el) {
    const m = el.tagName.match(/^H([1-6])$/);
    if (m && parseInt(m[1], 10) <= level) break;
    section.push(el);
    el = el.nextElementSibling as HTMLElement | null;
  }
  for (const node of section) node.classList.add('section-highlight');
  window.setTimeout(() => {
    for (const node of section) node.classList.remove('section-highlight');
  }, 1600);
}

noteBody.addEventListener('click', (e) => {
  const link = (e.target as HTMLElement).closest<HTMLElement>(
    '.wiki-link:not(.unresolved)',
  );
  // Modified clicks follow the href, which opens the note in a new tab.
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const { noteId = selectedId, heading } = link.dataset;
  if (!noteId) return;

  if (noteId !== selectedId || !heading) {
    selectNote(noteId);
    pulseNode(noteId);
  }
  if (heading) scrollToHeading(heading);
});

/** What had focus when the reader opened, so that closing can give it back. */
let opener: HTMLElement | null = null;

const isRendered = (el: HTMLElement) => el.getClientRects().length > 0;

function openReader() {
  if (!rightPanel.classList.contains('open')) {
    opener = document.activeElement as HTMLElement | null;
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

function selectNote(id: string) {
  const note = NOTE_BY_ID.get(id);
  if (!note) return;
  selectedId = id;

  noteTitle.textContent = id;
  // A followed link disappears with the old note; focus stays in the reader.
  if (noteBody.contains(document.activeElement)) readerScroll.focus();
  noteBody.innerHTML = renderNote(note.content, NOTE_BY_ID);
  // The renderer does not know which note it is in, so links to the note's own
  // headings arrive without an address.
  for (const link of noteBody.querySelectorAll('.heading-link')) {
    link.setAttribute('href', encodeHash(id));
  }
  upgradeBilingualSpans(noteBody);
  openReader();
  readerScroll.scrollTop = 0;

  updateTreeSelection();
  updateGraphSelection();
  // Assigning the hash pushes a history entry, so back and forward step
  // through notes.
  if (idFromHash() !== id) location.hash = encodeHash(id);
}

function closeNote() {
  const hadFocus = rightPanel.contains(document.activeElement);
  rightPanel.classList.remove('open');
  if (hadFocus && opener && isRendered(opener)) opener.focus();
  selectedId = null;
  updateTreeSelection();
  updateGraphSelection();
  // Assigning an empty hash would leave a dangling '#' in the URL.
  history.replaceState(null, '', location.pathname + location.search);
}

closeBtn.addEventListener('click', closeNote);

/** Follows the URL hash; ids that name no note leave the reader as it is. */
function openFromHash() {
  const id = idFromHash();
  if (!id) {
    if (selectedId !== null) closeNote();
    return;
  }
  if (id === selectedId || !NOTE_BY_ID.has(id)) return;
  selectNote(id);
  // Lets the entrance mostly land before moving the viewport.
  if (finishEntrance) setTimeout(() => pulseNode(id), 700);
  else pulseNode(id);
}

window.addEventListener('hashchange', openFromHash);

// ── Force graph ──
const svg = d3.select<SVGSVGElement, unknown>('#graph-svg');
const container = document.getElementById('graph-panel')!;

let simulation: d3.Simulation<SimNode, SimLink>;
let nodeGroup: d3.Selection<SVGGElement, SimNode, SVGGElement, unknown>;
let linkGroup: d3.Selection<SVGLineElement, SimLink, SVGGElement, unknown>;
let gMain: d3.Selection<SVGGElement, unknown, HTMLElement, unknown>;
let zoomBehavior: d3.ZoomBehavior<SVGSVGElement, unknown>;
let currentK = 1;

/** Jumps the entrance animation to its end; null when it is not running. */
let finishEntrance: (() => void) | null = null;

// Labels keep a constant on-screen size: each <text> is counter-scaled by
// 1/zoom, so zooming in makes room between labels rather than enlarging them.
// A label that would overlap one already placed is culled, hubs placing first.
const LABEL_FONT = 10; // must match .node-label font-size in learning-wiki.css
const LABEL_GAP = 4; // px between node edge and label top
const LABEL_CHAR_WIDTH = LABEL_FONT * 0.62; // average glyph advance at LABEL_FONT

// Labels fade in as you zoom closer, like Obsidian's graph view. Since
// collision culling keeps them from piling up, the overview can afford a
// faint hint of text; full strength arrives by ~1x.
function labelOpacityAt(k: number): number {
  return Math.max(0, Math.min(1, (k - 0.55) / 0.5));
}

function labelText(id: string): string {
  return id.length > 18 ? id.slice(0, 16) + '…' : id;
}

function updateLabels() {
  if (!nodeGroup) return;
  const k = currentK;
  // Node circles are obstacles too, so a label never lands on another dot.
  const placed = simulation.nodes().map((n) => {
    const r = nodeRadius(n.id) * k;
    return {
      x0: n.x! * k - r,
      y0: n.y! * k - r,
      x1: n.x! * k + r,
      y1: n.y! * k + r,
    };
  });
  const visible = new Set<string>();
  // Hubs first, id as tiebreaker so culling is stable frame to frame.
  const nodes = [...simulation.nodes()].sort(
    (a, b) => nodeRadius(b.id) - nodeRadius(a.id) || a.id.localeCompare(b.id),
  );
  for (const n of nodes) {
    // The zoom translation is common to every box, so screen-space overlap
    // can be tested in scaled (pre-translate) coordinates.
    const w = labelText(n.id).length * LABEL_CHAR_WIDTH;
    const cx = n.x! * k;
    const y0 = n.y! * k + nodeRadius(n.id) * k + LABEL_GAP;
    const box = { x0: cx - w / 2, y0, x1: cx + w / 2, y1: y0 + LABEL_FONT + 4 };
    const collides = placed.some(
      (b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0,
    );
    if (!collides) {
      placed.push(box);
      visible.add(n.id);
    }
  }
  nodeGroup
    .select<SVGTextElement>('.node-label')
    .attr('transform', `scale(${1 / k})`)
    // With the 1/k counter-scale, attribute units are effectively screen px.
    .attr('y', (d) => nodeRadius(d.id) * k + LABEL_GAP + LABEL_FONT)
    .classed('culled', (d) => !visible.has(d.id));
}

function initGraph() {
  // Phones hide the graph panel, and a graph nobody sees is not worth settling.
  if (container.clientWidth === 0 || container.clientHeight === 0) return;

  zoomBehavior = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.25, 4])
    .on('zoom', (e) => {
      gMain.attr('transform', e.transform);
      currentK = e.transform.k;
      svg.style('--label-opacity', String(labelOpacityAt(currentK)));
      updateLabels();
    });

  svg.call(zoomBehavior);

  gMain = svg.append('g');

  const nodes: SimNode[] = [
    ...NOTES.map((n) => ({ ...n })),
    ...unresolvedIds.map((id) => ({
      id,
      folder: '',
      content: '',
      unresolved: true,
    })),
  ];
  const links: SimLink[] = edges.map((e) => ({ ...e }));

  document.getElementById('node-count')!.textContent =
    `${NOTES.length} notes · ${links.length} connections`;

  // Tuned so the graph settles into one round disc (bbox aspect ~1.03):
  // repulsion must stay GLOBAL — a distanceMax cutoff lets satellite clusters
  // drift out on long tethers — and centering strong enough to pull them
  // back, while short strong links mesh the core. It settles around the origin
  // whatever the panel's size; zoomToFit does the rest.
  simulation = d3
    .forceSimulation<SimNode, SimLink>(nodes)
    .force(
      'link',
      d3
        .forceLink<SimNode, SimLink>(links)
        .id((d) => d.id)
        .distance(110)
        .strength(0.9),
    )
    .force('charge', d3.forceManyBody().strength(-300))
    .force('x', d3.forceX(0).strength(0.35))
    .force('y', d3.forceY(0).strength(0.35))
    .force(
      'collide',
      d3.forceCollide<SimNode>().radius((d) => nodeRadius(d.id) + 3),
    );

  linkGroup = gMain
    .append('g')
    .attr('class', 'links')
    .selectAll<SVGLineElement, SimLink>('line')
    .data(links)
    .join('line')
    .attr('class', 'link');

  nodeGroup = gMain
    .append('g')
    .attr('class', 'nodes')
    .selectAll<SVGGElement, SimNode>('g')
    .data(nodes)
    .join('g')
    .attr('class', (d) => (d.unresolved ? 'node unresolved' : 'node'))
    .call(
      d3
        .drag<SVGGElement, SimNode>()
        .on('start', (e, d) => {
          finishEntrance?.();
          if (!e.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', (e, d) => {
          d.fx = e.x;
          d.fy = e.y;
        })
        .on('end', (e, d) => {
          if (!e.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        }),
    )
    .on('click', (_e, d) => {
      if (!d.unresolved) selectNote(d.id);
    })
    .on('mouseenter', (_e, d) => highlightNeighborhood(d.id))
    .on('mouseleave', clearHighlight);

  nodeGroup.append('circle').attr('r', (d) => nodeRadius(d.id));

  nodeGroup
    .append('text')
    .attr('class', 'node-label')
    .text((d) => labelText(d.id));

  function ticked() {
    linkGroup
      .attr('x1', (d) => (d.source as SimNode).x!)
      .attr('y1', (d) => (d.source as SimNode).y!)
      .attr('x2', (d) => (d.target as SimNode).x!)
      .attr('y2', (d) => (d.target as SimNode).y!);
    nodeGroup.attr('transform', (d) => `translate(${d.x},${d.y})`);
    updateLabels();
  }

  simulation.on('tick', ticked);

  simulation.stop();
  for (let i = 0; i < 300; i++) simulation.tick();
  updateGraphSelection();
  updateSearchDimming();
  zoomToFit();
  if (reducedMotion.matches) ticked();
  else playEntrance();

  // Every node starts collapsed at the centroid and springs out to its settled
  // spot while the circles pop in; the labels fade up once things land.
  function playEntrance() {
    const final = nodes.map((n) => ({ x: n.x!, y: n.y! }));
    const cx = final.reduce((a, p) => a + p.x, 0) / final.length;
    const cy = final.reduce((a, p) => a + p.y, 0) / final.length;
    const start = final.map(() => ({
      x: cx + (Math.random() - 0.5) * 30,
      y: cy + (Math.random() - 0.5) * 30,
    }));

    svg.style('--label-opacity', '0');

    nodeGroup
      .select<SVGCircleElement>('circle')
      .attr('r', 0)
      .transition()
      .duration(550)
      .delay((_d, i) => i * 3)
      .ease(d3.easeBackOut)
      .attr('r', (d) => nodeRadius(d.id));

    const placeNodes = (progress: number) => {
      nodes.forEach((n, i) => {
        n.x = start[i].x + (final[i].x - start[i].x) * progress;
        n.y = start[i].y + (final[i].y - start[i].y) * progress;
      });
      ticked();
    };
    finishEntrance = () => {
      finishEntrance = null;
      placeNodes(1);
      svg.style('--label-opacity', String(labelOpacityAt(currentK)));
    };

    const duration = 900;
    let t0: number | null = null;
    function frame(now: number) {
      if (!finishEntrance) return;
      t0 ??= now;
      const t = (now - t0) / duration;
      if (t >= 1) {
        finishEntrance();
        return;
      }
      placeNodes(d3.easeCubicOut(t));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
}

/** Moves the viewport, with a transition when `duration` is above zero. */
function moveViewport(transform: d3.ZoomTransform, duration: number) {
  if (duration > 0 && !reducedMotion.matches) {
    svg.transition().duration(duration).call(zoomBehavior.transform, transform);
  } else {
    svg.interrupt().call(zoomBehavior.transform, transform);
  }
}

/** Fits the whole graph to the panel's current size. */
function zoomToFit(duration = 0) {
  finishEntrance?.();
  const W = container.clientWidth;
  const H = container.clientHeight;
  const nodes = simulation.nodes();
  if (nodes.length === 0) return;
  const pad = 70;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x!);
    maxX = Math.max(maxX, n.x!);
    minY = Math.min(minY, n.y!);
    maxY = Math.max(maxY, n.y!);
  }
  const w = maxX - minX + pad * 2;
  const h = maxY - minY + pad * 2;
  const scale = Math.min(1.1, W / w, H / h);
  const tx = W / 2 - (scale * (minX + maxX)) / 2;
  const ty = H / 2 - (scale * (minY + maxY)) / 2;
  moveViewport(d3.zoomIdentity.translate(tx, ty).scale(scale), duration);
}

function highlightNeighborhood(id: string) {
  if (!nodeGroup) return;
  const hood = neighbors.get(id) ?? new Set<string>();
  svg.classed('hovering', true);
  nodeGroup
    .classed('focus', (d) => d.id === id)
    .classed('neighbor', (d) => hood.has(d.id));
  linkGroup.classed(
    'link-active',
    (l) => (l.source as SimNode).id === id || (l.target as SimNode).id === id,
  );
}

function clearHighlight() {
  if (!nodeGroup) return;
  svg.classed('hovering', false);
  nodeGroup.classed('focus', false).classed('neighbor', false);
  linkGroup.classed('link-active', false);
}

function updateGraphSelection() {
  if (!nodeGroup) return;
  nodeGroup.classed('selected', (d) => d.id === selectedId);
}

function updateSearchDimming() {
  if (!nodeGroup) return;
  const q = searchQuery.toLowerCase();
  nodeGroup.classed('search-dim', (d) => !noteMatches(d, q));
}

// Centers the viewport on the node at 1.4x before ringing it.
function pulseNode(id: string) {
  if (!nodeGroup) return;
  finishEntrance?.();

  const target = simulation.nodes().find((n) => n.id === id);
  if (!target) return;

  const W = container.clientWidth;
  const H = container.clientHeight;
  const scale = 1.4;
  const tx = W / 2 - target.x! * scale;
  const ty = H / 2 - target.y! * scale;

  moveViewport(d3.zoomIdentity.translate(tx, ty).scale(scale), 500);
  if (reducedMotion.matches) return;

  const r = nodeRadius(id);
  const pulse = gMain
    .append('circle')
    .attr('cx', target.x!)
    .attr('cy', target.y!)
    .attr('r', r)
    .attr('fill', 'none')
    .attr('stroke', 'var(--graph-accent)')
    .attr('stroke-width', 2)
    .attr('opacity', 1);

  pulse
    .transition()
    .duration(600)
    .attr('r', r + 24)
    .attr('opacity', 0)
    .remove();
}

// ── Search ──
const searchInput = document.getElementById('search') as HTMLInputElement;
searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.trim();
  buildTree();
  updateSearchDimming();
});

// ── Phone note list ──
// Stands in for the folder tree and the graph, with a search box of its own.
const mobileItems = document.getElementById('mobile-note-items')!;
const mobileSearch = document.getElementById(
  'mobile-search',
) as HTMLInputElement;

function buildMobileList() {
  const query = mobileSearch.value.trim();
  const q = query.toLowerCase();
  mobileItems.replaceChildren();
  const sorted = [...NOTES].sort(
    (a, b) => a.folder.localeCompare(b.folder) || a.id.localeCompare(b.id),
  );
  let lastFolder: string | null = null;
  for (const note of sorted) {
    if (!noteMatches(note, q)) continue;
    if (note.folder !== lastFolder) {
      lastFolder = note.folder;
      if (note.folder) {
        const heading = document.createElement('div');
        heading.className = 'mobile-note-folder';
        heading.textContent = note.folder;
        mobileItems.appendChild(heading);
      }
    }
    const item = makeButton('mobile-note-item');
    item.textContent = note.id;
    item.addEventListener('click', () => selectNote(note.id));
    mobileItems.appendChild(item);
  }
  if (!mobileItems.hasChildNodes()) mobileItems.append(emptyMessage(query));
}

mobileSearch.addEventListener('input', buildMobileList);
buildMobileList();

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
  setTimeout(resizeGraph, 250);
});

// ── Start ──
buildTree();
initGraph();
openFromHash();

/** Refits the graph, or draws it if the panel was hidden until now. */
function resizeGraph() {
  if (!nodeGroup) initGraph();
  else if (container.clientWidth > 0) zoomToFit(300);
}

let resizeTimer = 0;
window.addEventListener('resize', () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(resizeGraph, 150);
});
