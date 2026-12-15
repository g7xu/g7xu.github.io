/** Settings for the first-visit tour. How it works: scripts/swarm.ts. */

/**
 * Who shows up to build the page. Each page view draws `cursors` of these at
 * random, so the crew differs from visit to visit. Keep entries short; they
 * sit in a name tag beside a 22px cursor.
 */
export const SWARM_CREW = [
  'Claude',
  'Opus',
  'Sonnet',
  'Haiku',
  'ChatGPT',
  'GPT-5',
  'Codex',
  'Gemini',
  'Llama',
  'DeepSeek',
  'Qwen',
  'Kimi',
  'Jason',
  'Xueheng Zhou',
];

/** Six agents in the workshop palette: rust, ink, coffee, slate, espresso, dark rust. */
const crowd = {
  cursors: '6',
  colors: '#c2410c,#2f5f8f,#8a7359,#475569,#3a2a1d,#9a3412',
  scope: 'viewport',
  // Fast enough to build a region in the time the pan takes to cross it.
  speed: '5',
  trigger: 'manual',
};

export const pageSwarm = { ...crowd, linger: '0' };

export const headerSwarm = {
  ...crowd,
  linger: '600',
  // Keeps the page swarm off the header.
  'data-swarm-ignore': true,
  class: 'swarm-header',
};
