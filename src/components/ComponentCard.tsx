import { useEffect, useState } from 'react';
import { getCachedThumbnail, renderComponentThumbnail, subscribeThumbnailsRefresh } from '../game/thumbnailRenderer';
import type { ComponentCategory, ComponentDef } from '../game/types';
import { Check, Cpu, Eye, Lock, Radar, Shield, ShoppingCart, Sparkles, Swords, Wrench, Zap, Footprints, Box } from 'lucide-react';

export const CATEGORY_META: Record<ComponentCategory, { color: string; bg: string; label: string; icon: typeof Box }> = {
  chassis: { color: '#78b8ff', bg: 'rgba(66, 135, 245, 0.14)', label: 'Chassis', icon: Box },
  movement: { color: '#4fe0a0', bg: 'rgba(56, 200, 140, 0.14)', label: 'Movement', icon: Footprints },
  weapon: { color: '#ff9640', bg: 'rgba(255, 132, 48, 0.14)', label: 'Weapon', icon: Swords },
  defence: { color: '#4fd0ff', bg: 'rgba(56, 189, 248, 0.14)', label: 'Defence', icon: Shield },
  sensor: { color: '#6be8d4', bg: 'rgba(72, 210, 190, 0.14)', label: 'Sensor', icon: Radar },
  utility: { color: '#f5c842', bg: 'rgba(245, 200, 66, 0.14)', label: 'Utility', icon: Wrench },
  special: { color: '#c48eff', bg: 'rgba(180, 118, 255, 0.14)', label: 'Special', icon: Zap },
  enhancement: { color: '#ff8ab0', bg: 'rgba(255, 118, 164, 0.14)', label: 'Module', icon: Cpu }
};

interface ComponentCardProps {
  def: ComponentDef;
  unlocked: boolean;
  equipped: boolean;
  selected?: boolean;
  recommended?: boolean;
  compatible?: boolean;
  onSelect?: (def: ComponentDef) => void;
  onPreview: (def: ComponentDef) => void;
  onEquip?: (def: ComponentDef) => void;
  onBuy?: (def: ComponentDef) => void;
  credits?: number;
  compact?: boolean;
}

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

export function ComponentThumbnail({ componentId, name, category, height = 74 }: { componentId: string; name: string; category?: ComponentCategory; height?: number }) {
  const [src, setSrc] = useState<string>(() => getCachedThumbnail(componentId) ?? '');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => subscribeThumbnailsRefresh(() => setRefreshTick((n) => n + 1)), []);

  useEffect(() => {
    let alive = true;
    scheduleThumb(componentId, (url) => {
      if (alive && url) setSrc(url);
    });
    return () => {
      alive = false;
    };
  }, [componentId, refreshTick]);

  const catCol = category ? CATEGORY_META[category].color : '#58b4e0';

  return (
    <div
      style={{
        height,
        width: '100%',
        display: 'grid',
        placeItems: 'center',
        background: `radial-gradient(circle at 50% 44%, ${catCol}2e 0%, rgba(28, 40, 56, 0.92) 70%, rgba(16, 23, 34, 0.96) 100%)`,
        borderRadius: 4,
        border: `1px solid ${catCol}38`,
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
  selected = false,
  recommended = false,
  compatible = true,
  onSelect,
  onPreview,
  onEquip,
  onBuy,
  credits = 0,
  compact = false
}: ComponentCardProps) {
  const canAfford = credits >= def.price;
  const meta = CATEGORY_META[def.category];
  const CatIcon = meta.icon;

  return (
    <div
      className="mf-surface"
      onClick={() => onSelect?.(def)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(def);
        }
      }}
      style={{
        padding: compact ? 8 : 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        cursor: onSelect ? 'pointer' : 'default',
        borderLeft: `3px solid ${selected ? '#38e8ff' : meta.color}`,
        borderColor: selected
          ? '#38e8ff'
          : equipped
          ? 'rgba(230, 157, 30, 0.72)'
          : recommended
          ? 'rgba(56, 189, 248, 0.55)'
          : 'var(--border-subtle)',
        boxShadow: selected
          ? '0 0 0 1px rgba(56,232,255,0.5), 0 6px 18px rgba(56,232,255,0.12)'
          : equipped
          ? 'inset 0 0 0 1px rgba(230,157,30,0.32)'
          : undefined,
        transition: 'border-color 140ms ease, box-shadow 140ms ease'
      }}
    >
      <div style={{ position: 'relative' }}>
        <ComponentThumbnail componentId={def.id} name={def.name} category={def.category} height={compact ? 70 : 92} />
        <span
          className={`mf-badge mf-rarity-${def.rarity}`}
          style={{ position: 'absolute', top: 4, left: 4 }}
        >
          {def.rarity}
        </span>
        {selected ? (
          <span
            className="mf-badge"
            style={{
              position: 'absolute',
              top: 4,
              right: 4,
              background: 'rgba(10, 44, 58, 0.94)',
              borderColor: 'rgba(56, 232, 255, 0.75)',
              color: '#7ef0ff'
            }}
          >
            <Eye size={10} /> GHOST
          </span>
        ) : equipped ? (
          <span
            className="mf-badge mf-tag-ok"
            style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(12, 36, 28, 0.94)' }}
          >
            <Check size={10} /> ON
          </span>
        ) : recommended ? (
          <span
            className="mf-badge"
            style={{
              position: 'absolute',
              top: 4,
              right: 4,
              background: 'rgba(12, 36, 54, 0.94)',
              borderColor: 'rgba(56, 189, 248, 0.6)',
              color: '#8cd8f5'
            }}
          >
            <Sparkles size={10} /> FIT
          </span>
        ) : !compatible ? (
          <span
            className="mf-badge mf-tag-danger"
            style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(46, 16, 16, 0.94)' }}
          >
            NO FIT
          </span>
        ) : null}
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <CatIcon size={12} color={meta.color} style={{ flexShrink: 0 }} />
          <div className="font-display" style={{ fontSize: compact ? 12.5 : 14, fontWeight: 700, letterSpacing: '0.03em', color: 'var(--text-primary)', lineHeight: 1.15 }}>
            {def.name}
          </div>
        </div>
        <div style={{ fontSize: 10.5, color: meta.color, opacity: 0.9, marginTop: 1 }}>{def.typeLabel}</div>
      </div>

      {!compact && (
        <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.35 }}>{def.description}</p>
      )}

      {/* Key metrics */}
      <div
        className="font-mono"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '4px 8px',
          fontSize: 10.5,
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
        {def.damage ? <span style={{ color: '#ff9c66' }}>{def.damage} DMG</span> : null}
        {def.shieldStrength ? <span style={{ color: '#6bc6ea' }}>{def.shieldStrength} SHD</span> : null}
        {def.speed ? <span style={{ color: '#67d9a3' }}>{def.speed} SPD</span> : null}
        {def.coolingCapacity ? <span style={{ color: '#7be8ff' }}>+{def.coolingCapacity} COOL</span> : null}
      </div>

      {/* Clear 1-line pros/cons */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 1, fontSize: 10.5 }}>
        {def.pros[0] && <div style={{ color: '#6fd3a2' }}>+ {def.pros[0]}</div>}
        {def.cons[0] && <div style={{ color: '#f09592' }}>− {def.cons[0]}</div>}
      </div>

      {/* Actions — stopPropagation so clicking Equip/Buy/Inspect doesn't toggle selection awkwardly */}
      <div style={{ display: 'flex', gap: 5, marginTop: 'auto' }}>
        <button
          className="mf-btn mf-btn-sm"
          style={{ flex: '0 0 auto', padding: '5px 8px' }}
          onClick={(e) => { e.stopPropagation(); onPreview(def); }}
          title="Inspect 3D model up close"
        >
          <Eye size={12} />
        </button>
        {unlocked ? (
          onEquip && (
            <button
              className={`mf-btn mf-btn-sm ${equipped ? '' : 'mf-btn-primary'}`}
              style={{ flex: 1 }}
              onClick={(e) => { e.stopPropagation(); onEquip(def); }}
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
              onClick={(e) => { e.stopPropagation(); onBuy(def); }}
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
