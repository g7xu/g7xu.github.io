// The force layout, shared by the build, which settles it, and the browser,
// which only wakes it when a node is dragged.

import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3';
import type { WikiData } from './wiki-data';

// The radius floor flattens every note under ~6 links into the same small
// dot, while hubs keep growing until the cap at ~99 links — so big hubs
// visibly pop. Unresolved phantoms get the same floor; they are faded via
// color, not size. SIZE_SCALE converts the formula's units to screen pixels.
const SIZE_SCALE = 0.5;

export function nodeRadius(linkCount: number): number {
  return SIZE_SCALE * Math.max(8, Math.min(3 * Math.sqrt(linkCount + 1), 30));
}

/** The nodes linked to each node, by index. */
export function findNeighbors(
  nodeCount: number,
  edges: WikiData['edges'],
): Set<number>[] {
  const neighbors = Array.from({ length: nodeCount }, () => new Set<number>());
  for (const [source, target] of edges) {
    neighbors[source].add(target);
    neighbors[target].add(source);
  }
  return neighbors;
}

/**
 * Returns the simulation stopped. Tuned so the graph settles into one round
 * disc (bbox aspect ~1.03): repulsion must stay GLOBAL — a distanceMax cutoff
 * lets satellite clusters drift out on long tethers — and centering strong
 * enough to pull them back, while short strong links mesh the core.
 */
export function createSimulation<
  N extends SimulationNodeDatum,
  L extends SimulationLinkDatum<N>,
>(nodes: N[], links: L[], radius: (node: N) => number): Simulation<N, L> {
  return forceSimulation<N, L>(nodes)
    .force('link', forceLink<N, L>(links).distance(110).strength(0.9))
    .force('charge', forceManyBody().strength(-300))
    .force('x', forceX(0).strength(0.35))
    .force('y', forceY(0).strength(0.35))
    .force(
      'collide',
      forceCollide<N>().radius((node) => radius(node) + 3),
    )
    .stop();
}

/** Deterministic, so the same vault always draws the same graph. */
export function settleLayout(
  nodeCount: number,
  edges: WikiData['edges'],
): WikiData['positions'] {
  const neighbors = findNeighbors(nodeCount, edges);
  const nodes: SimulationNodeDatum[] = neighbors.map(() => ({}));
  const links = edges.map(([source, target]) => ({ source, target }));
  createSimulation(nodes, links, (node) =>
    nodeRadius(neighbors[node.index!].size),
  ).tick(300);
  const round = (value: number) => Math.round(value * 10) / 10;
  return nodes.map(({ x, y }) => [round(x!), round(y!)]);
}
