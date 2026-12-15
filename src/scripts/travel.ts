/** Runs on click, Enter and Space, like a native button. */
const onActivate = (
  el: SVGElement,
  activate: (e: Event, byKeyboard: boolean) => void,
) => {
  el.addEventListener('click', (e) => activate(e, false));
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    activate(e, true);
  });
};

// ---- Level-of-detail drill: globe → country → state grid → city grid ----
const svg = document.getElementById(
  'us-map',
) as unknown as SVGSVGElement | null;
const backBtn = document.getElementById('map-back');

interface View {
  k: number;
  tx: number;
  ty: number;
}

if (svg && backBtn) {
  const { width: mapW, height: mapH } = svg.viewBox.baseVal;
  const WORLD: View = { k: 1, tx: 0, ty: 0 };

  /** What is on screen this frame. */
  let live = WORLD;
  /** Where the running animation ends; equals `live` once it settles. */
  let target = WORLD;
  // 0 = world, 1 = country, 2 = state grid, 3 = city (zoomed county)
  let levelIdx = 0;
  // Views that "Zoom out" returns to, one step at a time.
  const stack: { view: View; levelIdx: number }[] = [];

  /** Screen px per viewBox unit before zooming; the map letterboxes to fit. */
  const fitScale = () =>
    Math.min(svg.clientWidth / mapW, svg.clientHeight / mapH) || 1;

  // Pointer-dependent sizes, declared in travel.css.
  const cssNumber = (name: string) =>
    Number(getComputedStyle(svg).getPropertyValue(name));
  const pinBase = cssNumber('--pin-base');
  const pinGap = cssNumber('--pin-gap');

  /**
   * Map units per unit of pin artwork. Pins keep their size at any zoom, and
   * a map shrunk to fit a small screen does not shrink them with it.
   */
  const pinScale = (k: number) => (pinBase * Math.max(1, 1 / fitScale())) / k;

  const setView = (view: View) => {
    live = view;
    svg.style.setProperty('--k', String(view.k));
    svg.style.setProperty('--pin-scale', String(pinScale(view.k)));
    svg.style.setProperty('--tx', String(view.tx));
    svg.style.setProperty('--ty', String(view.ty));
  };

  const parseBounds = (bounds = '') => bounds.split(',').map(Number);
  const boundsOf = (region: SVGElement) => parseBounds(region.dataset.bounds);

  const MAX_LEVEL = 3;
  const pinEls = Array.from(document.querySelectorAll<SVGGElement>('.pin'));
  const pinPts = pinEls.map((el) => ({
    el,
    x: Number(el.dataset.x),
    y: Number(el.dataset.y),
  }));

  const applyOffset = (i: number, ox: number, oy: number, fanSide = '') => {
    const { el } = pinPts[i];
    const fan = el.querySelector<SVGGElement>('.pin-fan');
    if (fan) fan.style.transform = `translate(${ox}px, ${oy}px)`;
    el.dataset.fanSide = fanSide;
  };

  const setClusterState = (i: number, count: number, bounds?: string) => {
    const el = pinPts[i].el;
    if (count > 1 && bounds) {
      el.dataset.origLabel ??= el.getAttribute('aria-label') ?? '';
      el.setAttribute('aria-label', `${count} coffee shops — zoom in`);
      el.dataset.clusterBounds = bounds;
      const num = el.querySelector('.pin-count text');
      if (num) num.textContent = String(count);
      el.classList.add('cluster');
    } else {
      if (el.dataset.origLabel) {
        el.setAttribute('aria-label', el.dataset.origLabel);
      }
      el.classList.remove('cluster');
    }
  };

  // Declutter: shops too close together at the current zoom collapse into
  // ONE pin with a count badge (the maps "cluster" pattern); clicking it
  // zooms in a level. Only at the deepest level does anything still stacked
  // (e.g. two shops on the same downtown block) fan out with a small leg
  // instead, so every shop stays visible and clickable.
  const updateDeclutter = () => {
    // Distances here are in pin-artwork units, like --pin-gap.
    const scale = 1 / pinScale(live.k);
    // Chained greedy clustering (n is tiny).
    const used = new Set<number>();
    const clusters: number[][] = [];
    for (let i = 0; i < pinPts.length; i++) {
      if (used.has(i)) continue;
      const group = [i];
      used.add(i);
      let grew = true;
      while (grew) {
        grew = false;
        for (let j = 0; j < pinPts.length; j++) {
          if (used.has(j)) continue;
          const near = group.some(
            (m) =>
              Math.hypot(
                (pinPts[m].x - pinPts[j].x) * scale,
                (pinPts[m].y - pinPts[j].y) * scale,
              ) < pinGap,
          );
          if (near) {
            group.push(j);
            used.add(j);
            grew = true;
          }
        }
      }
      clusters.push(group);
    }

    for (const group of clusters) {
      const cx = group.reduce((a, m) => a + pinPts[m].x, 0) / group.length;
      const cy = group.reduce((a, m) => a + pinPts[m].y, 0) / group.length;

      if (group.length === 1) {
        const m = group[0];
        pinPts[m].el.classList.remove('clustered-hidden');
        setClusterState(m, 1);
        applyOffset(m, 0, 0);
      } else if (levelIdx >= MAX_LEVEL) {
        // Deepest zoom: can't drill further, so fan the stack out.
        // Leaves neighbors on the circle a little over --pin-gap apart.
        const radius = (pinGap * 0.6) / Math.sin(Math.PI / group.length);
        group.forEach((m, gi) => {
          const el = pinPts[m].el;
          el.classList.remove('clustered-hidden');
          setClusterState(m, 1);
          // Two pins fan left/right (reads best for teardrops).
          const angle =
            group.length === 2
              ? gi * Math.PI
              : -Math.PI / 2 + (gi * 2 * Math.PI) / group.length;
          applyOffset(
            m,
            (cx - pinPts[m].x) * scale + radius * Math.cos(angle),
            (cy - pinPts[m].y) * scale + radius * Math.sin(angle),
            ['left', '', 'right'][Math.round(Math.cos(angle)) + 1],
          );
        });
      } else {
        // Collapse the stack into one badge pin at the centroid.
        let rep = group[0];
        let best = Infinity;
        for (const m of group) {
          const d = Math.hypot(pinPts[m].x - cx, pinPts[m].y - cy);
          if (d < best) {
            best = d;
            rep = m;
          }
        }
        const xs = group.map((m) => pinPts[m].x);
        const ys = group.map((m) => pinPts[m].y);
        const bounds = `${Math.min(...xs)},${Math.min(...ys)},${Math.max(...xs)},${Math.max(...ys)}`;
        for (const m of group) {
          const el = pinPts[m].el;
          if (m === rep) {
            el.classList.remove('clustered-hidden');
            setClusterState(m, group.length, bounds);
            applyOffset(
              m,
              (cx - pinPts[m].x) * scale,
              (cy - pinPts[m].y) * scale,
            );
          } else {
            el.classList.add('clustered-hidden');
            setClusterState(m, 1);
            applyOffset(m, 0, 0);
          }
        }
      }
    }
  };

  const REGION_KINDS = ['country', 'state', 'county'];
  const regionEls = Array.from(
    document.querySelectorAll<SVGPathElement>('.us-map .has-pin'),
  );

  /** Tab reaches only what a pointer could: on screen, at the current level. */
  const updateFocusable = () => {
    const { k, tx, ty } = target;
    const halfW = svg.clientWidth / fitScale() / 2;
    const halfH = svg.clientHeight / fitScale() / 2;
    const onScreen = ([x0, y0, x1, y1]: number[]) =>
      k * x1 + tx > mapW / 2 - halfW &&
      k * x0 + tx < mapW / 2 + halfW &&
      k * y1 + ty > mapH / 2 - halfH &&
      k * y0 + ty < mapH / 2 + halfH;

    const activeKind =
      REGION_KINDS[Math.min(levelIdx, REGION_KINDS.length - 1)];
    for (const el of regionEls) {
      const active =
        el.classList.contains(activeKind) && onScreen(boundsOf(el));
      el.setAttribute('tabindex', active ? '0' : '-1');
    }
    for (const { el, x, y } of pinPts) {
      el.setAttribute('tabindex', onScreen([x, y, x, y]) ? '0' : '-1');
    }
  };

  let raf = 0;
  const easeInOut = (t: number) =>
    t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  const jumpTo = (view: View) => {
    cancelAnimationFrame(raf);
    target = view;
    setView(view);
    updateDeclutter();
    updateFocusable();
  };

  // One rAF loop drives the map and the pin counter-scale together; animated
  // separately they drift apart and the pins balloon mid-zoom.
  const animateTo = (view: View, dur = 620) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      jumpTo(view);
      return;
    }
    cancelAnimationFrame(raf);
    target = view;
    updateFocusable();
    const from = live;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const e = easeInOut(p);
      const mix = (a: number, b: number) => a + (b - a) * e;
      setView({
        k: mix(from.k, view.k),
        tx: mix(from.tx, view.tx),
        ty: mix(from.ty, view.ty),
      });
      if (p < 1) raf = requestAnimationFrame(step);
      else jumpTo(view);
    };
    raf = requestAnimationFrame(step);
  };

  const classForLevel = (i: number) =>
    i === 0 ? 'lod-world' : i === 1 ? 'lod-country' : 'lod-state';
  const setLevel = (i: number) => {
    levelIdx = i;
    svg.classList.remove('lod-world', 'lod-country', 'lod-state');
    svg.classList.add(classForLevel(i));
    backBtn.hidden = stack.length === 0;
  };

  const frameTarget = (bounds: number[], pad: number, maxK: number): View => {
    const [x0, y0, x1, y1] = bounds;
    const bw = Math.max(1, x1 - x0);
    const bh = Math.max(1, y1 - y0);
    const k = Math.min(mapW / (bw * pad), mapH / (bh * pad), maxK);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    return { k, tx: mapW / 2 - k * cx, ty: mapH / 2 - k * cy };
  };

  // "Zoom out" takes one step per level, however many regions were visited:
  // moving within a level adds no history, and a jump to a shallower level
  // (assistive tech can click any region) drops the steps it skips.
  const goTo = (view: View, toIdx: number, byKeyboard: boolean) => {
    while (stack.length > 0 && stack[stack.length - 1].levelIdx >= toIdx) {
      stack.pop();
    }
    if (toIdx > levelIdx) stack.push({ view: target, levelIdx });
    setLevel(toIdx);
    animateTo(view);
    // The activated region or cluster may be gone at the new level.
    if (byKeyboard) backBtn.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  };

  const zoomOut = () => {
    const prev = stack.pop();
    if (!prev) return;
    setLevel(prev.levelIdx);
    animateTo(prev.view);
  };

  // Zoom caps for reaching the country, state and city levels.
  const DRILL_MAX_K = [14, 26, 60];
  const REGION_PAD = [1.3, 1.3, 1.4];

  for (const el of regionEls) {
    const tier = REGION_KINDS.findIndex((kind) => el.classList.contains(kind));
    onActivate(el, (_, byKeyboard) =>
      goTo(
        frameTarget(boundsOf(el), REGION_PAD[tier], DRILL_MAX_K[tier]),
        tier + 1,
        byKeyboard,
      ),
    );
  }

  // Clicking a cluster badge pin zooms into that cluster's bounds, one level
  // at a time. Registered ahead of the collage's pin handler, so
  // stopImmediatePropagation keeps a cluster from opening one shop's collage.
  for (const el of pinEls) {
    onActivate(el, (e, byKeyboard) => {
      if (!el.classList.contains('cluster')) return;
      e.stopImmediatePropagation();
      const toIdx = Math.min(levelIdx + 1, MAX_LEVEL);
      goTo(
        frameTarget(
          parseBounds(el.dataset.clusterBounds),
          1.4,
          DRILL_MAX_K[toIdx - 1],
        ),
        toIdx,
        byKeyboard,
      );
    });
  }

  backBtn.addEventListener('click', zoomOut);
  document.addEventListener('keydown', (e) => {
    const collageOpen =
      document.getElementById('collage-overlay')?.hidden === false;
    if (e.key === 'Escape' && stack.length > 0 && !collageOpen) zoomOut();
  });

  // Click empty space (ocean, or any non-shop region) → zoom out one level.
  // Zoom-in targets (a shop region or a pin) are ignored here; they drill in.
  svg.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest('.has-pin') || t.closest('.pin')) return;
    if (stack.length > 0) zoomOut();
  });

  // Phones are too narrow for the world view to say much, so they open on the
  // shops, with the world one "Zoom out" away. Shops spread over several
  // countries keep the world level, where countries are what you can tap;
  // shops spread so wide that framing them gains nothing keep the world view.
  const openOnShops = () => {
    if (!matchMedia('(max-width: 600px)').matches) return false;
    const xs = pinPts.map((p) => p.x);
    const ys = pinPts.map((p) => p.y);
    const view = frameTarget(
      [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      1.5,
      DRILL_MAX_K[0],
    );
    if (view.k < 1.5) return false;
    const inOneCountry =
      document.querySelectorAll('.country.has-pin').length === 1;
    stack.push({ view: WORLD, levelIdx: 0 });
    setLevel(inOneCountry ? 1 : 0);
    jumpTo(view);
    return true;
  };

  if (!openOnShops()) {
    setLevel(0);
    jumpTo(WORLD);
  }

  // Pin size and clustering both depend on how far the map is shrunk to fit.
  new ResizeObserver(() => {
    setView(live);
    updateDeclutter();
    updateFocusable();
  }).observe(svg);
}

// ---- Coffee-shop collage ----
const overlay = document.getElementById('collage-overlay');
if (overlay) {
  const panels = Array.from(overlay.querySelectorAll<HTMLElement>('.collage'));

  let returnFocusTo: SVGElement | null = null;

  // The close button is a collage's only control, so it is the whole Tab cycle.
  const focusCloseButton = () =>
    overlay
      .querySelector<HTMLElement>('.collage:not([hidden]) .collage-close')
      ?.focus();

  const open = (pin: SVGElement) => {
    panels.forEach(
      (panel) => (panel.hidden = panel.dataset.id !== pin.dataset.id),
    );
    overlay.hidden = false;
    returnFocusTo = pin;
    focusCloseButton();
  };
  const close = () => {
    overlay.hidden = true;
    panels.forEach((panel) => (panel.hidden = true));
    returnFocusTo?.focus();
  };

  document.querySelectorAll<SVGElement>('.pin').forEach((pin) => {
    onActivate(pin, (e) => {
      e.stopPropagation();
      open(pin);
    });
  });

  overlay
    .querySelectorAll<HTMLElement>('[data-close]')
    .forEach((el) => el.addEventListener('click', close));
  // On the document because clicking a photo moves focus out of the dialog.
  document.addEventListener('keydown', (e) => {
    if (overlay.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      e.preventDefault();
      focusCloseButton();
    }
  });
}
