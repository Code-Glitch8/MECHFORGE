import { ChevronRight, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundEngine } from '../game/audio';

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  selector?: string; // Optional CSS selector to spotlight & anchor near
  fallbackPos?: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right' | 'center-left';
  ctaLabel?: string;
}

interface TutorialOverlayProps {
  steps: TutorialStep[];
  stepIndex: number;
  phaseLabel: string;
  onNext: () => void;
  onSkip: () => void;
}

/**
 * Concise, light, skippable tooltip-bubble tour overlay with optional target spotlight ring.
 */
export function TutorialOverlay({ steps, stepIndex, phaseLabel, onNext, onSkip }: TutorialOverlayProps) {
  const step = steps[stepIndex];
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!step?.selector) {
      setRect(null);
      return;
    }
    const update = () => {
      const el = document.querySelector(step.selector!);
      if (el) setRect(el.getBoundingClientRect());
      else setRect(null);
    };
    update();
    const id = window.setInterval(update, 250);
    window.addEventListener('resize', update);
    return () => {
      clearInterval(id);
      window.removeEventListener('resize', update);
    };
  }, [step?.selector, stepIndex]);

  if (!step) return null;

  const isLast = stepIndex >= steps.length - 1;

  // Smart bubble positioning avoiding clipping off-screen
  const bubbleStyle: React.CSSProperties = {
    position: 'fixed',
    zIndex: 9996,
    width: 'min(340px, calc(100vw - 32px))',
    background: 'linear-gradient(155deg, rgba(16, 24, 38, 0.97), rgba(10, 15, 24, 0.97))',
    border: '1px solid rgba(251, 191, 36, 0.72)',
    borderTop: '3px solid #fbbf24',
    borderRadius: 10,
    padding: '14px 16px',
    boxShadow: '0 20px 54px rgba(0, 0, 0, 0.65), 0 0 28px rgba(251, 191, 36, 0.16)',
    pointerEvents: 'auto'
  };

  if (rect && rect.width > 0 && rect.height > 0) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const preferBelow = rect.bottom + 175 < vh;
    const top = preferBelow ? rect.bottom + 14 : Math.max(16, rect.top - 165);
    const left = Math.max(16, Math.min(vw - 356, rect.left + rect.width * 0.5 - 170));
    bubbleStyle.top = top;
    bubbleStyle.left = left;
  } else {
    const pos = step.fallbackPos ?? 'center';
    if (pos === 'top-left') { bubbleStyle.top = 74; bubbleStyle.left = 22; }
    else if (pos === 'top-right') { bubbleStyle.top = 74; bubbleStyle.right = 22; }
    else if (pos === 'bottom-left') { bubbleStyle.bottom = 110; bubbleStyle.left = 22; }
    else if (pos === 'bottom-right') { bubbleStyle.bottom = 110; bubbleStyle.right = 22; }
    else if (pos === 'bottom-center') { bubbleStyle.bottom = 128; bubbleStyle.left = '50%'; bubbleStyle.transform = 'translateX(-50%)'; }
    else if (pos === 'center-left') { bubbleStyle.top = '50%'; bubbleStyle.left = 24; bubbleStyle.transform = 'translateY(-50%)'; }
    else { bubbleStyle.top = '50%'; bubbleStyle.left = '50%'; bubbleStyle.transform = 'translate(-50%, -50%)'; }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9994, pointerEvents: 'none' }} role="dialog" aria-label="Beginner Tutorial">
      {/* Subtle non-blocking spotlight outline around active target */}
      {rect && rect.width > 0 && rect.height > 0 && (
        <div
          style={{
            position: 'fixed',
            top: Math.max(0, rect.top - 5),
            left: Math.max(0, rect.left - 5),
            width: rect.width + 10,
            height: rect.height + 10,
            borderRadius: 8,
            border: '2px solid #fbbf24',
            boxShadow: '0 0 0 9999px rgba(4, 7, 13, 0.42), 0 0 24px rgba(251, 191, 36, 0.5)',
            pointerEvents: 'none',
            zIndex: 9995,
            transition: 'all 0.22s ease'
          }}
        />
      )}

      {/* Light speech bubble card */}
      <div style={bubbleStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 800, letterSpacing: '0.16em', color: '#fbbf24', textTransform: 'uppercase' }}>
            <Sparkles size={12} /> {phaseLabel} • {stepIndex + 1}/{steps.length}
          </div>
          <button
            onClick={() => { soundEngine.click(); onSkip(); }}
            style={{
              background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700, padding: '2px 4px'
            }}
            title="Skip tutorial"
          >
            Skip <X size={13} />
          </button>
        </div>

        <div className="font-display" style={{ fontSize: 17, fontWeight: 800, color: '#f8fafc', marginBottom: 4 }}>
          {step.title}
        </div>
        <p style={{ fontSize: 12.5, lineHeight: 1.45, color: '#cbd5e1', margin: 0 }}>
          {step.body}
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {steps.map((s, idx) => (
              <span
                key={s.id}
                style={{
                  width: idx === stepIndex ? 16 : 6,
                  height: 5,
                  borderRadius: 999,
                  background: idx <= stepIndex ? '#fbbf24' : 'rgba(148,163,184,0.28)',
                  transition: 'all 0.2s ease'
                }}
              />
            ))}
          </div>
          <button
            className="mf-btn mf-btn-primary mf-btn-sm"
            onClick={() => { soundEngine.click(); onNext(); }}
            style={{ padding: '6px 14px', fontSize: 12, fontWeight: 800 }}
          >
            {step.ctaLabel ?? (isLast ? 'Continue' : 'Next')} <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
