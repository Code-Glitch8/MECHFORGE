import { useEffect, useState } from 'react';
import { getComponent } from '../game/catalog';
import { COSMETIC_RARITY_META } from '../game/skins';
import { getCachedSkinThumbnail, renderSkinThumbnail, subscribeThumbnailsRefresh } from '../game/thumbnailRenderer';
import type { SkinDef } from '../game/types';
import { Check, Eye, Lock, Package, Sparkles } from 'lucide-react';

const skinQueue: (() => void)[] = [];
let skinPumping = false;

function scheduleSkinThumb(skinId: string, cb: (url: string) => void) {
  const cached = getCachedSkinThumbnail(skinId);
  if (cached) {
    cb(cached);
    return;
  }
  skinQueue.push(() => cb(renderSkinThumbnail(skinId)));
  if (!skinPumping) {
    skinPumping = true;
    const pump = () => {
      const batch = skinQueue.splice(0, 3);
      for (const fn of batch) fn();
      if (skinQueue.length > 0) requestAnimationFrame(pump);
      else skinPumping = false;
    };
    requestAnimationFrame(pump);
  }
}

export function SkinThumbnail({
  skin,
  height = 92
}: {
  skin: SkinDef;
  height?: number;
}) {
  const [src, setSrc] = useState<string>(() => getCachedSkinThumbnail(skin.id) ?? '');
  const [tick, setTick] = useState(0);

  useEffect(() => subscribeThumbnailsRefresh(() => setTick((n) => n + 1)), []);

  useEffect(() => {
    let alive = true;
    scheduleSkinThumb(skin.id, (url) => {
      if (alive && url) setSrc(url);
    });
    return () => { alive = false; };
  }, [skin.id, tick]);

  const meta = COSMETIC_RARITY_META[skin.rarity];

  return (
    <div
      style={{
        height,
        width: '100%',
        position: 'relative',
        borderRadius: 5,
        overflow: 'hidden',
        border: `1px solid ${meta.border}`,
        background: skin.rarity === 'mythical'
          ? 'radial-gradient(circle at 50% 45%, rgba(255,94,196,0.34) 0%, rgba(44,28,72,0.92) 55%, rgba(14,20,30,0.98) 100%)'
          : `radial-gradient(circle at 50% 45%, ${meta.glow} 0%, rgba(22,31,45,0.94) 68%, rgba(12,18,28,0.98) 100%)`,
        display: 'grid',
        placeItems: 'center'
      }}
    >
      {src ? (
        <img src={src} alt={skin.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      ) : (
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 6,
            background: `linear-gradient(135deg, ${skin.primaryColor}, ${skin.secondaryColor})`,
            border: `2px solid ${skin.accentColor}`
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          bottom: 4,
          right: 4,
          display: 'flex',
          gap: 2
        }}
      >
        {[skin.primaryColor, skin.secondaryColor, skin.accentColor].map((hex, i) => (
          <span
            key={i}
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: hex,
              border: '1px solid rgba(255,255,255,0.45)'
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function SkinCard({
  skin,
  owned,
  equipped,
  compatibleWithActive,
  credits: _credits = 0,
  compact = false,
  onPreview,
  onBuy: _onBuy,
  onEquip,
  onOpenCases
}: {
  skin: SkinDef;
  owned: boolean;
  equipped: boolean;
  compatibleWithActive?: boolean;
  credits?: number;
  compact?: boolean;
  onPreview: (skin: SkinDef) => void;
  onBuy?: (skin: SkinDef) => void;
  onEquip?: (skin: SkinDef) => void;
  onOpenCases?: () => void;
}) {
  const meta = COSMETIC_RARITY_META[skin.rarity];
  const comp = getComponent(skin.componentId);

  return (
    <div
      className={`mf-skin-card mf-skin-rarity-${skin.rarity}`}
      onClick={() => onPreview(skin)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPreview(skin);
        }
      }}
      style={{
        padding: compact ? 8 : 10,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        borderRadius: 6,
        cursor: 'pointer',
        border: `1px solid ${equipped ? '#ffb83d' : meta.border}`,
        background: 'linear-gradient(180deg, rgba(26,35,50,0.94) 0%, rgba(15,21,31,0.96) 100%)',
        boxShadow: equipped
          ? '0 0 0 1px rgba(255,184,61,0.55), 0 6px 20px rgba(255,184,61,0.16)'
          : skin.rarity === 'mythical'
          ? '0 0 16px rgba(255,110,199,0.22)'
          : skin.rarity === 'legendary'
          ? '0 0 14px rgba(251,191,36,0.16)'
          : undefined
      }}
    >
      <div style={{ position: 'relative' }}>
        <SkinThumbnail skin={skin} height={compact ? 68 : 96} />
        <span
          className="mf-badge"
          style={{
            position: 'absolute',
            top: 4,
            left: 4,
            color: skin.rarity === 'mythical' ? '#fff' : meta.color,
            background: skin.rarity === 'mythical'
              ? 'linear-gradient(90deg, rgba(219,39,119,0.92), rgba(14,165,233,0.92))'
              : 'rgba(10,14,22,0.88)',
            borderColor: meta.border
          }}
        >
          {skin.rarity === 'mythical' && <Sparkles size={9} />}
          {meta.shortLabel}
        </span>
        {equipped ? (
          <span className="mf-badge mf-tag-ok" style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(12,38,28,0.94)' }}>
            <Check size={9} /> ON
          </span>
        ) : owned ? (
          <span className="mf-badge" style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(18,32,48,0.92)', color: '#8cd8f5', borderColor: 'rgba(56,189,248,0.45)' }}>
            OWNED
          </span>
        ) : null}
      </div>

      <div>
        <div className="font-display" style={{ fontSize: compact ? 12 : 13.5, fontWeight: 700, color: meta.color, lineHeight: 1.15 }}>
          {skin.name}
        </div>
        <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {comp.name}
        </div>
        {!compact && (
          <div style={{ fontSize: 9.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginTop: 2 }}>
            {skin.materialFamily.replace(/_/g, ' ')} • {skin.pattern}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 5, marginTop: 'auto' }}>
        <button
          className="mf-btn mf-btn-sm"
          style={{ padding: '4px 7px' }}
          onClick={(e) => { e.stopPropagation(); onPreview(skin); }}
          title="Inspect 3D skin"
        >
          <Eye size={11} />
        </button>
        {owned ? (
          onEquip ? (
            <button
              className={`mf-btn mf-btn-sm ${equipped ? '' : 'mf-btn-primary'}`}
              style={{ flex: 1 }}
              disabled={equipped || compatibleWithActive === false}
              onClick={(e) => { e.stopPropagation(); onEquip(skin); }}
            >
              {equipped ? 'Equipped' : compatibleWithActive === false ? 'Part Off' : 'Equip'}
            </button>
          ) : null
        ) : onOpenCases ? (
          <button
            className="mf-btn mf-btn-sm mf-btn-cyan"
            style={{ flex: 1 }}
            onClick={(e) => { e.stopPropagation(); onOpenCases(); }}
          >
            <Package size={11} />
            Roll in Cases
          </button>
        ) : (
          <span
            className="mf-badge"
            style={{ flex: 1, justifyContent: 'center', fontSize: 9.5, color: 'var(--text-muted)', borderColor: 'var(--border-subtle)' }}
          >
            <Lock size={10} /> CASE DROP
          </span>
        )}
      </div>
    </div>
  );
}
