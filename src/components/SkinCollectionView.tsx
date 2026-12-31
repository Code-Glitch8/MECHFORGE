import { useMemo, useState } from 'react';
import { CATEGORIES, getComponent } from '../game/catalog';
import { COSMETIC_RARITY_META, COSMETIC_RARITY_ORDER, SKINS } from '../game/skins';
import type { ComponentCategory, CosmeticRarity, PlayerProfile, RobotDesign, SkinDef } from '../game/types';
import { Lock, Palette, Search, ShoppingCart, Sparkles, X } from 'lucide-react';
import { RobotViewport } from './RobotViewport';
import { SkinCard } from './SkinPreview';

export function SkinCollectionView({
  profile,
  activeRobot,
  onBuySkin,
  onEquipSkin
}: {
  profile: PlayerProfile;
  activeRobot: RobotDesign;
  onBuySkin: (skin: SkinDef) => void;
  onEquipSkin: (skin: SkinDef) => void;
}) {
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<CosmeticRarity | 'all'>('all');
  const [catFilter, setCatFilter] = useState<ComponentCategory | 'all'>('all');
  const [ownFilter, setOwnFilter] = useState<'all' | 'owned' | 'locked'>('all');
  const [previewSkin, setPreviewSkin] = useState<SkinDef | null>(null);
  const [limit, setLimit] = useState(60);

  const ownedSet = useMemo(() => new Set(profile.unlockedSkinIds ?? []), [profile.unlockedSkinIds]);
  const equippedSkinIds = useMemo(() => new Set(Object.values(activeRobot.partSkinIds ?? {})), [activeRobot.partSkinIds]);
  const equippedCompIds = useMemo(() => new Set(activeRobot.parts.map((p) => p.componentId)), [activeRobot.parts]);

  const nonDefaultOwned = useMemo(
    () => SKINS.filter((s) => !s.isDefault && ownedSet.has(s.id)).length,
    [ownedSet]
  );
  const nonDefaultTotal = useMemo(() => SKINS.filter((s) => !s.isDefault).length, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKINS.filter((s) => {
      if (rarityFilter !== 'all' && s.rarity !== rarityFilter) return false;
      const comp = getComponent(s.componentId);
      if (catFilter !== 'all' && comp.category !== catFilter) return false;
      const isOwned = ownedSet.has(s.id) || Boolean(s.isDefault);
      if (ownFilter === 'owned' && !isOwned) return false;
      if (ownFilter === 'locked' && isOwned) return false;
      if (q && !`${s.name} ${comp.name} ${s.materialFamily} ${s.pattern}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      const aDef = a.isDefault ? 1 : 0;
      const bDef = b.isDefault ? 1 : 0;
      if (aDef !== bDef) return aDef - bDef;
      return COSMETIC_RARITY_META[b.rarity].tierOrder - COSMETIC_RARITY_META[a.rarity].tierOrder;
    });
  }, [search, rarityFilter, catFilter, ownFilter, ownedSet]);

  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateColumns: '256px 1fr', overflow: 'hidden' }}>
      <aside style={{ background: 'rgba(15,22,33,0.97)', borderRight: '1px solid var(--border-subtle)', padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <Palette size={18} color="#c084fc" />
            <h1 className="font-display" style={{ fontSize: 19, fontWeight: 700, letterSpacing: '0.08em' }}>SKIN VAULT</h1>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {nonDefaultOwned} / {nonDefaultTotal} Collectible Skins Unlocked
          </div>
          <div className="mf-bar-track" style={{ marginTop: 6, height: 6 }}>
            <div className="mf-bar-fill" style={{ width: `${(nonDefaultOwned / Math.max(1, nonDefaultTotal)) * 100}%`, background: 'linear-gradient(90deg,#38bdf8,#c084fc,#ff6ec7)' }} />
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Search Skins</div>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--text-muted)' }} />
            <input className="mf-input" style={{ paddingLeft: 30 }} value={search} onChange={(e) => { setSearch(e.target.value); setLimit(60); }} placeholder="Gold, carbon, prism..." />
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Cosmetic Rarity</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <button className={`mf-btn mf-btn-sm ${rarityFilter === 'all' ? 'mf-btn-primary' : ''}`} onClick={() => setRarityFilter('all')}>
              All Rarities ({SKINS.length})
            </button>
            {COSMETIC_RARITY_ORDER.map((r) => {
              const meta = COSMETIC_RARITY_META[r];
              const count = SKINS.filter((s) => s.rarity === r).length;
              return (
                <button
                  key={r}
                  className="mf-btn mf-btn-sm"
                  style={{
                    justifyContent: 'space-between',
                    borderColor: rarityFilter === r ? meta.color : 'var(--border-subtle)',
                    background: rarityFilter === r ? meta.bg : undefined,
                    color: rarityFilter === r ? meta.color : 'var(--text-secondary)'
                  }}
                  onClick={() => { setRarityFilter(r); setLimit(60); }}
                >
                  <span>{meta.label}</span>
                  <span className="font-mono" style={{ fontSize: 10 }}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Component Category</div>
          <select className="mf-select" value={catFilter} onChange={(e) => { setCatFilter(e.target.value as ComponentCategory | 'all'); setLimit(60); }}>
            <option value="all">All 8 Categories</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Status</div>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['all', 'owned', 'locked'] as const).map((st) => (
              <button key={st} className={`mf-btn mf-btn-sm ${ownFilter === st ? 'mf-btn-cyan' : ''}`} style={{ flex: 1 }} onClick={() => { setOwnFilter(st); setLimit(60); }}>
                {st}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <div style={{ overflowY: 'auto', padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Showing <b style={{ color: 'var(--text-primary)' }}>{Math.min(limit, filtered.length)}</b> of {filtered.length} skins • Cosmetics never affect combat stats
          </div>
          <div className="mf-stat-chip" style={{ color: '#f2c057' }}>BALANCE: {profile.credits} CR</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 11 }}>
          {filtered.slice(0, limit).map((skin) => (
            <SkinCard
              key={skin.id}
              skin={skin}
              owned={ownedSet.has(skin.id) || Boolean(skin.isDefault)}
              equipped={equippedSkinIds.has(skin.id)}
              compatibleWithActive={equippedCompIds.has(skin.componentId)}
              credits={profile.credits}
              onPreview={setPreviewSkin}
              onBuy={onBuySkin}
              onEquip={onEquipSkin}
            />
          ))}
        </div>

        {filtered.length > limit && (
          <div style={{ textAlign: 'center', marginTop: 18 }}>
            <button className="mf-btn mf-btn-cyan" onClick={() => setLimit((n) => n + 60)}>
              Load More ({filtered.length - limit} remaining)
            </button>
          </div>
        )}
      </div>

      {/* 3D Skin Inspect Modal */}
      {previewSkin && (() => {
        const meta = COSMETIC_RARITY_META[previewSkin.rarity];
        const comp = getComponent(previewSkin.componentId);
        const isOwned = ownedSet.has(previewSkin.id) || Boolean(previewSkin.isDefault);
        const isEq = equippedSkinIds.has(previewSkin.id);
        const canEquip = equippedCompIds.has(previewSkin.componentId);
        return (
          <div className="mf-modal-backdrop" onClick={() => setPreviewSkin(null)}>
            <div className="mf-modal" style={{ maxWidth: 700, borderTop: `3px solid ${meta.color}` }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <div>
                  <span className="mf-badge" style={{ color: meta.color, borderColor: meta.border, background: meta.bg }}>
                    {previewSkin.rarity === 'mythical' && <Sparkles size={10} />}
                    {meta.label} COSMETIC
                  </span>
                  <h2 className="font-display" style={{ fontSize: 24, fontWeight: 700, color: meta.color, marginTop: 4 }}>{previewSkin.name}</h2>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Fits: <b>{comp.name}</b> • {previewSkin.materialFamily.replace(/_/g, ' ')} • {previewSkin.pattern}
                  </div>
                </div>
                <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setPreviewSkin(null)}><X size={16} /></button>
              </div>
              <div style={{ height: 290, borderRadius: 6, overflow: 'hidden', border: `1px solid ${meta.border}`, marginBottom: 12 }}>
                <RobotViewport previewComponentId={previewSkin.componentId} previewSkinId={previewSkin.id} showHangar={false} cameraPreset="inspect" autoRotate />
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{previewSkin.description}</p>
              <div className="mf-surface" style={{ padding: '8px 12px', display: 'flex', gap: 16, fontSize: 11, marginBottom: 14, flexWrap: 'wrap' }}>
                <span>Metalness: <b className="font-mono">{Math.round(previewSkin.metalness * 100)}%</b></span>
                <span>Roughness: <b className="font-mono">{Math.round(previewSkin.roughness * 100)}%</b></span>
                <span>Clearcoat: <b className="font-mono">{Math.round(previewSkin.clearcoat * 100)}%</b></span>
                <span style={{ color: '#4fe0a0' }}>Zero Combat Stat Effect</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="mf-btn" onClick={() => setPreviewSkin(null)}>Close</button>
                {isOwned ? (
                  <button
                    className="mf-btn mf-btn-primary"
                    disabled={isEq || !canEquip}
                    onClick={() => { onEquipSkin(previewSkin); setPreviewSkin(null); }}
                  >
                    {isEq ? 'Equipped' : canEquip ? `Equip on ${activeRobot.name}` : `Equip ${comp.name} First`}
                  </button>
                ) : (
                  <button
                    className="mf-btn mf-btn-cyan"
                    disabled={profile.credits < previewSkin.price}
                    onClick={() => { onBuySkin(previewSkin); setPreviewSkin(null); }}
                  >
                    {profile.credits >= previewSkin.price ? <ShoppingCart size={13} /> : <Lock size={13} />}
                    Purchase ({previewSkin.price} CR)
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
