import { gsap } from "gsap";
import { Flip, Observer, CustomEase } from "gsap/all";

// Register GSAP plugins
const plugins = [Flip, Observer, CustomEase];
plugins.forEach(plugin => gsap.registerPlugin(plugin));

// Smooth out frame drops so tweens don't appear to stutter when the browser lags.
gsap.ticker.lagSmoothing(500, 33);

/**
 * Lightweight SplitText equivalent for Club GSAP SplitText.
 * Splits text into char/span elements wrapped in an overflow-hidden container.
 */
function splitText(element, options = {}) {
  const target = typeof element === "string" ? document.querySelector(element) : element;
  if (!target) return null;

  const chars = options.chars !== false;
  const words = options.words !== false;
  const lines = options.lines !== false;
  const isSVG = target.tagName.toLowerCase() === "svg";
  const texts = isSVG ? target.querySelectorAll("text") : [target];
  const splitObjs = [];

  texts.forEach(textEl => {
    const html = textEl.innerHTML || "";
    let result = html;
    const tokens = [];

    // Apply splits left-to-right: chars inside words inside lines
    if (chars) {
      result = result.replace(/([^ \t\n\r]+)/g, (match) => {
        const wrapped = Array.from(match).map(c => `<span class="split-char">${c}</span>`).join("");
        tokens.push({ type: "char", el: null, text: match });
        return wrapped;
      });
    }

    if (words && !chars) {
      result = result.replace(/\S+/g, (match) => `<span class="split-word">${match}</span>`);
    }

    if (lines) {
      result = result.replace(/(?:^|[\n\r])/g, "\n");
      result = result.split("\n").map((line, i) => {
        if (i > 0) tokens.push({ type: "line", el: null });
        return line.trim() !== "" ? `<span class="split-line">${line}</span>` : "";
      }).join("");
    }

    if (isSVG) {
      textEl.innerHTML = result;
    } else {
      // Wrap in mask container if not already
      let container = textEl.parentElement?.closest(".split-text-mask");
      if (!container) {
        container = document.createElement("div");
        container.className = "split-text-mask";
        container.style.overflow = "hidden";
        textEl.parentNode?.replaceChild(container, textEl);
      }
      container.innerHTML = result;
    }

    splitObjs.push({
      chars: textEl.querySelectorAll?.(".split-char") || container?.querySelectorAll(".split-char") || [],
      words: textEl.querySelectorAll?.(".split-word") || container?.querySelectorAll(".split-word") || [],
      lines: textEl.querySelectorAll?.(".split-line") || container?.querySelectorAll(".split-line") || [],
      reversion: () => {
        if (isSVG) {
          textEl.innerHTML = html;
        } else if (container) {
          container.replaceWith(textEl);
          textEl.innerHTML = html;
        }
      }
    });
  });

  return splitObjs.length === 1 ? splitObjs[0] : splitObjs;
}

/**
 * Lightweight ScrambleText equivalent for Club GSAP ScrambleText.
 * Cycles random characters before settling on the final text.
 */
function scrambleText(target, newText, duration = 1, scrambleTime = 0.05, chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()", ease = "none") {
  const el = typeof target === "string" ? document.querySelector(target) : target;
  if (!el) return null;

  const oldText = el.textContent || "";
  const maxLen = Math.max(oldText.length, newText.length);
  let frame = 0;

  const tween = gsap.to({}, {
    duration: duration,
    ease: ease,
    onUpdate: () => {
      const progress = tween.progress();
      // More scrambling early, less toward the end
      const scrambleThreshold = 1 - progress;
      let result = "";
      for (let i = 0; i < maxLen; i++) {
        if (i >= newText.length) {
          // Removing chars: reveal only if past scramble threshold
          result += scrambleThreshold > 0.5 ? chars[Math.floor(Math.random() * chars.length)] : "";
        } else if (i >= oldText.length) {
          // Adding new chars
          result += scrambleThreshold > 0.3 ? chars[Math.floor(Math.random() * chars.length)] : newText[i];
        } else if (newText[i] === oldText[i] && scrambleThreshold < 0.2) {
          // Lock settled chars
          result += oldText[i];
        } else {
          result += scrambleThreshold > 0.1 ? chars[Math.floor(Math.random() * chars.length)] : newText[i];
        }
      }
      el.textContent = result;
    },
    onComplete: () => {
      el.textContent = newText;
    }
  });

  return tween;
}

// Set default animation settings
const defaults = {
  duration: 0.6,
  ease: "power3.out"
};
gsap.defaults(defaults);

// Create matchMedia instance for responsive animations
const mm = gsap.matchMedia();

// Initialize animations
mm.add("(prefers-reduced-motion: reduce)", () => {
  // Reduce motion: skip animations or set duration to 0
  gsap.defaults({ duration: 0 });
});

mm.add("(max-width: 1000px)", () => {
  // Mobile: use simpler animations
  gsap.defaults({ duration: 0.4 });
});

/**
 * Pointer-follow glow effect on cards.
 * Tracks mouse x/y relative to card center and moves a pseudo-glow element.
 * Usage: initCardGlows(".site-card") — adds listeners per card.
 */
/**
 * Pointer-follow glow effect on cards.
 * Tracks mouse x/y relative to card center and moves a pseudo-glow element.
 * Usage: initCardGlows(".site-card") — adds listeners per card.
 * Returns context so tweens clean up on unmount.
 */
function initCardGlows(cardSelector) {
  const ctx = gsap.context(() => {
    const cards = document.querySelectorAll(cardSelector);
    if (!cards.length) return;

    // Read dimensions once (batch)
    const rects = batchReads(push => {
      cards.forEach(card => push(card.getBoundingClientRect()));
    });

    const quickToX = gsap.quickTo(".card-glow", "x", { duration: 0.4, ease: "power3" });
    const quickToY = gsap.quickTo(".card-glow", "y", { duration: 0.4, ease: "power3" });

    // Add will-change during setup, remove after first interaction
    gsap.set(".card-glow", { willChange: "transform, opacity" });

    cards.forEach((card, i) => {
      const rect = rects[i];
      let glow = card.querySelector(".card-glow");
      if (!glow) {
        glow = document.createElement("div");
        glow.className = "card-glow";
        glow.style.cssText = `position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;background:radial-gradient(circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,0.15), transparent 60%);`;
        card.style.position = "relative";
        card.appendChild(glow);
      }

      // Remove will-change after first move
      const onFirstMove = () => {
        gsap.set(glow, { willChange: "auto" });
        window.removeEventListener("mousemove", onFirstMove);
      };
      window.addEventListener("mousemove", onFirstMove);

      const onMouseMove = e => {
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        quickToX(x);
        quickToY(y);
        glow.style.setProperty("--gx", ((e.clientX - rect.left) / rect.width * 100) + "%");
        glow.style.setProperty("--gy", ((e.clientY - rect.top) / rect.height * 100) + "%");
      };

      const onMouseLeave = () => {
        quickToX(0);
        quickToY(0);
      };

      card.addEventListener("mousemove", onMouseMove);
      card.addEventListener("mouseleave", onMouseLeave);
    });
  }, document.body); // scope selectors to body

  return {
    kill: () => ctx.revert(),
    revert: () => ctx.revert()
  };
}

/**
 * Button hover/press micro-interactions.
 * Hover → scale 1.03, Press → scale 0.97.
 * Usage: initButtonInteractions(".btn-primary, .btn-warning")
 * Returns context so tweens clean up on unmount.
 */
function initButtonInteractions(buttonSelector) {
  const ctx = gsap.context(() => {
    const buttons = document.querySelectorAll(buttonSelector);
    if (!buttons.length) return;

    // Add will-change upfront for GPU-accelerated scaling
    gsap.set(buttons, { willChange: "transform" });

    const hoverScale = gsap.quickTo(buttons, "scale", { duration: 0.2, ease: "power3.out" });
    const pressScale = gsap.quickTo(buttons, "scale", { duration: 0.15, ease: "power3.inOut" });

    buttons.forEach(btn => {
      btn.addEventListener("mouseenter", () => hoverScale(1.03));
      btn.addEventListener("mouseleave", () => hoverScale(1));
      btn.addEventListener("mousedown", () => pressScale(0.97));
      btn.addEventListener("mouseup", () => hoverScale(1.03));
      btn.addEventListener("touchstart", () => pressScale(0.97), { passive: true });
      btn.addEventListener("touchend", () => hoverScale(1.03), { passive: true });
    });
  }, document.body);

  return {
    kill: () => ctx.revert(),
    revert: () => ctx.revert()
  };
}

/**
 * Forecast-strip scrub via wheel and touch-drag.
 * Uses Observer to capture scroll/touch and drive a supplied timeline.
 * @param {string|HTMLElement} stripEl - Forecast strip container or selector
 * @param {GSAPTimeline} tl - Timeline to scrub (must be seekable)
 * @param {Object} opts - { sensitivity: 0.001, direction: "horizontal" }
 */
/**
 * Forecast-strip scrub via wheel and touch-drag.
 * Uses Observer to capture scroll/touch and drive a supplied timeline.
 * @param {string|HTMLElement} stripEl - Forecast strip container or selector
 * @param {GSAPTimeline} tl - Timeline to scrub (must be seekable)
 * @param {Object} opts - { sensitivity: 0.001, direction: "horizontal" }
 * Returns context so Observer cleans up on unmount.
 */
function initForecastScrub(stripEl, tl, opts = {}) {
  const ctx = gsap.context(() => {
    const target = typeof stripEl === "string" ? document.querySelector(stripEl) : stripEl;
    if (!target || !tl) return;

    const sensitivity = opts.sensitivity ?? 0.001;
    const direction = opts.direction ?? "horizontal";
    const isVertical = direction === "vertical";

    Observer.create({
      type: "wheel,touch",
      target: target,
      onPress() {},
      onDrag: ({ event, deltaX, deltaY }) => {
        event.preventDefault();
        const delta = isVertical ? deltaY : deltaX;
        tl.seek(tl.time() + delta * sensitivity);
      },
      onWheel: ({ event, deltaX, deltaY }) => {
        event.preventDefault();
        const delta = isVertical ? deltaY : deltaX;
        tl.seek(tl.time() + delta * sensitivity);
      }
    });
  }, document.body);

  return {
    kill: () => ctx.revert(),
    revert: () => ctx.revert()
  };
}

/**
 * Batch DOM reads/writes and annotate helpers for lazy evaluation.
 * Uses an array accumulator so we read once then write once.
 */
function batchReads(fn) {
  const results = [];
  fn(results.push.bind(results));
  return results;
}

// Animation functions
function introTimeline() {
  // Batch reads: gather element references before writing
  const mapContainer = document.querySelector(".map-container");
  const kpiBar = document.querySelector(".kpi-bar");
  const siteCards = document.querySelectorAll(".site-card");
  const inspectorPanel = document.querySelector(".inspector-panel");
  const forecastBars = document.querySelectorAll(".forecast-bar");

  // Apply initial state BEFORE starting the timeline (batch writes)
  gsap.set([mapContainer, kpiBar, ...siteCards, inspectorPanel, ...forecastBars], { autoAlpha: 0 });

  // Create timeline with defaults
  const tl = gsap.timeline({
    defaults: {
      ease: "power3.out"
    }
  });

  // 1) Map fades in and scales
  tl.to(".map-container", {
    autoAlpha: 1,
    scale: 1,
    duration: 1.4
  }, "start")
  .from(".map-container", {
    scale: 1.15,
    immediateRender: false
  }, "start");

  // 2) Top KPI bar drops in
  tl.from(".kpi-bar", {
    y: -30,
    autoAlpha: 0
  }, "-=0.6");

  // 3) Ranked site cards stagger in
  tl.from(".site-card", {
    x: -40,
    stagger: {
      each: 0.08,
      from: "start"
    }
  }, "<");

  // 4) Inspector slides in
  tl.from(".inspector-panel", {
    xPercent: 30
  }, "<");

  // 5) Forecast bars grow
  tl.from(".forecast-bar", {
    scaleY: 0,
    transformOrigin: "bottom",
    stagger: {
      each: 0.04,
      from: "center"
    }
  }, "<");

  return tl;
}

/**
 * Animate KPI/risk percentage values with count-up effect.
 * Usage: animateKPI('.kpi-risk', currentValue, [previousValue])
 */
const activeKPIAnimations = new Map();

function animateKPI(selector, newValue, oldValue) {
  const el = document.querySelector(selector);
  if (!el) return null;

  // Kill existing animation for this element
  if (activeKPIAnimations.has(selector)) {
    activeKPIAnimations.get(selector).kill();
  }

  // Initialize proxy object
  const proxy = { val: oldValue !== undefined ? oldValue : 0 };
  const target = Number(newValue) || 0;
  const duration = 1.2;

  // Tween proxy to new value
  const tween = gsap.to(proxy, {
    val: target,
    duration: duration,
    ease: "power2.out",
    overwrite: "auto",
    onUpdate: () => {
      el.textContent = proxy.val.toFixed(1);
    }
  });

  activeKPIAnimations.set(selector, tween);

  // Flash color briefy on update (yoyo)
  if (oldValue !== undefined && Math.abs(target - oldValue) > 0.1) {
    const colorTween = gsap.fromTo(el,
      { textShadow: "0 0 20px currentColor" },
      {
        textShadow: "none",
        duration: 0.6,
        ease: "power2.inOut",
        yoyo: true,
        repeat: 1,
        overwrite: "auto"
      }
    );

    // Store color tween for cleanup
    setTimeout(() => colorTween.kill(), duration * 1000 + 600);
  }

  return tween;
}

/**
 * Handle site selection with Flip plugin for highlight glide
 * @param {number} index - The site index being selected
 */
function selectSite(index) {
  // Batch DOM reads before any writes
  const highlightEl = document.querySelector('.selection-highlight');
  const targetRow = document.querySelector(`.site-row-${index}`);
  const markerEl = document.querySelector(`.site-marker-${index}`);
  const markerPos = markerEl?.dataset?.pos ? JSON.parse(markerEl.dataset.pos) : { x: 0, y: 0 };

  const tl = gsap.timeline();

  // 1. Flip highlight between rows
  if (highlightEl) {
    const state = Flip.getState(highlightEl);

    if (targetRow) {
      highlightEl.style.transform = '';
    }

    Flip.from(state, {
      duration: 0.5,
      ease: "power3.inOut",
      absolute: true,
      onComplete: () => {
        highlightEl.style.transform = '';
        highlightEl.style.position = '';
        highlightEl.style.top = '';
        highlightEl.style.left = '';
      }
    });
  }

  // 2. Inspector fade in/out with slide
  tl.fromTo('.inspector-panel',
    { x: 14, autoAlpha: 0 },
    {
      x: 0,
      autoAlpha: 1,
      duration: 0.6,
      ease: "power3.inOut"
    },
    "-=0.2"
  );

  // 3. Risk meter scaleX (not width)
  tl.to('.risk-meter-fill', {
    scaleX: 1,
    duration: 0.8,
    ease: "power3.out",
    transformOrigin: "left center"
  }, "<");

  // 4. Pan map camera to site marker
  tl.to('.map-camera', {
    x: markerPos.x || 0,
    y: markerPos.y || 0,
    scale: 1.4,
    duration: 1.1,
    ease: "power3.inOut",
    onStart: () => {
      gsap.set('.map-camera', { willChange: "transform" });
    },
    onComplete: () => {
      gsap.set('.map-camera', { willChange: "auto" });
    }
  }, "<");

  return tl;
}

/**
 * Warning blast animation sequence
 * @returns {GSAPTimeline} Timeline for seeking/reversing
 */
function fireBlast() {
  const tl = gsap.timeline({
    defaults: { ease: "power2.out" }
  });

  // Pre-set will-change on elements that will animate heavily
  gsap.set(['.trigger-button', '.blast-ring', '.map-container', '.warning-toast', '.pulse-ring'], {
    willChange: "transform, autoAlpha"
  });

  tl.call(() => {
    // Remove will-change after blast completes
    gsap.set(['.trigger-button', '.blast-ring', '.map-container', '.warning-toast', '.pulse-ring'], {
      willChange: "auto"
    });
  }, [], null, 4.5); // execute at time ~4.5s

  // Label definitions
  tl.addLabel("start", 0)
    .addLabel("ring-expand", 0.1)
    .addLabel("shakedown", 0.1)
    .addLabel("toast-in", 0.3)
    .addLabel("hold", 3.3)
    .addLabel("toast-out", 3.5)
    .addLabel("end", 4.2);

  // 1. Button press effect
  tl.to(".trigger-button", {
    scale: 0.95,
    duration: 0.1
  }, "start")
  .to(".trigger-button", {
    scale: 1,
    duration: 0.15
  }, "+=0.05");

  // 2. Expanding ring from map center
  tl.fromTo(".blast-ring",
    { scale: 1, autoAlpha: 1 },
    {
      scale: 120,
      autoAlpha: 0,
      duration: 1.6,
      ease: "power2.out"
    },
    "ring-expand"
  );

  // 3. Map shake
  tl.to(".map-container", {
    x: "+=4",
    duration: 0.05,
    repeat: 6,
    yoyo: true,
    ease: "none",
    onComplete: () => {
      gsap.set(".map-container", { x: 0 });
    }
  }, "shakedown");

  // 4. Toast notification
  tl.fromTo(".warning-toast",
    { y: -30, autoAlpha: 0 },
    {
      y: 0,
      autoAlpha: 1,
      duration: 0.3,
      ease: "back.out(1.2)"
    },
    "toast-in"
  );

  // Hold for 3s then exit
  tl.to(".warning-toast", {
    y: -20,
    autoAlpha: 0,
    duration: 0.7,
    ease: "power2.in"
  }, "toast-out");

  // 5. Pulse on all marker rings in sync
  tl.to(".pulse-ring", {
    scale: 1.5,
    autoAlpha: 0.8,
    duration: 0.3,
    stagger: { each: 0.05, from: "center" },
    ease: "power2.out"
  }, "<");

  tl.to(".pulse-ring", {
    scale: 1,
    autoAlpha: 1,
    duration: 0.5,
    stagger: { each: 0.1, from: "center" }
  }, "+=0.3");

  return tl;
}

/**
 * Create looping pulse animations for risk markers
 * Speed and color scale with risk level (0-100)
 * Wrapped in context so infinite loops can be killed on unmount.
 */
function initMarkerPulses(riskLevel) {
  const ctx = gsap.context(() => {
    const speed = Math.max(0.8, 2.6 - (riskLevel / 100)); // Faster for higher risk
    const baseColor = riskLevel > 75 ? '#ef4444' : riskLevel > 50 ? '#f97316' : '#eab308'; // red/orange/yellow

    // Add will-change only while pulses are active
    gsap.set('.pulse-ring-1, .pulse-ring-2', { willChange: "transform, autoAlpha" });

    // Pulse ring 1
    gsap.to('.pulse-ring-1', {
      scale: 3,
      autoAlpha: 0,
      duration: speed,
      repeat: -1,
      ease: "power1.inOut",
      onComplete: () => gsap.set('.pulse-ring-1', { willChange: "auto" })
    });

    // Pulse ring 2 (staggered)
    gsap.to('.pulse-ring-2', {
      scale: 3,
      autoAlpha: 0,
      duration: speed,
      delay: 0.65, // ~half of 1.3s stagger
      repeat: -1,
      ease: "power1.inOut",
      onComplete: () => gsap.set('.pulse-ring-2', { willChange: "auto" })
    });

    // Set marker color based on risk
    gsap.set('.risk-marker', {
      fill: baseColor,
      stroke: baseColor,
      strokeWidth: 2
    });
  }, document.body);

  return {
    kill: () => ctx.revert(),
    revert: () => ctx.revert()
  };
}

/**
 * Infinite subtle drift on terrain contour layer
 * Wrapped in context so infinite loops clean up on unmount.
 */
function initTerrainDrift() {
  const ctx = gsap.context(() => {
    const contourLayers = document.querySelectorAll('.terrain-contour');

    // Add will-change once for all layers
    gsap.set(contourLayers, { willChange: "transform" });

    contourLayers.forEach((layer, i) => {
      const driftDistance = 10 + (i * 5); // Different distance per layer
      const duration = 8 + (i * 2); // Slower for deeper layers

      gsap.to(layer, {
        x: "+=" + driftDistance,
        duration: duration,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        smoothChildTiming: true,
        onComplete: () => gsap.set(layer, { willChange: "auto" })
      });
    });
  }, document.body);

  return {
    kill: () => ctx.revert(),
    revert: () => ctx.revert()
  };
}

/**
 * Toggle visibility of map layers (Rainfall, Soil nodes, Displacement)
 */
function toggleLayer(layerName, show) {
  const selectorMap = {
    'rainfall': '.layer-rainfall',
    'soil': '.layer-soil-nodes',
    'displacement': '.layer-displacement'
  };

  const el = document.querySelector(selectorMap[layerName]);
  if (!el) return;

  gsap.to(el, {
    autoAlpha: show ? 1 : 0,
    duration: 0.4,
    ease: "power2.inOut",
    overwrite: "auto"
  });
}

/**
 * Animate road lines drawing with stroke-dashoffset
 */
function drawRoadLine(lineElement) {
  const length = lineElement.getTotalLength();

  gsap.set(lineElement, {
    strokeDasharray: length,
    strokeDashoffset: length
  });

  gsap.to(lineElement, {
    strokeDashoffset: 0,
    duration: 1.5,
    ease: "power2.inOut",
    overwrite: "auto"
  });
}

/**
 * Draw all road lines with stagger
 */
function drawAllRoadLines(selector = '.road-line') {
  const lines = document.querySelectorAll(selector);

  if (lines.length === 0) return;

  lines.forEach((line, index) => {
    setTimeout(() => drawRoadLine(line), index * 200);
  });
}

/**
 * Global cleanup — kills matchMedia rules and all tracked KPI tweens.
 * Call this on React umount or page navigation to prevent memory leaks.
 */
function cleanup() {
  mm.revert();
  activeKPIAnimations.forEach(tween => tween.kill());
  activeKPIAnimations.clear();
}

/**
 * Hook wrapper for React useGSAP compatibility.
 * Call this inside a useGSAP or useEffect to manage a context automatically.
 * @param {Function} fn - Animation setup function to run inside context
 * @returns {Function} revert callback
 */
function useMotionContext(fn) {
  const ctx = gsap.context(fn);
  return () => ctx.revert();
}

/**
 * Reveal selected-site title character-by-character inside an overflow-hidden mask.
 * Usage: animateTitleTitle('#site-title', 'Meghalaya Corridor')
 */
function animateTitle(selector, text) {
  const el = typeof selector === "string" ? document.querySelector(selector) : selector;
  if (!el) return null;

  // Set text and wrap with splitText
  el.textContent = text;
  const split = splitText(el, { chars: true, words: false, lines: false });
  if (!split?.chars?.length) return null;

  // Hide all chars initially via yPercent: 100 (above mask)
  gsap.set(split.chars, { yPercent: 100, autoAlpha: 1 });

  // Reveal staggered
  const tl = gsap.timeline({
    defaults: { ease: "power3.out", duration: 0.5 }
  });
  tl.to(split.chars, {
    yPercent: 0,
    stagger: { each: 0.04, from: "start" },
    overwrite: "auto"
  });

  return tl;
}

/**
 * Scramble + settle a label when data updates.
 * Usage: animateScramble('.road-status-label', 'CLEAR' , 0.8)
 *        animateScramble('.live-badge',     'LIVE'  , 0.6)
 */
function animateScramble(selector, newText, duration = 1, opts = {}) {
  const el = typeof selector === "string" ? document.querySelector(selector) : selector;
  if (!el) return null;

  const current = el.textContent || "";
  if (current === newText) return null;

  return scrambleText(el, newText, duration, opts.scrambleTime, opts.chars, opts.ease);
}

export {
  introTimeline,
  animateKPI,
  selectSite,
  initMarkerPulses,
  initTerrainDrift,
  toggleLayer,
  drawRoadLine,
  drawAllRoadLines,
  fireBlast,
  animateTitle,
  animateScramble,
  initCardGlows,
  initButtonInteractions,
  initForecastScrub,
  cleanup,
  useMotionContext
};