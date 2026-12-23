import * as d3 from 'd3';
import type { WikiData } from './wiki-data';
import { createSimulation, findNeighbors, nodeRadius } from './wiki-layout';

interface GraphNode extends d3.SimulationNodeDatum {
  index: number;
  id: string;
  label: string;
  radius: number;
  unresolved: boolean;
  x: number;
  y: number;
}

// d3 swaps the indexes it is given for the nodes themselves.
interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: GraphNode;
  target: GraphNode;
}

interface GraphEvents {
  onOpen(id: string): void;
  onHover(id: string): void;
}

export interface WikiGraph {
  select(id: string | null): void;
  /** Centers a node and rings it. */
  pulse(id: string): void;
  /** Fades the nodes that do not match. */
  dim(matches: (id: string) => boolean): void;
  /** Call after the panel's size has changed. */
  resize(): void;
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const ENTRANCE_MS = 900;

// Labels keep a constant on-screen size: each <text> is counter-scaled by
// 1/zoom, so zooming in makes room between labels rather than enlarging them.
// A label that would overlap one already placed is culled, hubs placing first.
const LABEL_FONT = 10; // must match .node-label font-size in learning-wiki.css
const LABEL_GAP = 4; // px between node edge and label top
const LABEL_CHAR_WIDTH = LABEL_FONT * 0.62; // average glyph advance at LABEL_FONT
const LABEL_MAX_CHARS = 18;

// Labels fade in as you zoom closer, like Obsidian's graph view. Since
// collision culling keeps them from piling up, the overview can afford a
// faint hint of text; full strength arrives by ~1x.
function labelOpacityAt(zoom: number): number {
  return Math.max(0, Math.min(1, (zoom - 0.55) / 0.5));
}

function shortLabel(id: string): string {
  return id.length > LABEL_MAX_CHARS
    ? id.slice(0, LABEL_MAX_CHARS - 2) + '…'
    : id;
}

/**
 * Draws the graph into `panel`. Phones hide the panel, so nothing is drawn
 * until it has a size; calls made before then take effect once it does.
 */
export function createGraph(
  panel: HTMLElement,
  data: WikiData,
  events: GraphEvents,
): WikiGraph {
  let selectedId: string | null = null;
  let matches: (id: string) => boolean = () => true;
  let drawn: ReturnType<typeof drawGraph> | null = null;

  function resize() {
    if (panel.clientWidth === 0 || panel.clientHeight === 0) return;
    if (drawn) {
      drawn.fit(300);
      return;
    }
    drawn = drawGraph(panel, data, events);
    drawn.select(selectedId);
    drawn.dim(matches);
  }

  resize();
  return {
    resize,
    pulse: (id) => drawn?.pulse(id),
    select(id) {
      selectedId = id;
      drawn?.select(id);
    },
    dim(predicate) {
      matches = predicate;
      drawn?.dim(predicate);
    },
  };
}

function drawGraph(panel: HTMLElement, data: WikiData, events: GraphEvents) {
  const ids = [...data.notes.map((note) => note.id), ...data.unresolvedIds];
  const neighbors = findNeighbors(ids.length, data.edges);
  const nodes = ids.map((id, index): GraphNode => ({
    index,
    id,
    label: shortLabel(id),
    radius: nodeRadius(neighbors[index].size),
    unresolved: index >= data.notes.length,
    x: data.positions[index][0],
    y: data.positions[index][1],
  }));
  const links = data.edges.map(([source, target]) => ({
    source: nodes[source],
    target: nodes[target],
  }));
  // The order in which labels claim space; the id keeps it stable.
  const hubsFirst = [...nodes].sort(
    (a, b) => b.radius - a.radius || a.id.localeCompare(b.id),
  );

  const simulation = createSimulation<GraphNode, GraphLink>(
    nodes,
    links,
    (node) => node.radius,
  );
  // The positions arrive settled, so the simulation starts out cooled.
  simulation.alpha(simulation.alphaMin()).on('tick', placeNodes);

  const svg = d3.select(panel).select<SVGSVGElement>('#graph-svg');
  const viewport = svg.append('g');
  let zoom = 0;
  /** Jumps the entrance animation to its end; null when it is not running. */
  let finishEntrance: (() => void) | null = null;

  const zoomBehavior = d3
    .zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.25, 4])
    .on('zoom', ({ transform }: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
      viewport.attr('transform', transform.toString());
      // Panning moves every label alike, so none can start to collide.
      if (transform.k === zoom) return;
      zoom = transform.k;
      svg.style('--label-opacity', labelOpacityAt(zoom));
      placeLabels();
    });
  svg.call(zoomBehavior);

  const lineGroup = viewport
    .append('g')
    .attr('class', 'links')
    .selectAll('line')
    .data(links)
    .join('line')
    .attr('class', 'link');

  const nodeGroup = viewport
    .append('g')
    .attr('class', 'nodes')
    .selectAll<SVGGElement, GraphNode>('g')
    .data(nodes)
    .join('g')
    .attr('class', (d) => (d.unresolved ? 'node unresolved' : 'node'))
    .call(
      d3
        .drag<SVGGElement, GraphNode>()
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
      if (!d.unresolved) events.onOpen(d.id);
    })
    .on('mouseenter', (_e, d) => {
      highlightNeighborhood(d);
      if (!d.unresolved) events.onHover(d.id);
    })
    .on('mouseleave', clearHighlight);

  const circles = nodeGroup.append('circle').attr('r', (d) => d.radius);
  const labels = nodeGroup
    .append('text')
    .attr('class', 'node-label')
    .text((d) => d.label);

  document.getElementById('node-count')!.textContent =
    `${data.notes.length} notes · ${links.length} connections`;

  function placeNodes() {
    lineGroup
      .attr('x1', (d) => d.source.x)
      .attr('y1', (d) => d.source.y)
      .attr('x2', (d) => d.target.x)
      .attr('y2', (d) => d.target.y);
    nodeGroup.attr('transform', (d) => `translate(${d.x},${d.y})`);
    placeLabels();
  }

  // Boxes are in scaled coordinates before translation, which every box shares.
  function placeLabels() {
    // Circles are obstacles too, so a label never lands on another dot.
    const placed = nodes.map(({ x, y, radius }) => ({
      x0: (x - radius) * zoom,
      y0: (y - radius) * zoom,
      x1: (x + radius) * zoom,
      y1: (y + radius) * zoom,
    }));
    const visible = new Set<GraphNode>();
    for (const node of hubsFirst) {
      const halfWidth = (node.label.length * LABEL_CHAR_WIDTH) / 2;
      const y0 = (node.y + node.radius) * zoom + LABEL_GAP;
      const box = {
        x0: node.x * zoom - halfWidth,
        y0,
        x1: node.x * zoom + halfWidth,
        y1: y0 + LABEL_FONT + 4,
      };
      const collides = placed.some(
        (b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0,
      );
      if (!collides) {
        placed.push(box);
        visible.add(node);
      }
    }
    labels
      .attr('transform', `scale(${1 / zoom})`)
      // With the 1/zoom counter-scale, attribute units are screen px.
      .attr('y', (d) => d.radius * zoom + LABEL_GAP + LABEL_FONT)
      .classed('culled', (d) => !visible.has(d));
  }

  /** Moves the viewport, with a transition when `duration` is above zero. */
  function moveViewport(transform: d3.ZoomTransform, duration: number) {
    if (duration > 0 && !reducedMotion.matches) {
      svg
        .transition()
        .duration(duration)
        .call(zoomBehavior.transform, transform);
    } else {
      svg.interrupt().call(zoomBehavior.transform, transform);
    }
  }

  /** Centers the viewport on a point of the graph. */
  function centerOn(x: number, y: number, scale: number, duration: number) {
    moveViewport(
      d3.zoomIdentity
        .translate(panel.clientWidth / 2, panel.clientHeight / 2)
        .scale(scale)
        .translate(-x, -y),
      duration,
    );
  }

  /** Fits the whole graph to the panel's current size. */
  function fit(duration = 0) {
    finishEntrance?.();
    const pad = 70;
    const [minX, maxX] = d3.extent(nodes, (d) => d.x) as [number, number];
    const [minY, maxY] = d3.extent(nodes, (d) => d.y) as [number, number];
    const scale = Math.min(
      1.1,
      panel.clientWidth / (maxX - minX + pad * 2),
      panel.clientHeight / (maxY - minY + pad * 2),
    );
    centerOn((minX + maxX) / 2, (minY + maxY) / 2, scale, duration);
  }

  // Every node starts collapsed at the centroid and springs out to its settled
  // spot while the circles pop in; the labels fade up once things land.
  function playEntrance() {
    const final = nodes.map(({ x, y }) => ({ x, y }));
    const cx = d3.mean(final, (p) => p.x)!;
    const cy = d3.mean(final, (p) => p.y)!;
    const start = final.map(() => ({
      x: cx + (Math.random() - 0.5) * 30,
      y: cy + (Math.random() - 0.5) * 30,
    }));

    svg.style('--label-opacity', 0);
    circles
      .attr('r', 0)
      .transition()
      .duration(550)
      .delay((_d, i) => i * 3)
      .ease(d3.easeBackOut)
      .attr('r', (d) => d.radius);

    const spread = (progress: number) => {
      nodes.forEach((node, i) => {
        node.x = start[i].x + (final[i].x - start[i].x) * progress;
        node.y = start[i].y + (final[i].y - start[i].y) * progress;
      });
      placeNodes();
    };
    const timer = d3.timer((elapsed) => {
      if (elapsed >= ENTRANCE_MS) finishEntrance?.();
      else spread(d3.easeCubicOut(elapsed / ENTRANCE_MS));
    });
    finishEntrance = () => {
      finishEntrance = null;
      timer.stop();
      spread(1);
      svg.style('--label-opacity', labelOpacityAt(zoom));
    };
  }

  function highlightNeighborhood(node: GraphNode) {
    svg.classed('hovering', true);
    nodeGroup
      .classed('focus', (d) => d === node)
      .classed('neighbor', (d) => neighbors[node.index].has(d.index));
    lineGroup.classed(
      'link-active',
      (d) => d.source === node || d.target === node,
    );
  }

  function clearHighlight() {
    svg.classed('hovering', false);
    nodeGroup.classed('focus', false).classed('neighbor', false);
    lineGroup.classed('link-active', false);
  }

  function pulse(id: string) {
    // Lets the entrance mostly land before moving the viewport.
    if (finishEntrance) {
      setTimeout(() => {
        finishEntrance?.();
        pulse(id);
      }, 700);
      return;
    }
    const node = nodes.find((d) => d.id === id);
    if (!node) return;
    centerOn(node.x, node.y, 1.4, 500);
    if (reducedMotion.matches) return;

    viewport
      .append('circle')
      .attr('cx', node.x)
      .attr('cy', node.y)
      .attr('r', node.radius)
      .attr('fill', 'none')
      .attr('stroke', 'var(--graph-accent)')
      .attr('stroke-width', 2)
      .attr('opacity', 1)
      .transition()
      .duration(600)
      .attr('r', node.radius + 24)
      .attr('opacity', 0)
      .remove();
  }

  fit();
  placeNodes();
  if (!reducedMotion.matches) playEntrance();

  return {
    fit,
    pulse,
    select(id: string | null) {
      nodeGroup.classed('selected', (d) => d.id === id);
    },
    dim(matches: (id: string) => boolean) {
      nodeGroup.classed('search-dim', (d) => !matches(d.id));
    },
  };
}
