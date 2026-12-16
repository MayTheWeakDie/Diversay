import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { SWARM_CURSOR_PALETTE, runSwarmChoreography } from '../utils/swarmEngine';

const InitialSwarmPhaseContext = createContext('done');

export function useInitialSwarmPhase() {
  return useContext(InitialSwarmPhaseContext);
}

export function SwarmCursorLayer({ cursorRefs, overlayRef, count = 8 }) {
  const palette = SWARM_CURSOR_PALETTE.slice(0, count);

  return (
    <div
      aria-hidden="true"
      style={{ margin: 0 }}
      className="pointer-events-none absolute inset-0 z-30 overflow-visible !m-0"
    >
      <div ref={overlayRef} className="pointer-events-none absolute inset-0" />
      {palette.map((cursor, index) => (
        <div
          key={`${cursor.fill}-${index}`}
          ref={(el) => {
            cursorRefs.current[index] = el;
          }}
          style={{ opacity: 0, transformOrigin: 'top left' }}
          className="absolute top-0 left-0 will-change-transform"
        >
          <svg
            width="18.4"
            height="18.4"
            viewBox="0 0 20 20"
            fill="none"
            className="drop-shadow-[0_1.5px_2px_rgba(9,3,25,0.22)]"
          >
            <path
              d="M1.2 1.2L17.2 8.8L10.2 11.1L7.8 18.4L1.2 1.2Z"
              fill={cursor.fill}
              stroke={cursor.stroke}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

export function ChromeSwarmContainer({
  children,
  scopeSelector,
  ready = true,
  className = '',
  beatStep = 0.34,
  startDelay = 0.14,
  maxCursors = 6,
  speedScale = 1,
  onComplete,
}) {
  const rootRef = useRef(null);
  const overlayRef = useRef(null);
  const cursorRefs = useRef([]);
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState(() => (shouldReduceMotion ? 'done' : 'idle'));
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const effectivePhase = shouldReduceMotion ? 'done' : phase;

  useLayoutEffect(() => {
    if (!ready || shouldReduceMotion || completedRef.current) return;
    const rootEl = rootRef.current;
    const overlayEl = overlayRef.current;
    if (!rootEl || !overlayEl) return;

    const scopes = Array.from(rootEl.querySelectorAll(scopeSelector));
    if (scopes.length === 0) {
      completedRef.current = true;
      setPhase('done');
      onCompleteRef.current?.();
      return;
    }

    let cancelled = false;
    const teardown = runSwarmChoreography({
      rootEl,
      overlayEl,
      cursorEls: cursorRefs.current,
      scopeRoots: scopes,
      beatStep,
      startDelay,
      maxCursors,
      speedScale,
      onComplete: () => {
        if (!cancelled) {
          completedRef.current = true;
          setPhase('done');
          onCompleteRef.current?.();
        }
      },
    });

    setPhase('animating');

    return () => {
      cancelled = true;
      teardown();
    };
  }, [ready, shouldReduceMotion, scopeSelector, beatStep, startDelay, maxCursors, speedScale]);

  return (
    <InitialSwarmPhaseContext.Provider value={effectivePhase}>
      <div
        id="app-shell-root"
        ref={rootRef}
        data-swarm-phase={effectivePhase}
        className={`relative overflow-x-clip ${className}`}
      >
        {children}
        {effectivePhase !== 'done' && (
          <SwarmCursorLayer cursorRefs={cursorRefs} overlayRef={overlayRef} count={maxCursors} />
        )}
      </div>
    </InitialSwarmPhaseContext.Provider>
  );
}
