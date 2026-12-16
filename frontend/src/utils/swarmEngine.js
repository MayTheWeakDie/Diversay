import gsap from 'gsap';

export const SWARM_CURSOR_PALETTE = [
  { fill: '#3B82F6', stroke: '#FFFFFF' }, // Sky Blue
  { fill: '#F97316', stroke: '#FFFFFF' }, // Coral Orange
  { fill: '#8B5CF6', stroke: '#FFFFFF' }, // Violet
  { fill: '#10B981', stroke: '#FFFFFF' }, // Emerald
  { fill: '#EC4899', stroke: '#FFFFFF' }, // Rose Pink
  { fill: '#0EA5E9', stroke: '#FFFFFF' }, // Cyan
  { fill: '#F59E0B', stroke: '#FFFFFF' }, // Amber Gold
  { fill: '#6366F1', stroke: '#FFFFFF' }, // Indigo
];

const MARQUEE_TONES = {
  blue: {
    border: 'rgba(59, 130, 246, 0.72)',
    bg: 'rgba(59, 130, 246, 0.10)',
    glow: '0 0 0 1px rgba(59, 130, 246, 0.14)',
  },
  orange: {
    border: 'rgba(249, 115, 22, 0.72)',
    bg: 'rgba(249, 115, 22, 0.10)',
    glow: '0 0 0 1px rgba(249, 115, 22, 0.14)',
  },
  emerald: {
    border: 'rgba(16, 185, 129, 0.72)',
    bg: 'rgba(16, 185, 129, 0.10)',
    glow: '0 0 0 1px rgba(16, 185, 129, 0.14)',
  },
  purple: {
    border: 'rgba(139, 92, 246, 0.72)',
    bg: 'rgba(139, 92, 246, 0.10)',
    glow: '0 0 0 1px rgba(139, 92, 246, 0.14)',
  },
  pink: {
    border: 'rgba(236, 72, 153, 0.72)',
    bg: 'rgba(236, 72, 153, 0.10)',
    glow: '0 0 0 1px rgba(236, 72, 153, 0.14)',
  },
  cyan: {
    border: 'rgba(14, 165, 233, 0.72)',
    bg: 'rgba(14, 165, 233, 0.10)',
    glow: '0 0 0 1px rgba(14, 165, 233, 0.14)',
  },
};

const TONE_LIST = ['blue', 'emerald', 'purple', 'orange', 'pink', 'cyan'];

function isDarkCssColor(cssBg) {
  const m = cssBg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!m) return false;
  const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;
  if (alpha < 0.05) return false;
  const lum = 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]);
  return lum < 205;
}

function deterministicHash(str, fallbackIdx) {
  let h = fallbackIdx * 31 + 17;
  for (let i = 0; i < str.length; i++) {
    h = (h * 33 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function getLiveBox(el, overlayEl) {
  const oRect = overlayEl.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  return {
    oRect,
    rect,
    x: rect.left - oRect.left,
    y: rect.top - oRect.top,
    w: rect.width,
    h: rect.height,
  };
}

function isTaskInViewport(task) {
  const r = task.el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;

  const vh = window.innerHeight || 800;
  const vw = window.innerWidth || 1200;

  if (r.right <= 4 || r.left >= vw - 4) return false;

  const bottomMargin =
    task.kind === 'box' && (task.boxStyle === 'card' || task.boxStyle === 'frame')
      ? 36
      : task.kind === 'media'
        ? 20
        : 10;
  const visibleTop = Math.max(r.top, 0);
  const visibleBottom = Math.min(r.bottom, vh - bottomMargin);
  const visibleH = visibleBottom - visibleTop;

  if (visibleH <= 0) return false;

  if (task.kind === 'box' && (task.boxStyle === 'card' || task.boxStyle === 'frame')) {
    return visibleH >= Math.min(r.height * 0.28, 90);
  }
  if (task.kind === 'media') {
    return visibleH >= Math.min(r.height * 0.42, 48);
  }
  if (task.kind === 'box' && task.boxStyle === 'btn') {
    return visibleH >= Math.min(r.height * 0.65, 22);
  }
  return visibleH >= Math.min(r.height * 0.65, 16);
}

function isCursorShown(c) {
  return Number(gsap.getProperty(c.el, 'opacity')) > 0.2;
}

const clipAncestorCache = new WeakMap();

function isClippingOverflow(value) {
  return value === 'hidden' || value === 'auto' || value === 'scroll' || value === 'clip';
}

function getClipAncestors(el) {
  const cached = clipAncestorCache.get(el);
  if (cached) return cached;
  const out = [];
  let p = el.parentElement;
  while (p && p !== document.body && p !== document.documentElement) {
    const cs = window.getComputedStyle(p);
    if (cs.display !== 'contents') {
      const clipX = isClippingOverflow(cs.overflowX);
      const clipY = isClippingOverflow(cs.overflowY);
      if (clipX || clipY) out.push({ el: p, clipX, clipY });
    }
    p = p.parentElement;
  }
  clipAncestorCache.set(el, out);
  return out;
}

function classifyOffscreen(el, rectCache) {
  const r = el.getBoundingClientRect();
  if (r.width < 1 && r.height < 1) return null;

  const vh = window.innerHeight || 800;
  const vw = window.innerWidth || 1200;
  if (r.bottom <= 0) return 'above';
  if (r.top >= vh) return 'below';
  if (r.right <= 0 || r.left >= vw) return 'side';

  for (const a of getClipAncestors(el)) {
    let ar = rectCache.get(a.el);
    if (!ar) {
      ar = a.el.getBoundingClientRect();
      rectCache.set(a.el, ar);
    }
    if (ar.width < 1 && ar.height < 1) continue;
    if (a.clipY) {
      if (r.bottom <= ar.top + 0.5) return 'above';
      if (r.top >= ar.bottom - 0.5) return 'below';
    }
    if (a.clipX && (r.right <= ar.left + 0.5 || r.left >= ar.right - 0.5)) return 'side';
  }
  return null;
}

function addCurvedGlide(
  tl,
  cursor,
  toX,
  toY,
  startT,
  dur,
  bulgeSign,
  isRelativeDrift = false,
  getLiveTarget,
  isSkipped,
  heal
) {
  let fromX = cursor.x;
  let fromY = cursor.y;
  let endX = toX;
  let endY = toY;
  let cx = fromX;
  let cy = fromY;

  if (!isRelativeDrift && !getLiveTarget) {
    const dist = Math.hypot(toX - fromX, toY - fromY);
    if (dist < 4 || dur <= 0.04) {
      tl.set(cursor.el, { x: toX, y: toY }, startT);
      cursor.x = toX;
      cursor.y = toY;
      return;
    }
  }

  const proxy = { u: 0 };
  let tiltPeak = 0;
  let inert = false;
  tl.to(
    proxy,
    {
      u: 1,
      duration: Math.max(0.14, dur),
      ease: 'power3.inOut',
      onStart: () => {
        inert = Boolean(isSkipped?.());
        if (inert) return;
        const liveX = Number(gsap.getProperty(cursor.el, 'x'));
        const liveY = Number(gsap.getProperty(cursor.el, 'y'));
        fromX = Number.isFinite(liveX) ? liveX : cursor.x;
        fromY = Number.isFinite(liveY) ? liveY : cursor.y;
        if (getLiveTarget) {
          const t = getLiveTarget();
          endX = t.x;
          endY = t.y;
        } else if (isRelativeDrift) {
          endX = fromX + toX;
          endY = fromY + toY;
        }
        if (heal) {
          const shownOpacity = Number(gsap.getProperty(cursor.el, 'opacity'));
          if (!(shownOpacity > 0.3)) {
            fromX = endX + heal.offX;
            fromY = endY + heal.offY;
            gsap.set(cursor.el, { x: fromX, y: fromY, opacity: 0, scale: 0.86, rotation: 0 });
            gsap.to(cursor.el, { opacity: 1, scale: 1, duration: 0.14, ease: 'sine.out' });
          }
        }
        const dx = endX - fromX;
        const dy = endY - fromY;
        const dist = Math.hypot(dx, dy);
        tiltPeak = clamp(dx / 45, -6.5, 6.5);
        if (dist < 4) {
          cx = (fromX + endX) * 0.5;
          cy = (fromY + endY) * 0.5;
        } else {
          const nx = -dy / dist;
          const ny = dx / dist;
          const bulge = clamp(dist * 0.23, 12, 62) * bulgeSign;
          cx = (fromX + endX) * 0.5 + nx * bulge;
          cy = (fromY + endY) * 0.5 + ny * bulge;
        }
      },
      onUpdate: () => {
        if (inert) return;
        if (isSkipped?.()) {
          inert = true;
          return;
        }
        if (getLiveTarget) {
          const t = getLiveTarget();
          endX = t.x;
          endY = t.y;
        }
        const u = proxy.u;
        const inv = 1 - u;
        const px = inv * inv * fromX + 2 * inv * u * cx + u * u * endX;
        const py = inv * inv * fromY + 2 * inv * u * cy + u * u * endY;
        const tilt = Math.sin(u * Math.PI) * tiltPeak;
        gsap.set(cursor.el, { x: px, y: py, rotation: tilt });
      },
      onComplete: () => {
        if (inert) return;
        gsap.set(cursor.el, { x: endX, y: endY, rotation: 0 });
        cursor.x = endX;
        cursor.y = endY;
      },
    },
    startT
  );

  if (!isRelativeDrift) {
    cursor.x = toX;
    cursor.y = toY;
  }
}

function moveCursorTo(
  tl,
  cursor,
  targetX,
  targetY,
  arriveAt,
  seed,
  getLiveTarget,
  isSkipped,
  speedScale = 1
) {
  const bulgeSign = seed % 2 === 0 ? 1 : -1;
  const heal = {
    offX: ((seed % 5) - 2) * 14 - 24,
    offY: ((seed % 3) - 1) * 14 - 20,
  };
  if (!cursor.hasEntered) {
    const enterDur = 0.34 * speedScale;
    const enterT = Math.max(0, arriveAt - enterDur);
    addCurvedGlide(
      tl,
      cursor,
      targetX,
      targetY,
      enterT,
      Math.max(0.28, arriveAt - enterT),
      bulgeSign,
      false,
      getLiveTarget,
      isSkipped,
      heal
    );
    cursor.hasEntered = true;
    return;
  }

  const availGap = Math.max(0.28, arriveAt - cursor.freeAt);
  const dist = Math.hypot(targetX - cursor.x, targetY - cursor.y);
  const preferredDur = clamp((0.32 + dist / 1200) * speedScale, 0.32, 0.88);
  const glideDur = Math.min(preferredDur, availGap);
  const glideStart = Math.max(cursor.freeAt, arriveAt - glideDur);
  addCurvedGlide(
    tl,
    cursor,
    targetX,
    targetY,
    glideStart,
    glideDur,
    bulgeSign,
    false,
    getLiveTarget,
    isSkipped,
    heal
  );
}

function copyMirrorTypography(src, mirror, width, height) {
  const cs = window.getComputedStyle(src);
  const parsedLineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.35 || 18;
  const isSingleLine = height <= parsedLineHeight * 1.45;

  mirror.style.position = 'absolute';
  mirror.style.pointerEvents = 'none';
  mirror.style.boxSizing = 'border-box';
  mirror.style.margin = '0';
  mirror.style.padding = '0';
  mirror.style.width = `${isSingleLine ? width + 2 : cs.textAlign === 'center' ? width : width + 0.5}px`;
  mirror.style.height = `${height}px`;
  mirror.style.overflow = 'hidden';
  mirror.style.fontFamily = cs.fontFamily;
  mirror.style.fontSize = cs.fontSize;
  mirror.style.fontWeight = cs.fontWeight;
  mirror.style.fontStyle = cs.fontStyle;
  mirror.style.fontVariantNumeric = cs.fontVariantNumeric;
  mirror.style.fontKerning = cs.fontKerning;
  mirror.style.fontFeatureSettings = cs.fontFeatureSettings;
  mirror.style.lineHeight = cs.lineHeight;
  mirror.style.letterSpacing = cs.letterSpacing;
  mirror.style.wordSpacing = cs.wordSpacing;
  mirror.style.color = cs.color;
  mirror.style.textTransform = cs.textTransform;
  mirror.style.textAlign = isSingleLine ? 'left' : cs.textAlign;
  mirror.style.whiteSpace = isSingleLine && cs.whiteSpace === 'normal' ? 'nowrap' : cs.whiteSpace;
  mirror.style.wordBreak = cs.wordBreak;
  mirror.style.overflowWrap = cs.overflowWrap;
  mirror.style.textOverflow = cs.textOverflow;
  mirror.style.textWrap = cs.textWrap ?? '';

  if (!isSingleLine && cs.display === '-webkit-box') {
    mirror.style.display = '-webkit-box';
    mirror.style.webkitBoxOrient = cs.webkitBoxOrient;
    mirror.style.webkitLineClamp = cs.webkitLineClamp;
  } else {
    mirror.style.display = 'block';
    mirror.style.webkitBoxOrient = '';
    mirror.style.webkitLineClamp = '';
  }
}

function measureVisibleCharLimit(
  visibleSpan,
  restSpan,
  rawFull,
  maxBottomY,
  maxRightX,
  range
) {
  const len = rawFull.length;
  if (len <= 1) return len;

  visibleSpan.textContent = rawFull;
  restSpan.textContent = '';
  const textNode = visibleSpan.firstChild;
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) {
    visibleSpan.textContent = '';
    restSpan.textContent = rawFull;
    return len;
  }

  const fits = (r) =>
    r.top < maxBottomY && (maxRightX === null || r.left < maxRightX - 2);

  try {
    range.setStart(textNode, len - 1);
    range.setEnd(textNode, len);
    const lastRect = range.getBoundingClientRect();
    if (fits(lastRect)) {
      visibleSpan.textContent = '';
      restSpan.textContent = rawFull;
      return len;
    }

    let lo = 1;
    let hi = len;
    let best = 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      range.setStart(textNode, mid - 1);
      range.setEnd(textNode, mid);
      const r = range.getBoundingClientRect();
      if (fits(r)) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    visibleSpan.textContent = '';
    restSpan.textContent = rawFull;
    return best;
  } catch {
    visibleSpan.textContent = '';
    restSpan.textContent = rawFull;
    return len;
  }
}

function getOffViewportStagingPoint(el, overlayEl) {
  const b = getLiveBox(el, overlayEl);
  const oW = b.oRect.width || window.innerWidth || 1200;
  const oH = b.oRect.height || window.innerHeight || 800;
  const vH = Math.min(oH, window.innerHeight || oH);
  const vW = Math.min(oW, window.innerWidth || oW);
  const tx = b.x + Math.min(28, b.w * 0.2);
  const ty = b.y + Math.min(18, b.h * 0.3);

  if (b.rect.bottom >= vH - 38 || b.y >= vH - 52) {
    return { x: clamp(tx, 24, Math.max(28, vW - 28)), y: vH + 34 };
  }
  if (b.rect.top <= 16) {
    return { x: clamp(tx, 24, Math.max(28, vW - 28)), y: -34 };
  }
  if (b.rect.right >= vW - 12 || b.x >= vW - 28) {
    return { x: vW + 34, y: clamp(ty, 24, Math.max(28, vH - 24)) };
  }
  if (b.rect.left <= 12) {
    return { x: -34, y: clamp(ty, 24, Math.max(28, vH - 24)) };
  }
  return { x: clamp(tx, 24, Math.max(28, vW - 28)), y: vH + 34 };
}

export function runSwarmChoreography(options) {
  const {
    rootEl,
    overlayEl,
    cursorEls,
    scopeRoots,
    beatStep = 0.34,
    startDelay = 0.14,
    maxCursors = 8,
    speedScale = 1,
    onComplete,
  } = options;

  const containers = scopeRoots && scopeRoots.length > 0 ? scopeRoots : [rootEl];
  const initialOverlayRect = overlayEl.getBoundingClientRect();

  const seen = new Set();
  const rawTargets = [];

  const kindMap = [
    ['[data-swarm-box]', 'box'],
    ['[data-swarm-media]', 'media'],
    ['[data-swarm-line]', 'line'],
    ['[data-swarm-pop]', 'pop'],
    ['[data-swarm-text]', 'text'],
    ['[data-swarm-quiet]', 'quiet'],
  ];

  containers.forEach((container) => {
    kindMap.forEach(([selector, kind]) => {
      container.querySelectorAll(selector).forEach((el) => {
        if (seen.has(el)) return;
        const ownerSection = el.closest('[data-swarm-phase]');
        if (ownerSection && ownerSection !== rootEl && !containers.includes(ownerSection)) {
          return;
        }
        seen.add(el);
        rawTargets.push({ el, kind });
      });
    });
  });

  const validTargets = [];
  const rowIconEls = [];

  rawTargets.forEach(({ el, kind }, idx) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) {
      el.style.opacity = '1';
      return;
    }

    const x = r.left - initialOverlayRect.left;
    const y = r.top - initialOverlayRect.top;
    const textSample = (el.textContent ?? '').slice(0, 18);
    const seed = deterministicHash(`${kind}:${textSample}:${Math.round(x)}:${Math.round(y)}`, idx);

    const beatAttr =
      el.getAttribute('data-swarm-beat') ??
      el.closest('[data-swarm-beat]')?.getAttribute('data-swarm-beat') ??
      null;
    const customBeat = beatAttr !== null ? parseFloat(beatAttr) : NaN;
    const roleBias =
      kind === 'box'
        ? -0.22
        : kind === 'media'
          ? -0.04
          : kind === 'pop'
            ? 0.04
            : kind === 'quiet'
              ? 0.28
              : 0.12;

    const spatialBeat = (y / 210) * 1.1 + (x / 720) * 0.4 + roleBias;
    const beat = Number.isFinite(customBeat)
      ? customBeat + (x / 2000) * 0.2 + roleBias
      : spatialBeat;

    const boxModeAttr = el.getAttribute('data-swarm-box');
    const boxStyle =
      boxModeAttr === 'frame'
        ? 'frame'
        : boxModeAttr === 'card' || el.hasAttribute('data-cursor-card')
          ? 'card'
          : boxModeAttr === 'btn'
            ? 'btn'
            : boxModeAttr === 'chip'
              ? 'chip'
              : 'tray';

    const initialInlineBg = el.style.backgroundColor || '';
    const finalBg = kind === 'box' && boxStyle !== 'frame' ? window.getComputedStyle(el).backgroundColor : '';
    const shadeBg = el.getAttribute('data-swarm-shade') || '#E6E7EC';
    const holdAttr = el.getAttribute('data-swarm-hold');
    const parsedHold = holdAttr !== null ? parseFloat(holdAttr) : NaN;
    const shadeHold = Number.isFinite(parsedHold) ? parsedHold : 0.38;

    let dur = 0.42;
    if (kind === 'box') {
      if (boxStyle === 'frame') {
        dur = clamp(0.82 + (r.width + r.height) / 1400, 0.85, 1.25) * speedScale;
      } else {
        dur =
          (boxStyle === 'btn' || boxStyle === 'chip'
            ? clamp(0.28 + r.width / 750, 0.28, 0.44)
            : clamp(0.5 + (r.width + r.height) / 1100, 0.5, 0.72)) * speedScale;
      }
    } else if (kind === 'media') {
      dur = 0.74 * speedScale;
    } else if (kind === 'text') {
      const charCount = (el.textContent ?? '').replace(/\s+/g, ' ').trim().length;
      dur = clamp(0.42 + charCount * 0.036, 0.44, 4.8);
    } else if (kind === 'line') {
      dur = 0.42 * speedScale;
    } else if (kind === 'pop') {
      dur = 0.24 * speedScale;
    } else if (kind === 'quiet') {
      dur = 0.32 * speedScale;
    }

    const hintAttr = el.getAttribute('data-swarm-cursor');
    const preferredCursor = hintAttr !== null ? parseInt(hintAttr, 10) : undefined;
    const lockCursor = el.hasAttribute('data-swarm-lock-cursor');
    const swarmGroup =
      el.getAttribute('data-swarm-group') ??
      el.closest('[data-swarm-group]')?.getAttribute('data-swarm-group') ??
      null;
    const waitGroup =
      el.getAttribute('data-swarm-wait-group') ??
      el.closest('[data-swarm-wait-group]')?.getAttribute('data-swarm-wait-group') ??
      null;
    const toneAttr = el.getAttribute('data-swarm-tone');
    const tone = toneAttr && MARQUEE_TONES[toneAttr] ? toneAttr : TONE_LIST[seed % TONE_LIST.length];

    let parentGateEl = null;
    const parentBox = el.parentElement?.closest('[data-swarm-box]');
    if (parentBox && seen.has(parentBox)) {
      parentGateEl = parentBox;
    }

    let rowIconEl = null;
    if (kind === 'text') {
      const rowGroup = el.closest('[data-swarm-row]') ?? el.parentElement;
      const foundIcon = rowGroup?.querySelector('[data-swarm-row-icon]') ?? null;
      if (foundIcon && !rowIconEls.includes(foundIcon)) {
        rowIconEl = foundIcon;
        rowIconEls.push(foundIcon);
      }
    }

    validTargets.push({
      el,
      kind,
      boxStyle,
      finalBg,
      shadeBg,
      shadeHold,
      initialInlineBg,
      beat,
      seed,
      rect: r,
      x,
      y,
      w: r.width,
      h: r.height,
      startT: 0,
      dur,
      tone,
      preferredCursor: Number.isFinite(preferredCursor) ? preferredCursor : undefined,
      lockCursor,
      swarmGroup,
      waitGroup,
      parentGateEl,
      rowIconEl,
    });
  });

  if (validTargets.length === 0) {
    onComplete?.();
    return () => {};
  }

  validTargets.sort((a, b) => a.beat - b.beat);

  validTargets.forEach((t) => {
    if (t.kind === 'line') {
      gsap.set(t.el, { opacity: 1, scaleX: 0, transformOrigin: 'left center' });
    } else if (t.kind === 'media') {
      gsap.set(t.el, { opacity: 0, scale: 1.025, filter: 'blur(7px)' });
    } else if (t.kind === 'pop') {
      gsap.set(t.el, { opacity: 0, scale: 0.88 });
    } else if (t.kind === 'quiet') {
      gsap.set(t.el, { opacity: 0, y: 4 });
    } else if (t.kind === 'box') {
      if (t.boxStyle === 'frame') {
        gsap.set(t.el, { opacity: 1 });
      } else {
        gsap.set(t.el, { opacity: 0, backgroundColor: t.shadeBg });
      }
    } else {
      gsap.set(t.el, { opacity: 0 });
    }
  });
  rowIconEls.forEach((iconEl) => {
    gsap.set(iconEl, { opacity: 0, scale: 0.82 });
  });

  const startedTargets = new Set();
  const readyGateEls = new Set();
  const resolvedCardEls = new Set();
  const activeTimelines = [];
  const createdNodes = [];
  const typingRange = document.createRange();

  let cancelled = false;
  let isActionBusy = false;
  let activeExitTl = null;
  let waveCount = 0;
  let settleTimer = null;
  let observer = null;
  let domObserver = null;
  let allDoneFired = false;
  let activeGuardFn = null;

  const restoreElementProps = (t) => {
    gsap.set(t.el, { clearProps: 'opacity,filter,transform,backgroundColor' });
    if (t.initialInlineBg) {
      t.el.style.backgroundColor = t.initialInlineBg;
    }
  };

  const pruneDisconnectedTargets = () => {
    for (const t of validTargets) {
      if (!startedTargets.has(t) && !t.el.isConnected) {
        startedTargets.add(t);
        observer?.unobserve(t.el);
      }
    }
  };

  const finishIfAllDone = () => {
    if (cancelled || isActionBusy || activeExitTl?.isActive()) return;
    pruneDisconnectedTargets();
    if (startedTargets.size >= validTargets.length) {
      if (allDoneFired) return;
      allDoneFired = true;
      cleanupListeners();
      validTargets.forEach((t) => {
        if (t.el.isConnected) restoreElementProps(t);
      });
      rowIconEls.forEach((iconEl) => {
        if (iconEl.isConnected) gsap.set(iconEl, { clearProps: 'opacity,transform' });
      });
      createdNodes.forEach((n) => n.remove());
      onComplete?.();
    }
  };

  const settlePassedTargets = (skipFinishCheck = false) => {
    if (cancelled) return;
    const cache = new Map();
    let changed = false;
    for (const t of validTargets) {
      if (startedTargets.has(t) || !t.el.isConnected) continue;
      if (classifyOffscreen(t.el, cache) !== 'above') continue;
      startedTargets.add(t);
      observer?.unobserve(t.el);
      restoreElementProps(t);
      if (t.rowIconEl) gsap.set(t.rowIconEl, { clearProps: 'opacity,transform' });
      if (t.kind === 'box') {
        readyGateEls.add(t.el);
        if (t.boxStyle === 'card') resolvedCardEls.add(t.el);
      }
      changed = true;
    }
    if (changed && !skipFinishCheck) finishIfAllDone();
  };

  const runVisibleWave = () => {
    if (cancelled || isActionBusy) return;
    pruneDisconnectedTargets();
    settlePassedTargets(true);

    const waveTargets = validTargets.filter((t) => {
      if (startedTargets.has(t)) return false;
      if (!isTaskInViewport(t)) return false;
      if (t.parentGateEl && !readyGateEls.has(t.parentGateEl)) {
        const parentTask = validTargets.find((p) => p.el === t.parentGateEl);
        if (parentTask && !isTaskInViewport(parentTask)) return false;
      }
      return true;
    });

    if (waveTargets.length === 0) {
      finishIfAllDone();
      return;
    }

    if (activeExitTl) {
      activeExitTl.kill();
      activeExitTl = null;
    }

    isActionBusy = true;
    const isFirstWave = waveCount === 0;
    waveCount += 1;

    waveTargets.forEach((t) => startedTargets.add(t));
    waveTargets.sort((a, b) => a.beat - b.beat);

    const minBeat = waveTargets[0].beat;
    const waveDelay = isFirstWave ? startDelay : 0.08;

    waveTargets.forEach((task) => {
      const b = getLiveBox(task.el, overlayEl);
      task.rect = b.rect;
      task.x = b.x;
      task.y = b.y;
      task.w = b.w;
      task.h = b.h;
      const jitter = ((task.seed % 9) - 4) * 0.015;
      task.startT = Math.max(waveDelay, waveDelay + (task.beat - minBeat) * beatStep + jitter);
    });

    const activeTasks = waveTargets.filter((t) => t.kind !== 'quiet');
    const quietTasks = waveTargets.filter((t) => t.kind === 'quiet');

    const availableCursors = cursorEls.filter(Boolean).length;
    const poolSize = clamp(
      Math.min(maxCursors, availableCursors, Math.max(4, Math.ceil(activeTasks.length / 1.5))),
      1,
      Math.min(8, availableCursors)
    );

    const cursors = [];
    const activeCursorSet = new Set();
    for (let i = 0; i < poolSize; i++) {
      const el = cursorEls[i];
      if (el) {
        activeCursorSet.add(el);
        const curOpacity = Number(gsap.getProperty(el, 'opacity'));
        const stillVisible = Number.isFinite(curOpacity) && curOpacity > 0.35;
        const curX = Number(gsap.getProperty(el, 'x'));
        const curY = Number(gsap.getProperty(el, 'y'));
        if (stillVisible) {
          gsap.set(el, { opacity: 1, scale: 1 });
        } else {
          gsap.set(el, { opacity: 0, scale: 0.78 });
        }
        cursors.push({
          index: i,
          el,
          x: stillVisible && Number.isFinite(curX) ? curX : 0,
          y: stillVisible && Number.isFinite(curY) ? curY : 0,
          freeAt: 0,
          hasEntered: stillVisible,
          lastUseEnd: 0,
        });
      }
    }

    cursorEls.forEach((el, idx) => {
      if (!el || activeCursorSet.has(el)) return;
      const curOpacity = Number(gsap.getProperty(el, 'opacity'));
      if (Number.isFinite(curOpacity) && curOpacity > 0.01) {
        const curX = Number(gsap.getProperty(el, 'x')) || 0;
        const curY = Number(gsap.getProperty(el, 'y')) || 0;
        const oRect = overlayEl.getBoundingClientRect();
        const edgeX = curX < oRect.width * 0.5 ? -36 : oRect.width + 36;
        const surplusCursor = {
          index: idx,
          el,
          x: curX,
          y: curY,
          freeAt: 0,
          hasEntered: true,
          lastUseEnd: 0,
        };
        const outTl = gsap.timeline();
        addCurvedGlide(outTl, surplusCursor, edgeX, curY, 0, 0.28, idx % 2 === 0 ? 1 : -1);
        outTl.set(el, { opacity: 0 }, 0.28);
        activeTimelines.push(outTl);
      }
    });

    const lockedCursorIndices = new Set(
      activeTasks
        .filter((t) => t.lockCursor && t.preferredCursor !== undefined)
        .map((t) => t.preferredCursor)
    );

    const pickCursor = (task, targetTime) => {
      if (cursors.length === 0) return null;
      if (task.lockCursor && task.preferredCursor !== undefined && cursors[task.preferredCursor]) {
        return cursors[task.preferredCursor];
      }
      if (task.preferredCursor !== undefined && cursors[task.preferredCursor]) {
        const pref = cursors[task.preferredCursor];
        if (pref.freeAt <= targetTime + 0.14) return pref;
      }

      let best = null;
      let bestScore = Infinity;

      for (const c of cursors) {
        if (lockedCursorIndices.has(c.index) && cursors.length > lockedCursorIndices.size) {
          continue;
        }
        const dist = c.hasEntered ? Math.hypot(task.x - c.x, task.y - c.y) : 95;
        const travelNeed = c.hasEntered ? clamp((0.32 + dist / 1200) * speedScale, 0.32, 0.88) + 0.1 : 0.08;
        const wait = Math.max(0, c.freeAt + travelNeed - targetTime);
        const freshBonus = c.hasEntered ? 0 : -65;
        const dispersion = (task.seed + c.index * 19) % 29;
        const score = wait * 1000 + dist * 0.45 + freshBonus + dispersion;
        if (score < bestScore) {
          bestScore = score;
          best = c;
        }
      }
      return best ?? cursors[0];
    };

    const waveNodes = [];
    const parentSurfaceReadyT = new Map();
    const cardMaxChildEndT = new Map();
    const groupMaxEndT = new Map();
    const scheduledActiveTimes = [];

    const recordGroupEnd = (groupName, endT) => {
      if (!groupName) return;
      const cur = groupMaxEndT.get(groupName) ?? 0;
      if (endT > cur) groupMaxEndT.set(groupName, endT);
    };

    const recordChildEnd = (gateEl, endT) => {
      if (!gateEl) return;
      const cur = cardMaxChildEndT.get(gateEl) ?? 0;
      if (endT > cur) cardMaxChildEndT.set(gateEl, endT);
    };

    let waveEnded = false;

    const tl = gsap.timeline({
      onComplete: () => {
        if (waveEnded) return;
        waveEnded = true;
        if (activeGuardFn) {
          gsap.ticker.remove(activeGuardFn);
          activeGuardFn = null;
        }
        waveNodes.forEach((n) => n.remove());
        waveTargets.forEach((t) => {
          if (t.kind === 'box') readyGateEls.add(t.el);
          if (t.kind === 'box' && t.boxStyle === 'card') resolvedCardEls.add(t.el);
          restoreElementProps(t);
          if (t.rowIconEl) gsap.set(t.rowIconEl, { clearProps: 'opacity,transform' });
        });

        isActionBusy = false;
        if (cancelled) return;
        settlePassedTargets(true);

        const hasMoreVisible = validTargets.some((t) => !startedTargets.has(t) && isTaskInViewport(t));
        if (hasMoreVisible) {
          scheduleViewportCheck(30);
          return;
        }

        const remainingUnstarted = validTargets.filter(
          (t) => !startedTargets.has(t) && t.kind !== 'quiet'
        );

        const getWaitingTargetPt = (cursorIdx) => {
          const target = remainingUnstarted[cursorIdx % remainingUnstarted.length];
          return getOffViewportStagingPoint(target.el, overlayEl);
        };

        const getEdgeExitPt = (c) => {
          const oRect = overlayEl.getBoundingClientRect();
          const oW = Math.min(oRect.width || 1200, window.innerWidth || 1200);
          const oH = Math.min(oRect.height || 800, window.innerHeight || 800);
          const cx = Number.isFinite(Number(gsap.getProperty(c.el, 'x')))
            ? Number(gsap.getProperty(c.el, 'x'))
            : c.x;
          const cy = Number.isFinite(Number(gsap.getProperty(c.el, 'y')))
            ? Number(gsap.getProperty(c.el, 'y'))
            : c.y;
          const dLeft = cx;
          const dRight = oW - cx;
          const dTop = cy;
          const dBottom = oH - cy;
          const minD = Math.min(dLeft, dRight, dTop, dBottom);
          const offset = ((c.index % 3) - 1) * 20;
          if (minD === dLeft) return { x: -34, y: clamp(cy + offset, 12, oH - 12) };
          if (minD === dRight) return { x: oW + 34, y: clamp(cy + offset, 12, oH - 12) };
          if (minD === dTop) return { x: clamp(cx + offset, 12, oW - 12), y: -34 };
          return { x: clamp(cx + offset, 12, oW - 12), y: oH + 34 };
        };

        if (remainingUnstarted.length > 0) {
          const parkTl = gsap.timeline({
            onComplete: () => {
              if (activeExitTl === parkTl) activeExitTl = null;
            },
          });
          activeExitTl = parkTl;
          activeTimelines.push(parkTl);

          cursors.forEach((c) => {
            if (!c.hasEntered || c.hasExitedInWave || !isCursorShown(c)) return;
            const stagger = (c.index % 3) * 0.05;
            if (c.index < remainingUnstarted.length) {
              const pt = getWaitingTargetPt(c.index);
              addCurvedGlide(
                parkTl,
                c,
                pt.x,
                pt.y,
                0.18 + stagger,
                0.5,
                c.index % 2 === 0 ? 1 : -1,
                false,
                () => getWaitingTargetPt(c.index)
              );
              gsap.set(c.el, { opacity: 1, scale: 1 });
            } else {
              const outPt = getEdgeExitPt(c);
              addCurvedGlide(
                parkTl,
                c,
                outPt.x,
                outPt.y,
                0.22 + stagger,
                0.48,
                c.index % 2 === 0 ? 1 : -1
              );
              parkTl.set(c.el, { opacity: 0 }, 0.72 + stagger);
            }
          });
          return;
        }

        const exitTl = gsap.timeline({
          onComplete: () => {
            if (activeExitTl === exitTl) activeExitTl = null;
            finishIfAllDone();
          },
        });
        activeExitTl = exitTl;
        activeTimelines.push(exitTl);

        cursors.forEach((c) => {
          if (!c.hasEntered || c.hasExitedInWave || !isCursorShown(c)) return;
          const exitT = 0.22 + (c.index % 3) * 0.06;
          const outPt = getEdgeExitPt(c);
          addCurvedGlide(exitTl, c, outPt.x, outPt.y, exitT, 0.5, c.index % 2 === 0 ? 1 : -1);
          exitTl.set(c.el, { opacity: 0 }, exitT + 0.5);
        });
      },
    });
    activeTimelines.push(tl);

    activeTasks.forEach((task) => {
      const gateT =
        task.parentGateEl && !readyGateEls.has(task.parentGateEl)
          ? parentSurfaceReadyT.get(task.parentGateEl) ?? task.startT
          : 0;
      const waitGroupT = task.waitGroup ? (groupMaxEndT.get(task.waitGroup) ?? 0) + 0.15 : 0;
      const earliestForTask = Math.max(task.startT, gateT, waitGroupT);

      const cursor = pickCursor(task, earliestForTask);
      let actualStart = earliestForTask;
      if (cursor) {
        if (cursor.hasEntered) {
          const dist = Math.hypot(task.x - cursor.x, task.y - cursor.y);
          const travelDur = clamp((0.32 + dist / 1200) * speedScale, 0.32, 0.88);
          const settlePause = 0.1 + (task.seed % 4) * 0.015;
          actualStart = Math.max(earliestForTask, cursor.freeAt + settlePause + travelDur);
        } else {
          actualStart = Math.max(earliestForTask, cursor.freeAt + 0.12);
        }
      }

      if (task.kind === 'box') {
        const toneStyle = MARQUEE_TONES[task.tone];
        const isFrame = task.boxStyle === 'frame';
        const marquee = document.createElement('div');
        marquee.setAttribute('aria-hidden', 'true');
        const radius = window.getComputedStyle(task.el).borderRadius || '12px';
        marquee.style.position = 'absolute';
        marquee.style.boxSizing = 'border-box';
        marquee.style.left = `${task.x}px`;
        marquee.style.top = `${task.y}px`;
        marquee.style.width = `${task.w}px`;
        marquee.style.height = `${task.h}px`;
        marquee.style.borderRadius = radius;
        marquee.style.border = isFrame
          ? `1.5px dashed ${toneStyle.border}`
          : `1.5px solid ${toneStyle.border}`;
        marquee.style.boxShadow = toneStyle.glow;
        marquee.style.backgroundColor = isFrame ? 'rgba(59, 130, 246, 0.03)' : toneStyle.bg;
        marquee.style.transformOrigin = 'top left';
        marquee.style.pointerEvents = 'none';
        marquee.style.opacity = '0';

        if (isFrame) {
          const corners = [
            { top: '-3px', left: '-3px' },
            { top: '-3px', right: '-3px' },
            { bottom: '-3px', left: '-3px' },
            { bottom: '-3px', right: '-3px' },
          ];
          corners.forEach((pos) => {
            const handle = document.createElement('span');
            handle.style.position = 'absolute';
            handle.style.width = '6px';
            handle.style.height = '6px';
            handle.style.backgroundColor = '#ffffff';
            handle.style.border = `1.5px solid ${toneStyle.border}`;
            handle.style.borderRadius = '1px';
            Object.assign(handle.style, pos);
            marquee.appendChild(handle);
          });
        }

        overlayEl.appendChild(marquee);
        waveNodes.push(marquee);
        createdNodes.push(marquee);

        let liveX = task.x;
        let liveY = task.y;
        let liveW = task.w;
        let liveH = task.h;

        if (cursor) {
          moveCursorTo(tl, cursor, task.x, task.y, actualStart, task.seed, () => {
            if (!task.el.isConnected) return { x: cursor.x, y: cursor.y };
            const b = getLiveBox(task.el, overlayEl);
            return { x: b.x, y: b.y };
          }, undefined, speedScale);
          const dragProxy = { u: 0 };
          const wristSign = task.seed % 2 === 0 ? 1 : -1;
          tl.set(marquee, { opacity: 1, scaleX: 0.04, scaleY: 0.04 }, actualStart);
          tl.to(marquee, { scaleX: 1, scaleY: 1, duration: task.dur, ease: 'power2.inOut' }, actualStart);
          tl.to(
            dragProxy,
            {
              u: 1,
              duration: task.dur,
              ease: 'power2.inOut',
              onStart: () => {
                if (!task.el.isConnected) return;
                const b = getLiveBox(task.el, overlayEl);
                liveX = b.x;
                liveY = b.y;
                liveW = b.w;
                liveH = b.h;
                marquee.style.left = `${liveX}px`;
                marquee.style.top = `${liveY}px`;
                marquee.style.width = `${liveW}px`;
                marquee.style.height = `${liveH}px`;
              },
              onUpdate: () => {
                if (!task.el.isConnected) return;
                const u = dragProxy.u;
                const arc = Math.sin(u * Math.PI) * Math.min(7, liveH * 0.06) * wristSign;
                gsap.set(cursor.el, {
                  x: liveX + liveW * u + arc * 0.5,
                  y: liveY + liveH * u - arc,
                  rotation: Math.sin(u * Math.PI) * 2.8 * wristSign,
                });
              },
              onComplete: () => {
                gsap.set(cursor.el, { x: liveX + liveW, y: liveY + liveH, rotation: 0 });
                cursor.x = liveX + liveW;
                cursor.y = liveY + liveH;
              },
            },
            actualStart
          );
          const holdCorner = isFrame ? 0.22 : task.boxStyle === 'btn' || task.boxStyle === 'chip' ? 0.14 : 0.2;
          cursor.x = task.x + task.w;
          cursor.y = task.y + task.h;
          cursor.freeAt = actualStart + task.dur + holdCorner;
          cursor.lastUseEnd = actualStart + task.dur;
        } else {
          tl.set(marquee, { opacity: 1, scaleX: 0.04, scaleY: 0.04 }, actualStart);
          tl.to(
            marquee,
            {
              scaleX: 1,
              scaleY: 1,
              duration: task.dur,
              ease: 'power2.out',
              onStart: () => {
                const b = getLiveBox(task.el, overlayEl);
                marquee.style.left = `${b.x}px`;
                marquee.style.top = `${b.y}px`;
                marquee.style.width = `${b.w}px`;
                marquee.style.height = `${b.h}px`;
              },
            },
            actualStart
          );
        }

        const surfaceT = isFrame ? actualStart + task.dur : actualStart + task.dur * 0.72;
        if (!isFrame) {
          tl.to(task.el, { opacity: 1, duration: 0.24, ease: 'power1.out' }, surfaceT);
        }
        tl.to(marquee, { opacity: 0, duration: isFrame ? 0.34 : 0.24, ease: 'power1.out' }, surfaceT + (isFrame ? 0.16 : 0.04));
        tl.call(() => readyGateEls.add(task.el), [], surfaceT + 0.04);

        const isDarkCard =
          task.boxStyle === 'card' &&
          task.finalBg &&
          isDarkCssColor(task.finalBg);

        if (!isFrame && (task.boxStyle !== 'card' || isDarkCard) && task.finalBg) {
          tl.to(
            task.el,
            {
              backgroundColor: task.finalBg,
              duration: 0.24,
              ease: 'power1.out',
              onComplete: () => {
                gsap.set(task.el, { clearProps: 'backgroundColor' });
                if (task.initialInlineBg) task.el.style.backgroundColor = task.initialInlineBg;
              },
            },
            surfaceT + 0.06
          );
          if (isDarkCard) {
            tl.call(() => resolvedCardEls.add(task.el), [], surfaceT + 0.06);
          }
        }

        parentSurfaceReadyT.set(task.el, surfaceT + (isFrame ? 0.14 : task.boxStyle === 'card' ? 0.1 : 0.16));
        recordChildEnd(task.parentGateEl, actualStart + task.dur + 0.2);
        recordGroupEnd(task.swarmGroup, surfaceT + 0.24);
        scheduledActiveTimes.push({ beat: task.beat, endT: surfaceT + 0.16 });
      } else if (task.kind === 'media') {
        const toneStyle = MARQUEE_TONES[task.tone];
        const ghost = document.createElement('div');
        ghost.setAttribute('aria-hidden', 'true');
        const elRadius = window.getComputedStyle(task.el).borderRadius;
        const parentRadius = task.parentGateEl
          ? window.getComputedStyle(task.parentGateEl).borderRadius
          : '12px';
        const hasOwnRadius = elRadius && elRadius !== '0px';
        ghost.style.position = 'absolute';
        ghost.style.boxSizing = 'border-box';
        ghost.style.left = `${task.x}px`;
        ghost.style.top = `${task.y}px`;
        ghost.style.width = `${task.w}px`;
        ghost.style.height = `${task.h}px`;
        if (hasOwnRadius) {
          ghost.style.borderRadius = elRadius;
        } else {
          ghost.style.borderTopLeftRadius = parentRadius || '16px';
          ghost.style.borderTopRightRadius = parentRadius || '16px';
          ghost.style.borderBottomLeftRadius = '0px';
          ghost.style.borderBottomRightRadius = '0px';
        }
        ghost.style.backgroundColor = 'rgba(214, 216, 224, 0.85)';
        ghost.style.border = `1.5px solid ${toneStyle.border}`;
        ghost.style.boxShadow = toneStyle.glow;
        ghost.style.transformOrigin = 'top left';
        ghost.style.pointerEvents = 'none';
        ghost.style.opacity = '0';
        overlayEl.appendChild(ghost);
        waveNodes.push(ghost);
        createdNodes.push(ghost);

        const drawDur = task.dur * 0.65;
        let liveX = task.x;
        let liveY = task.y;
        let liveW = task.w;
        let liveH = task.h;

        if (cursor) {
          moveCursorTo(tl, cursor, task.x, task.y, actualStart, task.seed, () => {
            if (!task.el.isConnected) return { x: cursor.x, y: cursor.y };
            const b = getLiveBox(task.el, overlayEl);
            return { x: b.x, y: b.y };
          }, undefined, speedScale);
          const dragProxy = { u: 0 };
          const wristSign = task.seed % 2 === 0 ? 1 : -1;
          tl.set(ghost, { opacity: 1, scaleX: 0.05, scaleY: 0.05 }, actualStart);
          tl.to(ghost, { scaleX: 1, scaleY: 1, duration: drawDur, ease: 'power2.inOut' }, actualStart);
          tl.to(
            dragProxy,
            {
              u: 1,
              duration: drawDur,
              ease: 'power2.inOut',
              onStart: () => {
                if (!task.el.isConnected) return;
                const b = getLiveBox(task.el, overlayEl);
                const scaledFactor = Number(gsap.getProperty(task.el, 'scaleX')) || 1;
                liveW = b.w / scaledFactor;
                liveH = b.h / scaledFactor;
                liveX = b.x + (b.w - liveW) * 0.5;
                liveY = b.y + (b.h - liveH) * 0.5;
                ghost.style.left = `${liveX}px`;
                ghost.style.top = `${liveY}px`;
                ghost.style.width = `${liveW}px`;
                ghost.style.height = `${liveH}px`;
              },
              onUpdate: () => {
                if (!task.el.isConnected) return;
                const u = dragProxy.u;
                const arc = Math.sin(u * Math.PI) * Math.min(7, liveH * 0.06) * wristSign;
                gsap.set(cursor.el, {
                  x: liveX + liveW * u + arc * 0.5,
                  y: liveY + liveH * u - arc,
                  rotation: Math.sin(u * Math.PI) * 2.8 * wristSign,
                });
              },
              onComplete: () => {
                gsap.set(cursor.el, { x: liveX + liveW, y: liveY + liveH, rotation: 0 });
                cursor.x = liveX + liveW;
                cursor.y = liveY + liveH;
              },
            },
            actualStart
          );
          cursor.x = task.x + task.w;
          cursor.y = task.y + task.h;
          cursor.freeAt = actualStart + drawDur + 0.14;
          cursor.lastUseEnd = actualStart + drawDur;
        } else {
          tl.set(ghost, { opacity: 1, scaleX: 0.05, scaleY: 0.05 }, actualStart);
          tl.to(ghost, { scaleX: 1, scaleY: 1, duration: drawDur, ease: 'power2.out' }, actualStart);
        }

        const revealT = actualStart + drawDur * 0.85;
        tl.to(
          task.el,
          { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.36, ease: 'power2.out' },
          revealT
        );
        tl.to(ghost, { opacity: 0, duration: 0.24, ease: 'power1.out' }, revealT + 0.08);
        recordChildEnd(task.parentGateEl, revealT + 0.36);
        recordGroupEnd(task.swarmGroup, revealT + 0.36);
        scheduledActiveTimes.push({ beat: task.beat, endT: revealT + 0.28 });
      } else if (task.kind === 'text') {
        const rawFull = (task.el.textContent ?? '').replace(/\s+/g, ' ').trim();
        const textLen = rawFull.length;

        if (task.rowIconEl) {
          tl.to(
            task.rowIconEl,
            { opacity: 1, scale: 1, duration: 0.16, ease: 'back.out(1.6)' },
            actualStart
          );
        }

        if (textLen === 0) {
          tl.set(task.el, { opacity: 1 }, actualStart);
          return;
        }

        const mirror = document.createElement('div');
        mirror.setAttribute('aria-hidden', 'true');
        mirror.style.left = `${task.x}px`;
        mirror.style.top = `${task.y}px`;
        mirror.style.opacity = '0';
        copyMirrorTypography(task.el, mirror, task.w, task.h);

        const flowWrap = document.createElement('span');
        flowWrap.style.display = 'inline';
        const visibleSpan = document.createElement('span');
        const restSpan = document.createElement('span');
        restSpan.style.color = 'transparent';
        restSpan.style.userSelect = 'none';
        restSpan.setAttribute('aria-hidden', 'true');
        visibleSpan.textContent = '';
        restSpan.textContent = rawFull;
        flowWrap.appendChild(visibleSpan);
        flowWrap.appendChild(restSpan);
        mirror.appendChild(flowWrap);

        overlayEl.appendChild(mirror);
        waveNodes.push(mirror);
        createdNodes.push(mirror);

        const isNowrap = window.getComputedStyle(task.el).whiteSpace === 'nowrap';

        const computeLiveTextSetup = () => {
          const live = getLiveBox(task.el, overlayEl);
          copyMirrorTypography(task.el, mirror, live.w, live.h);
          mirror.style.left = `${live.x}px`;
          mirror.style.top = `${live.y}px`;

          let inlineIndent = 0;
          const origNode = task.el.firstChild;
          if (origNode && origNode.nodeType === Node.TEXT_NODE && live.h > 26) {
            try {
              const firstNonSpace = Math.max(0, (origNode.textContent ?? '').search(/\S/));
              if (firstNonSpace >= 0 && firstNonSpace < (origNode.textContent ?? '').length) {
                typingRange.setStart(origNode, firstNonSpace);
                typingRange.setEnd(origNode, firstNonSpace + 1);
                const firstRect = typingRange.getBoundingClientRect();
                if (firstRect.left - live.rect.left > 4) {
                  inlineIndent = firstRect.left - live.rect.left;
                }
              }
            } catch {
              // Fallback without indent
            }
          }
          mirror.style.textIndent = inlineIndent > 0 ? `${inlineIndent}px` : '';

          const limit = measureVisibleCharLimit(
            visibleSpan,
            restSpan,
            rawFull,
            live.rect.top + live.h - 2,
            isNowrap ? live.rect.right : null,
            typingRange
          );
          return { live, inlineIndent, limit };
        };

        const initialLimit = measureVisibleCharLimit(
          visibleSpan,
          restSpan,
          rawFull,
          task.rect.top + task.h - 2,
          isNowrap ? task.rect.right : null,
          typingRange
        );
        const streamDur =
          initialLimit < textLen
            ? clamp(0.42 + initialLimit * 0.036, 0.44, 4.8)
            : task.dur;

        const startX = task.x;
        const startY = task.y + Math.min(14, task.h * 0.42);

        if (cursor) {
          moveCursorTo(tl, cursor, startX, startY, actualStart, task.seed, () => {
            if (!task.el.isConnected) return { x: cursor.x, y: cursor.y };
            const live = getLiveBox(task.el, overlayEl);
            let indent = 0;
            const origNode = task.el.firstChild;
            if (origNode && origNode.nodeType === Node.TEXT_NODE && live.h > 26) {
              try {
                const firstNonSpace = Math.max(0, (origNode.textContent ?? '').search(/\S/));
                if (firstNonSpace >= 0 && firstNonSpace < (origNode.textContent ?? '').length) {
                  typingRange.setStart(origNode, firstNonSpace);
                  typingRange.setEnd(origNode, firstNonSpace + 1);
                  const firstRect = typingRange.getBoundingClientRect();
                  if (firstRect.left - live.rect.left > 4) {
                    indent = firstRect.left - live.rect.left;
                  }
                }
              } catch {
                // Ignore
              }
            }
            const entryX = task.rowIconEl
              ? Math.max(live.x + indent - 18, task.rowIconEl.getBoundingClientRect().left - live.oRect.left)
              : live.x + indent;
            return { x: entryX, y: live.y + Math.min(14, live.h * 0.42) };
          }, undefined, speedScale);
        }

        let liveVisibleLimit = initialLimit;
        let lastTrackedX = startX;
        let lastTrackedY = startY;
        const typeProxy = { progress: 0 };

        tl.set(mirror, { opacity: 1 }, actualStart);
        tl.to(
          typeProxy,
          {
            progress: 1,
            duration: streamDur,
            ease: 'none',
            onStart: () => {
              if (!task.el.isConnected) return;
              const setup = computeLiveTextSetup();
              liveVisibleLimit = setup.limit;
              lastTrackedX = setup.live.x + setup.inlineIndent;
              lastTrackedY = setup.live.y + Math.min(14, setup.live.h * 0.42);
            },
            onUpdate: () => {
              if (!task.el.isConnected) return;
              const live = getLiveBox(task.el, overlayEl);
              mirror.style.left = `${live.x}px`;
              mirror.style.top = `${live.y}px`;

              const count = clamp(
                Math.round(typeProxy.progress * liveVisibleLimit),
                1,
                liveVisibleLimit
              );
              const slice = rawFull.slice(0, count);
              if (visibleSpan.textContent !== slice) {
                visibleSpan.textContent = slice;
                restSpan.textContent = rawFull.slice(count);
              }

              if (cursor && visibleSpan.firstChild && visibleSpan.firstChild.nodeType === Node.TEXT_NODE) {
                let idx = count - 1;
                while (idx > 0 && /\s/.test(slice[idx])) {
                  idx--;
                }
                try {
                  typingRange.setStart(visibleSpan.firstChild, idx);
                  typingRange.setEnd(visibleSpan.firstChild, idx + 1);
                  const gr = typingRange.getBoundingClientRect();
                  const inVisibleBox =
                    gr.top < live.rect.top + live.h - 2 && (!isNowrap || gr.left < live.rect.right - 2);
                  if (gr.width > 0.5 && gr.height > 0.5 && inVisibleBox) {
                    const cx = clamp(gr.right - live.oRect.left - 1.5, live.x, live.x + live.w + 4);
                    const cy = clamp(
                      gr.top - live.oRect.top + gr.height * 0.42 - 1.5,
                      live.y,
                      live.y + live.h + 2
                    );
                    lastTrackedX += (cx - lastTrackedX) * 0.36;
                    lastTrackedY += (cy - lastTrackedY) * 0.36;
                    gsap.set(cursor.el, { x: lastTrackedX, y: lastTrackedY, rotation: 0 });
                  }
                } catch {
                  // Ignore edge collapse
                }
              }
            },
            onComplete: () => {
              task.el.style.opacity = '1';
              mirror.style.opacity = '0';
              if (cursor) {
                cursor.x = lastTrackedX;
                cursor.y = lastTrackedY;
              }
            },
          },
          actualStart
        );

        const settleHold = 0.13 + (task.seed % 4) * 0.018;
        if (cursor) {
          cursor.freeAt = actualStart + streamDur + settleHold;
          cursor.lastUseEnd = actualStart + streamDur;
        }
        recordChildEnd(task.parentGateEl, actualStart + streamDur);
        recordGroupEnd(task.swarmGroup, actualStart + streamDur);
        scheduledActiveTimes.push({ beat: task.beat, endT: actualStart + streamDur });
      } else if (task.kind === 'line') {
        if (cursor) {
          moveCursorTo(tl, cursor, task.x, task.y + task.h * 0.5, actualStart, task.seed, () => {
            if (!task.el.isConnected) return { x: cursor.x, y: cursor.y };
            const b = getLiveBox(task.el, overlayEl);
            return { x: b.x, y: b.y + b.h * 0.5 };
          });
          addCurvedGlide(
            tl,
            cursor,
            task.x + task.w,
            task.y + task.h * 0.5,
            actualStart,
            task.dur,
            task.seed % 2 === 0 ? 1 : -1,
            false,
            () => {
              if (!task.el.isConnected) return { x: cursor.x, y: cursor.y };
              const b = getLiveBox(task.el, overlayEl);
              return { x: b.x + b.w, y: b.y + b.h * 0.5 };
            }
          );
          cursor.freeAt = actualStart + task.dur + 0.14;
          cursor.lastUseEnd = actualStart + task.dur;
        }
        tl.to(task.el, { scaleX: 1, duration: task.dur, ease: 'power2.out' }, actualStart);
        recordChildEnd(task.parentGateEl, actualStart + task.dur);
        recordGroupEnd(task.swarmGroup, actualStart + task.dur);
        scheduledActiveTimes.push({ beat: task.beat, endT: actualStart + task.dur });
      } else {
        const clickX = task.x + task.w * 0.52;
        const clickY = task.y + task.h * 0.52;
        if (cursor) {
          moveCursorTo(tl, cursor, clickX, clickY, actualStart, task.seed, () => {
            if (!task.el.isConnected) return { x: cursor.x, y: cursor.y };
            const b = getLiveBox(task.el, overlayEl);
            return { x: b.x + b.w * 0.52, y: b.y + b.h * 0.52 };
          }, undefined, speedScale);
          tl.to(cursor.el, { scale: 0.82, duration: 0.06, ease: 'power2.out' }, actualStart);
          tl.to(cursor.el, { scale: 1, duration: 0.08, ease: 'power2.out' }, actualStart + 0.06);
          cursor.freeAt = actualStart + task.dur + 0.14;
          cursor.lastUseEnd = actualStart + task.dur;
        }
        tl.to(task.el, { opacity: 1, scale: 1, duration: task.dur, ease: 'back.out(1.6)' }, actualStart);
        recordChildEnd(task.parentGateEl, actualStart + task.dur);
        recordGroupEnd(task.swarmGroup, actualStart + task.dur);
        scheduledActiveTimes.push({ beat: task.beat, endT: actualStart + task.dur });
      }
    });

    quietTasks.forEach((task) => {
      const gateT =
        task.parentGateEl && !readyGateEls.has(task.parentGateEl)
          ? parentSurfaceReadyT.get(task.parentGateEl) ?? task.startT
          : 0;
      let beatCursorFloor = task.startT;
      for (const item of scheduledActiveTimes) {
        if (item.beat <= task.beat - 0.12 && item.endT > beatCursorFloor) {
          beatCursorFloor = item.endT;
        }
      }
      const qStart = Math.max(task.startT, gateT, beatCursorFloor);
      tl.to(
        task.el,
        { opacity: 1, y: 0, duration: task.dur, ease: 'power2.out' },
        qStart
      );
      recordChildEnd(task.parentGateEl, qStart + task.dur * 0.7);
      recordGroupEnd(task.swarmGroup, qStart + task.dur);
    });

    waveTargets.forEach((task) => {
      if (task.kind === 'box' && task.boxStyle === 'card' && !resolvedCardEls.has(task.el)) {
        const extraChildHold = task.shadeHold > 0.38 ? 0.14 : 0;
        const finishT = Math.max(
          (parentSurfaceReadyT.get(task.el) ?? task.startT) + task.shadeHold,
          (cardMaxChildEndT.get(task.el) ?? task.startT + 0.65) + extraChildHold
        );
        tl.to(
          task.el,
          {
            backgroundColor: task.finalBg || '#FFFFFF',
            duration: 0.3,
            ease: 'power1.out',
            clearProps: 'backgroundColor',
          },
          finishT
        );
        tl.call(() => resolvedCardEls.add(task.el), [], finishT);
      }
    });

    const waveTotal = tl.duration();
    const upcomingNonQuiet = validTargets.filter((t) => !startedTargets.has(t) && t.kind !== 'quiet');
    cursors.forEach((c) => {
      if (!c.hasEntered) return;
      if (c.lastUseEnd === 0 || waveTotal - c.lastUseEnd > 0.35) {
        const moveT = c.lastUseEnd === 0 ? 0.14 : c.lastUseEnd + 0.16;
        const upcomingForCursor = upcomingNonQuiet.filter(
          (t) => !(t.lockCursor && t.preferredCursor !== undefined && t.preferredCursor !== c.index)
        );
        if (upcomingForCursor.length > 0 && c.index < upcomingForCursor.length) {
          const getUpcomingPt = () => {
            const nextT = upcomingForCursor[c.index];
            if (!nextT.el.isConnected) return { x: c.x, y: c.y };
            return getOffViewportStagingPoint(nextT.el, overlayEl);
          };
          const initPt = getUpcomingPt();
          addCurvedGlide(tl, c, initPt.x, initPt.y, moveT, 0.45, c.index % 2 === 0 ? 1 : -1, false, getUpcomingPt);
          c.hasExitedInWave = true;
        } else if (c.lastUseEnd > 0) {
          const oRect = overlayEl.getBoundingClientRect();
          const oW = Math.min(oRect.width || 1200, window.innerWidth || 1200);
          const oH = Math.min(oRect.height || 800, window.innerHeight || 800);
          const cx = c.x;
          const cy = c.y;
          const dLeft = cx;
          const dRight = oW - cx;
          const dTop = cy;
          const dBottom = oH - cy;
          const minD = Math.min(dLeft, dRight, dTop, dBottom);
          const offset = ((c.index % 3) - 1) * 20;
          const outPt =
            minD === dLeft
              ? { x: -36, y: clamp(cy + offset, 12, oH - 12) }
              : minD === dRight
                ? { x: oW + 36, y: clamp(cy + offset, 12, oH - 12) }
                : minD === dTop
                  ? { x: clamp(cx + offset, 12, oW - 12), y: -36 }
                  : { x: clamp(cx + offset, 12, oW - 12), y: oH + 36 };
          addCurvedGlide(tl, c, outPt.x, outPt.y, moveT, 0.38, c.index % 2 === 0 ? 1 : -1);
          tl.set(c.el, { opacity: 0 }, moveT + 0.38);
          c.hasExitedInWave = true;
        }
      }
    });
  };

  const scheduleViewportCheck = (delayMs = 140) => {
    if (cancelled) return;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (!cancelled && !isActionBusy) {
        runVisibleWave();
      }
    }, delayMs);
  };

  const handleViewportChange = () => {
    scheduleViewportCheck(140);
  };

  const cleanupListeners = () => {
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    observer?.disconnect();
    observer = null;
    domObserver?.disconnect();
    domObserver = null;
    document.removeEventListener('scroll', handleViewportChange, { capture: true });
    window.removeEventListener('resize', handleViewportChange);
  };

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        scheduleViewportCheck(110);
      }
    },
    { threshold: [0.01, 0.2, 0.5, 0.85] }
  );
  validTargets.forEach((t) => observer?.observe(t.el));

  if (typeof MutationObserver !== 'undefined') {
    domObserver = new MutationObserver(() => {
      if (validTargets.some((t) => !startedTargets.has(t) && !t.el.isConnected)) {
        scheduleViewportCheck(80);
      }
    });
    domObserver.observe(rootEl, { childList: true, subtree: true });
  }

  document.addEventListener('scroll', handleViewportChange, { passive: true, capture: true });
  window.addEventListener('resize', handleViewportChange, { passive: true });

  runVisibleWave();

  return () => {
    cancelled = true;
    cleanupListeners();
    activeTimelines.forEach((t) => t.kill());
    cursorEls.forEach((el) => {
      if (el) {
        gsap.killTweensOf(el);
        gsap.set(el, { opacity: 0 });
      }
    });
    createdNodes.forEach((n) => n.remove());
    validTargets.forEach((t) => {
      t.el.style.opacity = '';
      t.el.style.filter = '';
      t.el.style.transform = '';
      t.el.style.backgroundColor = t.initialInlineBg;
    });
    rowIconEls.forEach((iconEl) => {
      iconEl.style.opacity = '';
      iconEl.style.transform = '';
    });
  };
}
