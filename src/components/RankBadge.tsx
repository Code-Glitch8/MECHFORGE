import React, { useEffect, useMemo, useState } from 'react';
import { getRankInfo, type RankInfo, type RankTierId } from '../game/ranks';
import { soundEngine } from '../game/audio';

interface RankBadgeProps {
  rating?: number;
  tierId?: RankTierId;
  division?: 'III' | 'II' | 'I' | '';
  size?: number;
  showLabel?: boolean;
  className?: string;
}

/**
 * 6 genuinely distinct metallic SVG rank insignias with unique silhouettes,
 * layered bevel gradients, custom core emblems, and division chevrons.
 */
export const RankBadge: React.FC<RankBadgeProps> = ({
  rating = 1000,
  tierId,
  division,
  size = 56,
  showLabel = false,
  className = ''
}) => {
  const info = getRankInfo(rating);
  const id = tierId ?? info.tier.id;
  const tier = tierId ? ({
    prototype: { id: 'prototype', name: 'Prototype', color: '#9aa8b8', glow: 'rgba(154,168,184,0.35)', metalPrimary: '#6b7785', metalSecondary: '#2d353f', accent: '#d8e3ee', hasDivisions: true },
    bronze: { id: 'bronze', name: 'Bronze', color: '#d98c4a', glow: 'rgba(217,140,74,0.42)', metalPrimary: '#b86c32', metalSecondary: '#472711', accent: '#f4c58a', hasDivisions: true },
    steel: { id: 'steel', name: 'Steel', color: '#b8cce0', glow: 'rgba(184,204,224,0.45)', metalPrimary: '#9cb3c9', metalSecondary: '#2f3f52', accent: '#ecf5ff', hasDivisions: true },
    cobalt: { id: 'cobalt', name: 'Cobalt', color: '#4fc3f7', glow: 'rgba(56,189,248,0.52)', metalPrimary: '#2088d8', metalSecondary: '#0f274a', accent: '#99f3ff', hasDivisions: true },
    titanium: { id: 'titanium', name: 'Titanium', color: '#c084fc', glow: 'rgba(192,132,252,0.55)', metalPrimary: '#8b5cf6', metalSecondary: '#261442', accent: '#f0dcff', hasDivisions: true },
    apex: { id: 'apex', name: 'Apex', color: '#fbbf24', glow: 'rgba(251,191,36,0.68)', metalPrimary: '#f59e0b', metalSecondary: '#381e06', accent: '#fff4b8', hasDivisions: false }
  } as const)[tierId] : info.tier;
  const div = division !== undefined ? division : info.division;
  const uid = useMemo(() => `rb_${id}_${Math.random().toString(36).slice(2, 7)}`, [id]);

  const divCount = div === 'I' ? 3 : div === 'II' ? 2 : div === 'III' ? 1 : 0;

  return (
    <div
      className={`mf-rank-badge ${className}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: Math.round(size * 0.2), position: 'relative' }}
      title={`${tier.name}${div ? ` ${div}` : ''}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        style={{ filter: `drop-shadow(0 4px 14px ${tier.glow})`, overflow: 'visible', flexShrink: 0 }}
        aria-label={`${tier.name}${div ? ` ${div}` : ''} rank badge`}
      >
        <defs>
          <linearGradient id={`${uid}_outer`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tier.accent} />
            <stop offset="48%" stopColor={tier.metalPrimary} />
            <stop offset="100%" stopColor={tier.metalSecondary} />
          </linearGradient>
          <linearGradient id={`${uid}_inner`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tier.metalSecondary} />
            <stop offset="55%" stopColor="#121822" />
            <stop offset="100%" stopColor="#090c12" />
          </linearGradient>
          <linearGradient id={`${uid}_glow`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tier.accent} stopOpacity="0.95" />
            <stop offset="100%" stopColor={tier.color} stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {id === 'prototype' && (
          <g>
            {/* Raw riveted octagonal frame */}
            <polygon points="30,14 70,14 86,32 86,68 70,86 30,86 14,68 14,32" fill={`url(#${uid}_outer)`} stroke="#1d242e" strokeWidth="2" />
            <polygon points="33,20 67,20 80,35 80,65 67,80 33,80 20,65 20,35" fill={`url(#${uid}_inner)`} stroke={tier.accent} strokeWidth="1.2" strokeOpacity="0.5" />
            <circle cx="50" cy="48" r="14" fill="none" stroke={tier.accent} strokeWidth="4" />
            <circle cx="50" cy="48" r="4" fill={tier.color} />
            {/* Corner bolts */}
            {[[24,35],[76,35],[24,65],[76,65]].map(([x,y],i)=>(<circle key={i} cx={x} cy={y} r="2.2" fill={tier.accent} />))}
          </g>
        )}

        {id === 'bronze' && (
          <g>
            {/* Notched industrial heater shield */}
            <path d="M50 8 L84 22 L78 62 L50 92 L22 62 L16 22 Z" fill={`url(#${uid}_outer)`} stroke="#2a1608" strokeWidth="2" />
            <path d="M50 15 L77 27 L72 59 L50 84 L28 59 L23 27 Z" fill={`url(#${uid}_inner)`} stroke={tier.accent} strokeWidth="1.2" strokeOpacity="0.6" />
            <path d="M35 42 L50 28 L65 42 L58 49 L50 40 L42 49 Z" fill={`url(#${uid}_outer)`} />
            <path d="M36 55 L50 44 L64 55 L58 61 L50 54 L42 61 Z" fill={tier.color} />
          </g>
        )}

        {id === 'steel' && (
          <g>
            {/* Twin-winged angular combat crest */}
            <polygon points="8,36 28,28 50,12 72,28 92,36 80,62 50,90 20,62" fill={`url(#${uid}_outer)`} stroke="#1a2430" strokeWidth="2" />
            <polygon points="18,40 33,34 50,20 67,34 82,40 73,58 50,82 27,58" fill={`url(#${uid}_inner)`} stroke={tier.accent} strokeWidth="1.3" strokeOpacity="0.7" />
            {/* Steel mech visor + twin vertical vents */}
            <polygon points="32,43 50,37 68,43 61,55 50,51 39,55" fill={`url(#${uid}_outer)`} />
            <rect x="44" y="57" width="4" height="14" rx="1" fill={tier.accent} />
            <rect x="52" y="57" width="4" height="14" rx="1" fill={tier.accent} />
            <line x1="50" y1="20" x2="50" y2="36" stroke={tier.accent} strokeWidth="2" />
          </g>
        )}

        {id === 'cobalt' && (
          <g>
            {/* Sharp winged diamond star */}
            <polygon points="50,6 63,24 94,30 78,52 84,78 50,94 16,78 22,52 6,30 37,24" fill={`url(#${uid}_outer)`} stroke="#0a1c36" strokeWidth="2" />
            <polygon points="50,14 60,29 83,34 71,52 75,72 50,85 25,72 29,52 17,34 40,29" fill={`url(#${uid}_inner)`} stroke={tier.accent} strokeWidth="1.4" strokeOpacity="0.75" />
            {/* Energy reactor core */}
            <polygon points="50,28 65,48 50,68 35,48" fill={`url(#${uid}_glow)`} stroke={tier.accent} strokeWidth="1.6" />
            <polygon points="50,37 58,48 50,59 42,48" fill="#e0fbff" />
            <line x1="18" y1="35" x2="35" y2="48" stroke={tier.accent} strokeWidth="2" strokeOpacity="0.7" />
            <line x1="82" y1="35" x2="65" y2="48" stroke={tier.accent} strokeWidth="2" strokeOpacity="0.7" />
          </g>
        )}

        {id === 'titanium' && (
          <g>
            {/* Crowned hexagonal war-emblem with sweeping outer wings */}
            <polygon points="50,4 61,16 74,10 78,26 96,34 86,58 76,82 50,96 24,82 14,58 4,34 22,26 26,10 39,16" fill={`url(#${uid}_outer)`} stroke="#1a0d30" strokeWidth="2" />
            <polygon points="50,14 68,26 83,38 74,60 66,77 50,87 34,77 26,60 17,38 32,26" fill={`url(#${uid}_inner)`} stroke={tier.accent} strokeWidth="1.5" strokeOpacity="0.8" />
            {/* Crown + radiant star */}
            <polygon points="50,22 57,38 73,41 61,52 65,68 50,60 35,68 39,52 27,41 43,38" fill={`url(#${uid}_outer)`} stroke={tier.accent} strokeWidth="1.1" />
            <circle cx="50" cy="48" r="6" fill="#f7ebff" />
          </g>
        )}

        {id === 'apex' && (
          <g>
            {/* Radiant double-winged imperial solar crest */}
            <polygon points="50,2 59,18 76,6 75,24 98,26 84,48 94,68 72,76 62,92 50,98 38,92 28,76 6,68 16,48 2,26 25,24 24,6 41,18" fill={`url(#${uid}_outer)`} stroke="#361c03" strokeWidth="2" />
            <polygon points="50,12 63,27 83,32 72,50 78,69 50,88 22,69 28,50 17,32 37,27" fill={`url(#${uid}_inner)`} stroke="#fff3a8" strokeWidth="1.8" />
            {/* Apex halo + double chevron core */}
            <circle cx="50" cy="48" r="19" fill="none" stroke={`url(#${uid}_glow)`} strokeWidth="2.5" strokeDasharray="7 3" />
            <polygon points="50,21 66,47 50,61 34,47" fill={`url(#${uid}_outer)`} stroke="#fff8d6" strokeWidth="1.5" />
            <polygon points="50,31 58,46 50,53 42,46" fill="#ffffff" />
            <polygon points="34,64 50,74 66,64 60,70 50,80 40,70" fill="#fbbf24" />
          </g>
        )}

        {/* Division pips beneath crest */}
        {divCount > 0 && (
          <g>
            {Array.from({ length: divCount }).map((_, idx) => {
              const cx = 50 + (idx - (divCount - 1) / 2) * 14;
              return (
                <polygon
                  key={idx}
                  points={`${cx},88 ${cx + 5},93 ${cx},98 ${cx - 5},93`}
                  fill={tier.accent}
                  stroke="#0d121a"
                  strokeWidth="1.2"
                />
              );
            })}
          </g>
        )}
      </svg>

      {showLabel && (
        <div style={{ lineHeight: 1.1 }}>
          <div style={{ fontSize: Math.max(11, Math.round(size * 0.28)), fontWeight: 800, color: tier.accent, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {tier.name}{div ? ` ${div}` : ''}
          </div>
          {rating > 0 && (
            <div style={{ fontSize: Math.max(10, Math.round(size * 0.2)), color: 'var(--mf-text-muted)', fontWeight: 600 }}>
              {Math.round(rating)} RP
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface AnimatedRankBarProps {
  prevRating: number;
  nextRating: number;
  durationMs?: number;
  showDelta?: boolean;
  onComplete?: () => void;
}

export const AnimatedRankBar: React.FC<AnimatedRankBarProps> = ({
  prevRating,
  nextRating,
  durationMs = 1400,
  showDelta = true,
  onComplete
}) => {
  const prevInfo = getRankInfo(prevRating);
  const nextInfo = getRankInfo(nextRating);
  const delta = Math.round(nextRating - prevRating);
  const [displayRating, setDisplayRating] = useState(prevRating);
  const [displayPct, setDisplayPct] = useState(prevInfo.progressPct);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / Math.max(200, durationMs));
      // Smooth cubic ease-out
      const ease = 1 - Math.pow(1 - t, 3);
      const curR = prevRating + (nextRating - prevRating) * ease;
      setDisplayRating(Math.round(curR));
      // Animate fill smoothly within tier (handle tier crossing smoothly!)
      if (prevInfo.tier.id === nextInfo.tier.id) {
        setDisplayPct(prevInfo.progressPct + (nextInfo.progressPct - prevInfo.progressPct) * ease);
      } else if (nextRating > prevRating) {
        if (ease < 0.45) {
          setDisplayPct(prevInfo.progressPct + (100 - prevInfo.progressPct) * (ease / 0.45));
        } else {
          setDisplayPct(nextInfo.progressPct * ((ease - 0.45) / 0.55));
        }
      } else {
        if (ease < 0.45) {
          setDisplayPct(prevInfo.progressPct * (1 - ease / 0.45));
        } else {
          setDisplayPct(100 - (100 - nextInfo.progressPct) * ((ease - 0.45) / 0.55));
        }
      }
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplayRating(Math.round(nextRating));
        setDisplayPct(nextInfo.progressPct);
        onComplete?.();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [prevRating, nextRating, durationMs, prevInfo.tier.id, nextInfo.tier.id, prevInfo.progressPct, nextInfo.progressPct, onComplete]);

  const activeInfo = getRankInfo(displayRating);
  const deltaColor = delta > 0 ? '#34d399' : delta < 0 ? '#f87171' : '#94a3b8';

  return (
    <div className="mf-rank-bar-wrap" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6, fontSize: 12 }}>
        <span style={{ color: activeInfo.tier.accent, fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
          {activeInfo.fullLabel}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong style={{ color: '#f1f5f9', fontVariantNumeric: 'tabular-nums' }}>{displayRating} RP</strong>
          {showDelta && delta !== 0 && (
            <span style={{ color: deltaColor, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
              {delta > 0 ? `+${delta}` : delta}
            </span>
          )}
        </span>
      </div>
      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: 'rgba(15, 23, 38, 0.9)',
          border: '1px solid rgba(148, 163, 184, 0.25)',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${Math.max(2, Math.min(100, displayPct))}%`,
            borderRadius: 999,
            background: `linear-gradient(90deg, ${activeInfo.tier.metalPrimary}, ${activeInfo.tier.accent})`,
            boxShadow: `0 0 14px ${activeInfo.tier.glow}`,
            transition: 'background 0.25s ease'
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10.5, color: 'var(--mf-text-muted)' }}>
        <span>{activeInfo.tierMin}</span>
        <span>
          {activeInfo.nextTier
            ? `${activeInfo.ratingToNext} RP to ${activeInfo.nextTier.name}`
            : 'Apex Pinnacle Tier'}
        </span>
        <span>{activeInfo.nextTier ? activeInfo.nextTier.minRating : activeInfo.tierMax}</span>
      </div>
    </div>
  );
};

interface RankUpOverlayProps {
  prevInfo: RankInfo;
  nextInfo: RankInfo;
  onDismiss: () => void;
}

/**
 * Full-screen shatter-and-reveal Rank-Up cinematic:
 * 1. Dim backdrop + scale old badge
 * 2. Energy build-up + orbital sparks
 * 3. Old badge shatters into flying angular fragments
 * 4. Larger new badge emerges with glowing shockwave ring + RANK UP title
 */
export const RankUpOverlay: React.FC<RankUpOverlayProps> = ({ prevInfo, nextInfo, onDismiss }) => {
  const [phase, setPhase] = useState<'charge' | 'shatter' | 'reveal' | 'ready'>('charge');

  useEffect(() => {
    soundEngine.rankUp();
    const t1 = setTimeout(() => setPhase('shatter'), 900);
    const t2 = setTimeout(() => setPhase('reveal'), 1350);
    const t3 = setTimeout(() => setPhase('ready'), 2100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const shards = useMemo(
    () =>
      Array.from({ length: 14 }).map((_, i) => {
        const ang = (i / 14) * Math.PI * 2 + (i % 2) * 0.22;
        const dist = 120 + (i % 4) * 52;
        return {
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          rot: (i % 2 === 0 ? 1 : -1) * (140 + (i % 5) * 65),
          size: 16 + (i % 3) * 10
        };
      }),
    []
  );

  return (
    <div
      className="mf-rankup-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at center, rgba(16, 24, 42, 0.92), rgba(4, 7, 13, 0.97))',
        backdropFilter: 'blur(8px)',
        animation: 'mfFadeIn 0.25s ease'
      }}
      role="dialog"
      aria-label="Rank Up Celebration"
    >
      {/* Expanding shockwave ring */}
      {(phase === 'shatter' || phase === 'reveal' || phase === 'ready') && (
        <div
          style={{
            position: 'absolute',
            width: 240,
            height: 240,
            borderRadius: '50%',
            border: `3px solid ${nextInfo.tier.accent}`,
            boxShadow: `0 0 60px ${nextInfo.tier.glow}, inset 0 0 40px ${nextInfo.tier.glow}`,
            transform: phase === 'shatter' ? 'scale(0.55)' : 'scale(2.8)',
            opacity: phase === 'shatter' ? 0.95 : 0,
            transition: 'transform 0.9s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.9s ease',
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Badge stage */}
      <div style={{ position: 'relative', width: 220, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {/* Old badge scaling & shaking before shatter */}
        {(phase === 'charge' || phase === 'shatter') && (
          <div
            style={{
              position: 'absolute',
              transform: phase === 'charge' ? 'scale(1.18)' : 'scale(1.45)',
              opacity: phase === 'shatter' ? 0 : 1,
              filter: phase === 'charge' ? `drop-shadow(0 0 28px ${prevInfo.tier.accent})` : 'brightness(2.8)',
              transition: 'transform 0.85s ease, opacity 0.2s ease, filter 0.3s ease'
            }}
          >
            <RankBadge tierId={prevInfo.tier.id} division={prevInfo.division} size={138} />
          </div>
        )}

        {/* Flying shard burst */}
        {(phase === 'shatter' || phase === 'reveal') &&
          shards.map((s, idx) => (
            <div
              key={idx}
              style={{
                position: 'absolute',
                width: s.size,
                height: s.size * 0.72,
                clipPath: 'polygon(12% 0%, 100% 24%, 76% 100%, 0% 78%)',
                background: `linear-gradient(135deg, ${prevInfo.tier.accent}, ${nextInfo.tier.color})`,
                boxShadow: `0 0 12px ${nextInfo.tier.glow}`,
                transform: phase === 'reveal' ? `translate(${s.dx}px, ${s.dy}px) rotate(${s.rot}deg) scale(0.25)` : 'translate(0,0) rotate(0deg) scale(1)',
                opacity: phase === 'reveal' ? 0 : 1,
                transition: 'transform 0.65s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.65s ease',
                pointerEvents: 'none'
              }}
            />
          ))}

        {/* New larger badge reveal */}
        {(phase === 'reveal' || phase === 'ready') && (
          <div
            style={{
              transform: phase === 'ready' ? 'scale(1)' : 'scale(1.18)',
              opacity: 1,
              filter: `drop-shadow(0 0 42px ${nextInfo.tier.glow})`,
              transition: 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <RankBadge tierId={nextInfo.tier.id} division={nextInfo.division} size={172} />
          </div>
        )}
      </div>

      {/* Text announcement */}
      <div
        style={{
          textAlign: 'center',
          marginTop: 22,
          opacity: phase === 'reveal' || phase === 'ready' ? 1 : 0,
          transform: phase === 'reveal' || phase === 'ready' ? 'translateY(0)' : 'translateY(16px)',
          transition: 'opacity 0.45s ease, transform 0.45s ease'
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.32em', color: nextInfo.tier.accent, textTransform: 'uppercase' }}>
          RANK UP
        </div>
        <div style={{ fontSize: 42, fontWeight: 900, letterSpacing: '0.06em', color: '#f8fafc', textShadow: `0 0 28px ${nextInfo.tier.glow}`, marginTop: 4 }}>
          {nextInfo.fullLabel.toUpperCase()}
        </div>
        <div style={{ fontSize: 14, color: '#cbd5e1', marginTop: 6 }}>
          {prevInfo.fullLabel} ({prevInfo.rating} RP) → <strong style={{ color: nextInfo.tier.accent }}>{nextInfo.fullLabel} ({nextInfo.rating} RP)</strong>
        </div>
      </div>

      {phase === 'ready' && (
        <button
          className="mf-btn mf-btn-primary"
          onClick={onDismiss}
          style={{
            marginTop: 28,
            padding: '12px 34px',
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: '0.14em',
            borderColor: nextInfo.tier.accent
          }}
        >
          CONTINUE
        </button>
      )}
    </div>
  );
};
