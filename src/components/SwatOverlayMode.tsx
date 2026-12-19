import { useEffect, useRef, useState } from 'react';
import type { SwatStrikePayload } from '../types/electron';

interface ActiveStrike extends SwatStrikePayload {
  progress: number;
  impact: boolean;
  fadeOut: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInCubic(t: number): number {
  return t * t * t;
}

/**
 * Full-screen transparent click-through overlay that stretches a long cartoon cat arm
 * from the floating desktop cat's shoulder directly across the screen to slap the
 * distracting browser tab shut — matching MokaTaps' exact swat choreography.
 */
export function SwatOverlayMode() {
  const [strike, setStrike] = useState<ActiveStrike | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-pet', 'true');
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.style.overflow = 'hidden';

    const api = window.purrdeskDesktop;
    if (!api?.onSwatStrike) return;

    const unsub = api.onSwatStrike((payload) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }

      const start = performance.now();
      const extendMs = 240;
      const holdMs = 200; // tab closes right inside this window (~420ms)
      const retractMs = 220;
      const totalMs = extendMs + holdMs + retractMs;

      const tick = (now: number) => {
        const elapsed = now - start;
        if (elapsed >= totalMs) {
          setStrike(null);
          rafRef.current = null;
          return;
        }

        let progress = 1;
        let impact = false;
        let fadeOut = 0;

        if (elapsed < extendMs) {
          progress = easeOutCubic(elapsed / extendMs);
        } else if (elapsed < extendMs + holdMs) {
          progress = 1;
          impact = true;
          fadeOut = (elapsed - extendMs) / holdMs;
        } else {
          const r = (elapsed - extendMs - holdMs) / retractMs;
          progress = Math.max(0, 1 - easeInCubic(r));
        }

        setStrike({ ...payload, progress, impact, fadeOut });
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    });

    return () => {
      unsub();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      document.documentElement.removeAttribute('data-pet');
    };
  }, []);

  if (!strike || strike.progress <= 0.01) {
    return <div className="w-screen h-screen pointer-events-none bg-transparent" />;
  }

  const dx = strike.toX - strike.fromX;
  const dy = strike.toY - strike.fromY;
  const tipX = strike.fromX + dx * strike.progress;
  const tipY = strike.fromY + dy * strike.progress;
  const len = Math.hypot(dx, dy) || 1;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

  // Unit perpendicular for clean tapered arm polygon (thicker at shoulder, sleek at wrist)
  const nx = -dy / len;
  const ny = dx / len;
  const baseHalf = 10;
  const tipHalf = 7.5;

  const p1x = strike.fromX + nx * baseHalf;
  const p1y = strike.fromY + ny * baseHalf;
  const p2x = tipX + nx * tipHalf;
  const p2y = tipY + ny * tipHalf;
  const p3x = tipX - nx * tipHalf;
  const p3y = tipY - ny * tipHalf;
  const p4x = strike.fromX - nx * baseHalf;
  const p4y = strike.fromY - ny * baseHalf;

  const armPath = `M ${p1x} ${p1y} L ${p2x} ${p2y} L ${p3x} ${p3y} L ${p4x} ${p4y} Z`;
  const burstOpacity = strike.impact ? Math.max(0, 1 - strike.fadeOut * 0.9) : 0;
  const burstScale = 0.75 + strike.fadeOut * 0.65;

  return (
    <div className="w-screen h-screen pointer-events-none bg-transparent overflow-hidden">
      <svg className="w-full h-full overflow-visible" aria-hidden="true">
        {/* Crisp impact ring right on the distracting browser tab */}
        {strike.impact && (
          <g transform={`translate(${strike.toX}, ${strike.toY}) scale(${burstScale})`} opacity={burstOpacity}>
            <circle r="24" fill="none" stroke="#DF5D34" strokeWidth="4" />
            <line x1="-34" y1="-8" x2="-22" y2="-4" stroke="#DF5D34" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="34" y1="-8" x2="22" y2="-4" stroke="#DF5D34" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="0" y1="-34" x2="0" y2="-22" stroke="#DF5D34" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="-24" y1="22" x2="-15" y2="14" stroke="#DF5D34" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="24" y1="22" x2="15" y2="14" stroke="#DF5D34" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}

        {/* Long stretching cartoon cat arm matching the user's exact coat */}
        <path
          d={armPath}
          fill={strike.bodyColor}
          stroke={strike.outlineColor}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Chubby rounded paw tip with tiny toe beans */}
        <g transform={`translate(${tipX}, ${tipY}) rotate(${angleDeg})`}>
          <ellipse
            cx="4"
            cy="0"
            rx="15"
            ry="13"
            fill={strike.bodyColor}
            stroke={strike.outlineColor}
            strokeWidth="3.2"
          />
          <circle cx="9" cy="-5" r="3" fill={strike.padColor} opacity="0.92" />
          <circle cx="12" cy="0" r="3" fill={strike.padColor} opacity="0.92" />
          <circle cx="9" cy="5" r="3" fill={strike.padColor} opacity="0.92" />
          <ellipse cx="4" cy="0" rx="4.2" ry="4.8" fill={strike.padColor} opacity="0.88" />
        </g>

        {/* Minimal crisp BAP label just below the slapped tab */}
        {strike.impact && strike.target && (
          <g
            transform={`translate(${strike.toX}, ${strike.toY + 46})`}
            opacity={burstOpacity}
          >
            <rect
              x="-72"
              y="-14"
              width="144"
              height="28"
              rx="14"
              fill="#DF5D34"
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="700"
              fontFamily="system-ui, -apple-system, sans-serif"
            >
              Bap! {strike.target.slice(0, 14)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
