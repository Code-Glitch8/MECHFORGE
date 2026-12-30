import { useEffect, useState } from 'react';
import { getCachedThumbnail, renderComponentThumbnail } from '../game/thumbnailRenderer';
import type { ComponentDef } from '../game/types';
import { Check, Eye, Lock, ShoppingCart, Sparkles } from 'lucide-react';

interface ComponentCardProps {
  def: ComponentDef;
  unlocked: boolean;
  equipped: boolean;
  recommended?: boolean;
  compatible?: boolean;
  onPreview: (def: ComponentDef) => void;
  onEquip?: (def: ComponentDef) => void;
  onBuy?: (def: ComponentDef) => void;
  credits?: number;
  compact?: boolean;
}

// Throttle thumbnail rendering cleanly across frames
const queue: (() => void)[] = [];
let pumping = false;
function scheduleThumb(componentId: string, cb: (url: string) => void) {
  const cached = getCachedThumbnail(componentId);
  if (cached) {
    cb(cached);
    return;
  }
  queue.push(() => cb(renderComponentThumbnail(componentId)));
  if (!pumping) {
    pumping = true;
    const pump = () => {
      const batch = queue.splice(0, 3);
      for (const fn of batch) fn();
      if (queue.length > 0) requestAnimationFrame(pump);
      else pumping = false;
    };
    requestAnimationFrame(pump);
  }
}

export function ComponentThumbnail({ componentId, name, height = 74 }: { componentId: string; name: string; height?: number }) {
  const [src, setSrc] = useState<string>(() => getCachedThumbnail(componentId) ?? '');

  useEffect(() => {
    let alive = true;
    scheduleThumb(componentId, (url) => {
      if (alive && url) setSrc(url);
    });
    return () => {
      alive = false;
    };
  }, [componentId]);

  return (
    <div
      style={{
        height,
        width: '100%',
        display: 'grid',
        placeItems: 'center',
        background: 'radial-gradient(circle at 50% 42%, rgba(44, 62, 84, 0.52) 0%, rgba(11, 16, 23, 0.94) 85%)',
        borderRadius: 3,
        border: '1px solid rgba(148, 168, 194, 0.14)',
        overflow: 'hidden',
        position: 'relative'
      }}
    >
      {src ? (
        <img src={src} alt={name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      ) : (
        <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid rgba(56,168,216,0.45)', borderTopColor: '#e69d1e' }} />
      )}
    </div>
  );
}

export function ComponentCard({
  def,
  unlocked,
  equipped,
  recommended = false,
  compatible = true,
  onPreview,
  onEquip,
  onBuy,
  credits = 0,
  compact = false
}: ComponentCardProps) {
  const canAfford = credits >= def.price;

  return (
    <div
      className="mf-surface"
      style={{
        padding: compact ? 8 : 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        borderColor: equipped
          ? 'rgba(230, 157, 30, 0.65)'
          : recommended
          ? 'rgba(56, 168, 216, 0.5)'
          : 'var(--border-subtle)',
        boxShadow: equipped ? 'inset 0 0 0 1px rgba(230,157,30,0.35)' : undefined
      }}
    >
      <div style={{ position: 'relative' }}>
        <ComponentThumbnail componentId={def.id} name={def.name} height={compact ? 68 : 88} />
        <span
          className={`mf-badge mf-rarity-${def.rarity}`}
          style={{ position: 'absolute', top: 5, left: 5 }}
        >
          {def.rarity}
        </span>
        {recommended && !equipped && (
          <span
            className="mf-badge"
            style={{
              position: 'absolute',
              top: 5,
              right: 5,
              background: 'rgba(12, 34, 48, 0.92)',
              borderColor: 'rgba(56, 168, 216, 0.55)',
              color: '#8cd8f5'
            }}
          >
            <Sparkles size={10} /> FIT
          </span>
        )}
        {equipped && (
          <span
            className="mf-badge mf-tag-ok"
            style={{ position: 'absolute', top: 5, right: 5, background: 'rgba(12, 32, 24, 0.94)' }}
          >
            <Check size={10} /> ON
          </span>
        )}
      </div>

      <div>
        <div className="font-display" style={{ fontSize: compact ? 13 : 14, fontWeight: 700, letterSpacing: '0.04em', color: 'var(--text-primary)' }}>
          {def.name}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{def.typeLabel}</div>
      </div>

      {!compact && (
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.38 }}>{def.description}</p>
      )}

      {/* Weight / Energy / Core metrics */}
      <div
        className="font-mono"
        style={{
          display: 'flex',
          gap: 10,
          fontSize: 11,
          color: 'var(--text-secondary)',
          borderTop: '1px solid var(--border-subtle)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '4px 0'
        }}
      >
        <span>{def.weight}t</span>
        <span style={{ color: def.energyOutput ? '#f2c057' : '#7ac6f0' }}>
          {def.energyOutput ? `+${def.energyOutput} MW` : `${def.energyCost} MW`}
        </span>
        {def.damage ? <span style={{ color: '#f2956b' }}>{def.damage} DMG</span> : null}
        {def.shieldStrength ? <span style={{ color: '#6bc6ea' }}>{def.shieldStrength} SHD</span> : null}
        {def.speed ? <span style={{ color: '#67d9a3' }}>{def.speed} SPD</span> : null}
      </div>

      {/* Simple Pros/Cons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11 }}>
        {def.pros[0] && <div style={{ color: '#6fd3a2' }}>+ {def.pros[0]}</div>}
        {def.cons[0] && <div style={{ color: '#e3908d' }}>− {def.cons[0]}</div>}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
        <button className="mf-btn mf-btn-sm" style={{ flex: '0 0 auto' }} onClick={() => onPreview(def)} title="Preview 3D model">
          <Eye size={13} />
        </button>
        {unlocked ? (
          onEquip && (
            <button
              className={`mf-btn mf-btn-sm ${equipped ? '' : 'mf-btn-primary'}`}
              style={{ flex: 1 }}
              onClick={() => onEquip(def)}
              disabled={!compatible}
            >
              {equipped ? 'Equipped' : 'Equip'}
            </button>
          )
        ) : (
          onBuy && (
            <button
              className={`mf-btn mf-btn-sm ${canAfford ? 'mf-btn-cyan' : ''}`}
              style={{ flex: 1 }}
              onClick={() => onBuy(def)}
              disabled={!canAfford}
            >
              {canAfford ? <ShoppingCart size={12} /> : <Lock size={12} />}
              {def.price} CR
            </button>
          )
        )}
      </div>
    </div>
  );
}
