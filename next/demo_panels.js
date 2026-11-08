/* V.E.R.A. demo — the show's panels (public reactor page only).
   While the show runs she puts up three small cards, one per promise the
   site makes: she remembers (memory), she guards (a scam check), she plans
   (a calm week). Each is a labelled EXAMPLE, static, with no network calls.
   Design bar: instrument cluster, not text-in-boxes — HUD corner brackets,
   hierarchy, motion. window.VERA_HUB = { show, reset, dissolve }. */
(function () {
  'use strict';
  if (!new URLSearchParams(location.search).has('demo')) return;

  const css = document.createElement('style');
  css.textContent = `
    #hub-dock { position: fixed; right: 18px; top: 118px; z-index: 4;
      display: flex; flex-direction: column; gap: 12px; width: 276px;
      pointer-events: none; font-family: 'Rajdhani', sans-serif; }
    .hub-panel { position: relative; background: rgba(5,14,23,0.9);
      border: 1px solid rgba(63,217,255,0.26); border-radius: 4px;
      box-shadow: 0 0 26px rgba(63,217,255,0.1), inset 0 0 40px rgba(63,217,255,0.03);
      color: #cfe4ec; overflow: hidden;
      animation: hub-in 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
    .hub-panel::before, .hub-panel::after { content: ''; position: absolute;
      width: 11px; height: 11px; pointer-events: none; }
    .hub-panel::before { top: -1px; left: -1px;
      border-top: 2px solid rgba(63,217,255,0.9); border-left: 2px solid rgba(63,217,255,0.9); }
    .hub-panel::after { bottom: -1px; right: -1px;
      border-bottom: 2px solid rgba(63,217,255,0.9); border-right: 2px solid rgba(63,217,255,0.9); }
    @keyframes hub-in { from { opacity: 0; transform: translateX(46px) scale(0.97); }
      to { opacity: 1; transform: none; } }
    @keyframes hub-out { to { opacity: 0; transform: translateX(46px) scale(0.96); } }
    .hub-panel h4 { margin: 0; padding: 8px 12px 7px; font-size: 11px;
      letter-spacing: 0.26em; color: #3fd9ff; text-transform: uppercase;
      display: flex; justify-content: space-between; align-items: baseline;
      border-bottom: 1px solid rgba(63,217,255,0.14);
      background: rgba(63,217,255,0.05); }
    .hub-panel h4 .glyph { color: rgba(63,217,255,0.65); margin-right: 6px; }
    .hub-panel h4 .tag { font-size: 9px; letter-spacing: 0.2em; color: rgba(127,184,204,0.55); }
    .hub-panel h4 .tag.live { color: #3fffc2; }
    .hub-panel h4 .tag.live::before { content: '●'; font-size: 7px;
      margin-right: 4px; vertical-align: 1px; animation: hub-blip 2s ease-in-out infinite; }
    @keyframes hub-blip { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
    .hub-body { padding: 8px 12px 10px; }

    .ex-row { display: flex; justify-content: space-between; gap: 10px;
      padding: 5px 0; font-size: 13px; align-items: baseline; }
    .ex-row + .ex-row { border-top: 1px solid rgba(63,217,255,0.07); }
    .ex-row .k { color: #eaf6fb; }
    .ex-row .v { color: rgba(159,195,210,0.85); font-size: 12px; text-align: right; }
    .ex-row.warn .k::before { content: '▲ '; color: #ffb547; font-size: 9px; }
    .ex-row.ok .v { color: #3fffc2; }
    .ex-msg { font-size: 12.5px; line-height: 1.4; color: #cfe4ec; font-style: italic;
      padding: 2px 0 6px; border-bottom: 1px solid rgba(63,217,255,0.12); margin-bottom: 4px; }
    .ex-verdict { margin-top: 8px; font-size: 14px; font-weight: 600; letter-spacing: 0.06em;
      color: #ff7a85; }
    .ex-foot { margin-top: 8px; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase;
      color: rgba(127,184,204,0.6); }

    @media (max-width: 900px) {
      #hub-dock { top: auto; bottom: 78px; left: 8px; right: 8px; width: auto;
        align-items: flex-end;
        flex-direction: row; overflow-x: auto; pointer-events: auto;
        -webkit-overflow-scrolling: touch; scroll-snap-type: x proximity;
        scrollbar-width: none; }
      /* the fade says "more this way" only while more is that way */
      #hub-dock.more { -webkit-mask-image: linear-gradient(90deg, #000 82%, transparent);
        mask-image: linear-gradient(90deg, #000 82%, transparent); }
      .hub-panel { width: min(300px, 82vw); flex: 0 0 auto; scroll-snap-align: start;
        backdrop-filter: none; background: rgba(5, 14, 23, 0.95); }
      /* end room so the newest card can snap left, never right-aligned beside a scrap */
      #hub-dock::after { content: ''; flex: 0 0 calc(100% - min(300px, 82vw) - 12px); } }
    @media (min-width: 641px) and (max-width: 900px) {
      #hub-dock { bottom: 150px; } }  /* tablets: clear the talk bar */`;
  document.head.appendChild(css);

  const dock = document.createElement('div');
  dock.id = 'hub-dock';
  document.body.appendChild(dock);
  const edge = () => dock.classList.toggle('more',
    dock.scrollLeft + dock.clientWidth < dock.scrollWidth - 4);
  dock.addEventListener('scroll', edge, { passive: true });
  // Phones dock the cards in a row: follow the newest one, or the audience
  // only ever sees the first card while she talks about the third.
  function follow(el) {
    if (dock.scrollWidth > dock.clientWidth)
      dock.scrollTo({ left: Math.max(0, el.offsetLeft - 12), behavior: 'smooth' });
    edge();
  }


  function panel(id, glyph, title, tag) {
    const div = document.createElement('div');
    div.className = 'hub-panel'; div.id = id;
    const h = document.createElement('h4');
    const t = document.createElement('span');
    const g = document.createElement('span'); g.className = 'glyph'; g.textContent = glyph;
    t.append(g, document.createTextNode(title));
    const badge = document.createElement('span'); badge.className = 'tag'; badge.textContent = tag;
    h.append(t, badge);
    const body = document.createElement('div');
    body.className = 'hub-body';
    div.append(h, body);
    dock.appendChild(div);
    return { body };
  }

  /* ---- the show's panels: what the site promises, shown not told ----
     Each is an illustration of one thing the full VERA does, tagged EXAMPLE
     so nobody mistakes it for their own data. No network, no timers. */
  function rows(body, items) {
    for (const [k, v, cls] of items) {
      const r = document.createElement('div'); r.className = 'ex-row' + (cls ? ' ' + cls : '');
      const a = document.createElement('span'); a.className = 'k'; a.textContent = k;
      const b = document.createElement('span'); b.className = 'v'; b.textContent = v;
      r.append(a, b); body.appendChild(r);
    }
  }
  function foot(body, text) {
    const f = document.createElement('div'); f.className = 'ex-foot'; f.textContent = text;
    body.appendChild(f);
  }

  function showMemory() {
    const p = panel('hub-memory', '◇', 'She remembers', 'EXAMPLE');
    rows(p.body, [
      ['Sister’s birthday', 'Fri 14th'],
      ['Tea, not coffee', 'after 9 pm'],
      ['Big interview', 'ask how it went'],
    ]);
    foot(p.body, 'Plain files on your PC · yours to read and delete');
  }

  function showGuardian() {
    const p = panel('hub-guardian', '⛨', 'Scam check', 'EXAMPLE');
    const msg = document.createElement('div'); msg.className = 'ex-msg';
    msg.textContent = '“Your package is held. Pay the $1.99 fee within 24h: parcel-redeliver.co”';
    p.body.appendChild(msg);
    rows(p.body, [
      ['Rush', '24 hours', 'warn'],
      ['Link', 'not the carrier’s site', 'warn'],
      ['Ask', 'a tiny card payment', 'warn'],
    ]);
    const v = document.createElement('div'); v.className = 'ex-verdict';
    v.textContent = 'Scam. Don’t tap it.';
    p.body.appendChild(v);
  }

  function showPlan() {
    const p = panel('hub-plan', '▦', 'A calm week', 'EXAMPLE');
    rows(p.body, [
      ['Mon', 'Report due · start Sun night'],
      ['Wed', 'Proposal due · 2 h block Tue'],
      ['Thu', 'Evening kept free', 'ok'],
      ['Fri', 'Birthday dinner, 7 pm'],
    ]);
  }

  const ACTS = { memory: showMemory, guardian: showGuardian, plan: showPlan };

  window.VERA_HUB = {
    show(name) {
      if (document.getElementById('hub-' + name)) return;  // already on stage
      const act = ACTS[name];
      if (act) {
        act(); document.body.classList.add('hub-on');  // phones re-zone around the hub
        const el = document.getElementById('hub-' + name);
        if (el) requestAnimationFrame(() => follow(el));
      }
    },
    reset() {
      dock.replaceChildren();
      dock.classList.remove('more');
      document.body.classList.remove('hub-on');
    },
    dissolve() {
      // The stage, not the cockpit: panels are a performance, and when the
      // show ends they leave — the empty stage is the invitation.
      const panels = [...dock.children];
      panels.forEach((p, i) => {
        p.style.animation = `hub-out 0.5s ${i * 80}ms cubic-bezier(0.4, 0, 0.9, 0.4) forwards`;
      });
      setTimeout(() => window.VERA_HUB.reset(), 600 + panels.length * 80);
    },
  };
})();
