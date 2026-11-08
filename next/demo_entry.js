/* V.E.R.A. demo — entry gate (public pages only).
   Browsers refuse to speak or listen until the visitor clicks something, so
   the first click is made to count: a DEMO MODE gate centered over the ring
   that turns on sound AND arms the "say Vera" wake word in one gesture.
   Loaded before demo_live.js / map_interview.js so they can subscribe.
   window.VERA_ENTRY = { done, voice, fresh, onDone(cb) } — cb(voice) fires
   once the visitor chooses (immediately, if they chose earlier this session). */
(function () {
  'use strict';
  if (!new URLSearchParams(location.search).has('demo')) return;

  const cbs = [];
  const ENTRY = window.VERA_ENTRY = {
    done: false, voice: false, fresh: false,
    onDone(cb) { ENTRY.done ? cb(ENTRY.voice) : cbs.push(cb); },
  };

  // The visitor's Seed (their saved second brain) personalizes everything:
  // a deterministic hue derived from it makes each returning visitor's
  // interface their own — no two Seeds render the same V.E.R.A.
  let seed = null;
  try { seed = JSON.parse(localStorage.getItem('vera_brain_v1') || 'null'); } catch {}
  if (seed && !(seed.name && Array.isArray(seed.nodes) && seed.nodes.length)) seed = null;
  if (seed) {
    const sig = seed.name + '|' + seed.nodes.map(n => n.label).join('|');
    const hue = [...sig].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
    window.VERA_SEED = { name: seed.name, hue, nodes: seed.nodes };
    // CLAMPED. This used to rotate the WHOLE DOCUMENT by an arbitrary 0-359°
    // hash, so any returning visitor whose Seed hashed into the warm range saw
    // the entire interface — ring, text, nodes, chrome — rendered ORANGE, and
    // no palette fix could ever reach it (the filter is applied after paint).
    // the owner's own Seed hashed there, which is why he saw orange for weeks
    // while fresh visitors and every screenshot showed cyan. Personalisation
    // must never be able to leave the brand: a narrow cool band only.
    const tint = (hue % 51) - 25;                      // -25°..+25°
    if (Math.abs(tint) > 4) document.documentElement.style.filter = `hue-rotate(${tint}deg)`;
  }
  // A visitor who arrives from a "try this" card (?try=scam|plan) came to do
  // one thing: no montage, their box focused with the right prompt. The show
  // only plays for fresh, intent-less arrivals.
  const INTENTS = {
    scam: { hint: 'Paste the message here',
            value: '' },
    plan: { hint: 'What\u2019s on your plate this week?',
            value: 'Help me plan a calm week. I\u2019ve got ' },
  };
  const intent = INTENTS[new URLSearchParams(location.search).get('try')] || null;
  function applyIntent() {
    if (!intent) return;
    let tries = 0;
    (function seat() {  // demo_live builds the input after this script runs
      const input = document.getElementById('demo-input');
      if (!input) { if (++tries < 40) setTimeout(seat, 100); return; }
      // Clear the attract reel off the stage: they came with a task.
      try { if (window.VERA_REEL_STOP) window.VERA_REEL_STOP(); } catch {}
      try { if (window.VERA_HUB) window.VERA_HUB.reset(); } catch {}
      try { if (window.VERA_TRANSCRIPT_RESET) window.VERA_TRANSCRIPT_RESET(); } catch {}
      try { speechSynthesis.cancel(); } catch {}
      try { const el = window.VERA_AUDIO_EL; if (el && !el.paused) el.pause(); } catch {}
      input.placeholder = intent.hint;
      // Replies down? The scam visitor still leaves with the signs to look
      // for: the show's scam card stays up, and the box says why.
      if (intent === INTENTS.scam) {
        const offline = () => {
          try { if (window.VERA_HUB) window.VERA_HUB.show('guardian'); } catch {}
          input.placeholder = 'Offline · try again soon';
        };
        if (window.VERA_LINK_OK === false) offline();
        else window.addEventListener('vera-link', e => { if (e.detail === false) offline(); }, { once: true });
      }
      if (intent.value && !input.value) input.value = intent.value;
      // The show (and its closing offer of the list) was skipped, so offer
      // the founders list a moment after her first reply instead.
      try {
        const log = document.getElementById('transcript');
        if (log && window.MutationObserver) {
          const mo = new MutationObserver(() => {
            if (!log.querySelector('.line.jarvis')) return;
            mo.disconnect();
            setTimeout(() => { try { window.VERA_INSTALL && window.VERA_INSTALL.offer(); } catch {} }, 4000);
          });
          mo.observe(log, { childList: true });
        }
      } catch {}
      try { input.focus({ preventScroll: true }); } catch { input.focus(); }
      try { input.setSelectionRange(input.value.length, input.value.length); } catch {}
    })();
  }
  function finish(voice, fresh) {
    if (intent) fresh = false;
    ENTRY.done = true; ENTRY.voice = voice; ENTRY.fresh = fresh;
    applyIntent();
    // A task arrival skipped the gate; it must not decide the rest of the tab.
    if (!intent) { try { sessionStorage.setItem('vera_entry', voice ? 'voice' : 'silent'); } catch {} }
    cbs.splice(0).forEach(cb => { try { cb(voice); } catch {} });
  }

  // iOS WebKit (ALL iPhone browsers, Chrome included) only lets audio play
  // from an element created inside a tap. Bless ONE element and every future
  // line — reel, replies, acks — speaks through it. Hoisted out of close()
  // because the gate-skip fast path below NEVER runs close(): revisit pages
  // had no blessing at all, so playB64's el.play() rejected into a bare
  // finish() and every reply died mute in under a second — which read as
  // "she can't hear me" when she'd heard perfectly and answered silently.
  function bless() {
    try {
      let el = window.VERA_AUDIO_EL;
      if (!el) {
        el = new Audio();
        el.playsInline = true;
        el.setAttribute('playsinline', '');
        window.VERA_AUDIO_EL = el;
      }
      if (el.paused) {  // never yank a line that is audibly playing
        // iOS IGNORES the volume property — muted is the only real gag.
        // Without it, iPhones speak the blessing file ("Yes?") out loud.
        el.muted = true;
        el.volume = 0;
        el.src = 'voice/wake.mp3';
        el.play().then(() => { el.pause(); el.muted = false; el.volume = 1; el.currentTime = 0; })
          .catch(() => { el.muted = false; el.volume = 1; });
      }
    } catch { /* audio stays best-effort */ }
  }

  // Already chose this session (navigating between pages): no second gate —
  // but no gate tap either, so borrow the FIRST real tap for the blessing.
  let prior = null;
  try { prior = sessionStorage.getItem('vera_entry'); } catch {}
  // A task arrival (?try=scam, ?try=plan) came to type, not to choose: no gate.
  if (prior || intent) {
    document.addEventListener('click', bless, { once: true, capture: true });
    finish(prior === 'voice', false);
    return;
  }

  const css = document.createElement('style');
  css.textContent = `
    #vera-gate { position: fixed; inset: 0; z-index: 9; display: flex;
      flex-direction: column; align-items: center; justify-content: center;
      gap: 20px; text-align: center; background: rgba(2,6,12,0.78);
      backdrop-filter: blur(5px); font-family: 'Rajdhani', sans-serif;
      transition: opacity 0.5s; }
    #vera-gate .g-title { font-size: clamp(36px, 7vw, 66px); font-weight: 600;
      letter-spacing: 0.42em; padding-left: 0.42em; color: #3fd9ff;
      text-shadow: 0 0 38px rgba(63,217,255,0.65);
      animation: g-pulse 2.6s ease-in-out infinite; }
    #vera-gate .g-sub { font-size: clamp(13px, 2.2vw, 16px); letter-spacing: 0.32em;
      padding-left: 0.32em; text-transform: uppercase; color: #9fc3d2; }
    #vera-gate .g-voice { margin-top: 14px; background: rgba(8,22,34,0.9);
      border: 1px solid rgba(63,217,255,0.75); border-radius: 6px; color: #3fd9ff;
      font-family: inherit; font-size: clamp(15px, 2.4vw, 18px); font-weight: 600;
      letter-spacing: 0.24em; text-transform: uppercase; padding: 18px 36px;
      cursor: pointer; animation: g-pulse 2.6s ease-in-out infinite;
      box-shadow: 0 0 34px rgba(63,217,255,0.25); }
    #vera-gate .g-voice:hover { background: rgba(63,217,255,0.14); }
    #vera-gate .g-hint { font-size: 12px; letter-spacing: 0.14em; line-height: 1.7;
      color: rgba(159,195,210,0.9); max-width: 460px; }
    #vera-gate .g-mute { background: none; border: 1px solid rgba(127,184,204,0.45);
      border-radius: 6px; color: #b8d3de; min-height: 44px; padding: 10px 22px;
      font-family: inherit; font-size: 13px; letter-spacing: 0.22em;
      text-transform: uppercase; cursor: pointer; margin-top: 2px; }
    #vera-gate .g-mute:hover { border-color: #3fd9ff; color: #3fd9ff; }
    #vera-gate .g-cap { font-size: 11px; letter-spacing: 0.16em; line-height: 1.8;
      text-transform: uppercase; color: rgba(159,195,210,0.78);
      max-width: 500px; margin-top: 10px; }
    @media (prefers-reduced-motion: reduce) {
      #vera-gate .g-title, #vera-gate .g-voice { animation: none; } }
    @keyframes g-pulse { 0%, 100% { filter: brightness(0.92); }
      50% { filter: brightness(1.15); } }
    @media (max-width: 640px) {
      #vera-gate { backdrop-filter: none; background: rgba(2, 6, 12, 0.95); }
      #vera-gate .g-hint { font-size: 11px; max-width: 86vw; } }`;
  document.head.appendChild(css);

  const gate = document.createElement('div');
  gate.id = 'vera-gate';
  // Honest per-device promises: iPhones and Firefox have no name-listening at
  // all (WebKit/Gecko ship no speech recognition) — never promise "say Vera".
  const hasSR = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  const how = hasSR
    ? 'Sound on, mic on — then just say “Hey Vera” out loud, any time.'
    : 'Sound on — tap the mic any time to speak with her.';
  gate.innerHTML = `
    <div class="g-title">DEMO MODE</div>
    <div class="g-sub">${intent ? 'Ready when you are' : 'She speaks — and she listens'}</div>
    <button class="g-voice" type="button">🔊 Enter with voice</button>
    <div class="g-hint">${how}<br>
      ${intent ? 'Your browser asks for the microphone once.' : 'Your browser asks for the microphone once — then a short show runs itself.'}</div>
    <button class="g-mute" type="button">⌨ Type instead</button>
    <div class="g-cap">This is the free demo, with no sign-up.<br>
      The full VERA lives on your Windows PC.</div>`;
  document.body.appendChild(gate);
  if (window.VERA_SEED) {  // returning Seed-holder: she remembers (textContent — never markup)
    // Pronoun/placeholder "names" (a mis-answered interview) read as broken —
    // greet namelessly rather than say "Welcome back, You".
    const n = String(window.VERA_SEED.name || '').trim();
    const bad = /^(you|me|user|friend|human|sir|madam|vera|anon|anonymous|nobody)$/i.test(n);
    gate.querySelector('.g-sub').textContent = bad || !n
      ? 'Welcome back'
      : 'Welcome back, ' + n;
  }

  function close(voice) {
    bless();  // the gate tap is the classic blessing site (hoisted above —
              // the gate-skip fast path needs the same rite)
    try {
      if (voice && 'speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);  // blesses browser TTS on WebKit too
      }
    } catch { /* audio stays best-effort */ }
    finish(voice, true);
    gate.style.opacity = '0';
    setTimeout(() => gate.remove(), 520);
  }
  gate.querySelector('.g-voice').onclick = () => close(true);
  gate.querySelector('.g-mute').onclick = () => close(false);
  // Keyboard: the gate is a dialog. Focus starts on the voice choice, Esc
  // means "Type instead", and a typist lands in the message box.
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-label', 'Start the VERA demo');
  gate.querySelector('.g-voice').focus({ preventScroll: true });
  const typeIn = () => {
    const box = document.getElementById('demo-input');
    if (box) box.focus({ preventScroll: true });
  };
  gate.querySelector('.g-mute').addEventListener('click', () => setTimeout(typeIn, 560));
  const onKey = (e) => {
    if (!gate.isConnected) { document.removeEventListener('keydown', onKey, true); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); setTimeout(typeIn, 560); }
    else if (e.key === 'Tab') {  // keep Tab inside the two choices
      const b = [...gate.querySelectorAll('button')];
      const i = b.indexOf(document.activeElement);
      e.preventDefault();
      b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus();
    }
  };
  document.addEventListener('keydown', onKey, true);
})();
