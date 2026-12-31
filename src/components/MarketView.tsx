import { useMemo, useState } from 'react';
import { CATEGORIES, COMPONENTS, getComponent } from '../game/catalog';
import { isPartCompatible } from '../game/stats';
import type { ComponentCategory, ComponentDef, PlayerProfile, Rarity, RobotDesign } from '../game/types';
import { Eye, Lock, Search, ShoppingBag, ShoppingCart, X } from 'lucide-react';
import { CATEGORY_META, ComponentCard } from './ComponentCard';
import { RobotViewport } from './RobotViewport';

interface MarketViewProps {
  profile: PlayerProfile;
  activeRobot: RobotDesign;
  onBuyComponent: (def: ComponentDef) => void;
  onEquipComponent: (def: ComponentDef) => void;
}

export function MarketView({ profile, activeRobot, onBuyComponent, onEquipComponent }: MarketViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ComponentCategory | 'all'>('all');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [unlockFilter, setUnlockFilter] = useState<'all' | 'locked' | 'owned'>('all');
  const [maxPrice, setMaxPrice] = useState(2000);
  const [maxWeight, setMaxWeight] = useState(120);
  const [maxEnergy, setMaxEnergy] = useState(40);
  const [onlyCompatible, setOnlyCompatible] = useState(false);
  const [selectedGhostDef, setSelectedGhostDef] = useState<ComponentDef | null>(null);
  const [weaponSlot, setWeaponSlot] = useState<'primary' | 'secondary'>('primary');
  const [previewDef, setPreviewDef] = useState<ComponentDef | null>(null);

  const unlockedSet = useMemo(() => new Set(profile.unlockedParts), [profile.unlockedParts]);
  const equippedSet = useMemo(() => new Set(activeRobot.parts.map((p) => p.componentId)), [activeRobot.parts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMPONENTS.filter((c) => {
      if (category !== 'all' && c.category !== category) return false;
      if (rarity !== 'all' && c.rarity !== rarity) return false;
      if (unlockFilter === 'locked' && unlockedSet.has(c.id)) return false;
      if (unlockFilter === 'owned' && !unlockedSet.has(c.id)) return false;
      if (c.price > maxPrice) return false;
      if (c.weight > maxWeight) return false;
      if (c.energyCost > maxEnergy) return false;
      if (onlyCompatible && !isPartCompatible(c, activeRobot).ok) return false;
      if (q && !`${c.name} ${c.description} ${c.typeLabel} ${c.capabilities.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, category, rarity, unlockFilter, maxPrice, maxWeight, maxEnergy, onlyCompatible, unlockedSet, activeRobot]);

  const ghostCompat = selectedGhostDef ? isPartCompatible(selectedGhostDef, activeRobot) : { ok: true };
  const ghostMountId = selectedGhostDef
    ? selectedGhostDef.category === 'chassis' ? 'core'
      : selectedGhostDef.category === 'weapon' ? weaponSlot
      : selectedGhostDef.category
    : null;
  const ghostReplacingPart = selectedGhostDef && ghostMountId
    ? (() => {
        const hit = activeRobot.parts.find((p) => p.mountId === ghostMountId);
        return hit && hit.componentId !== selectedGhostDef.id ? getComponent(hit.componentId) : null;
      })()
    : null;

  return (
    <div
      style={{
        height: '100%',
        display: 'grid',
        gridTemplateColumns: selectedGhostDef ? '240px 1fr 330px' : '250px 1fr',
        overflow: 'hidden'
      }}
    >
      <aside style={{ background: 'rgba(18,26,38,0.96)', borderRight: '1px solid var(--border-subtle)', padding: 14, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <ShoppingBag size={18} color="#f5a623" />
            <h1 className="font-display" style={{ fontSize: 19, fontWeight: 700, letterSpacing: '0.08em' }}>PARTS MARKET</h1>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {profile.unlockedParts.length} / {COMPONENTS.length} Components Unlocked
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
            Earned through gameplay credits only. No loot boxes or paid advantages.
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Search Catalog</div>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--text-muted)' }} />
            <input className="mf-input" style={{ paddingLeft: 30 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Beam, cryo, radar..." />
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Category</div>
          <select className="mf-select" value={category} onChange={(e) => setCategory(e.target.value as ComponentCategory | 'all')}>
            <option value="all">All 8 Categories ({COMPONENTS.length})</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label} ({c.count})</option>
            ))}
          </select>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Rarity</div>
          <select className="mf-select" value={rarity} onChange={(e) => setRarity(e.target.value as Rarity | 'all')}>
            <option value="all">All Rarities</option>
            <option value="common">Common</option>
            <option value="uncommon">Uncommon</option>
            <option value="rare">Rare</option>
            <option value="epic">Epic</option>
            <option value="legendary">Legendary</option>
          </select>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 5 }}>Unlock Status</div>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['all', 'locked', 'owned'] as const).map((s) => (
              <button key={s} className={`mf-btn mf-btn-sm ${unlockFilter === s ? 'mf-btn-primary' : ''}`} style={{ flex: 1 }} onClick={() => setUnlockFilter(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
            <span className="mf-section-label">Max Price</span>
            <span className="font-mono">{maxPrice} CR</span>
          </div>
          <input type="range" className="mf-range" min={0} max={2000} step={100} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
            <span className="mf-section-label">Max Weight</span>
            <span className="font-mono">{maxWeight}t</span>
          </div>
          <input type="range" className="mf-range" min={3} max={120} step={5} value={maxWeight} onChange={(e) => setMaxWeight(Number(e.target.value))} />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
            <span className="mf-section-label">Max Energy Drain</span>
            <span className="font-mono">{maxEnergy} MW</span>
          </div>
          <input type="range" className="mf-range" min={0} max={40} step={2} value={maxEnergy} onChange={(e) => setMaxEnergy(Number(e.target.value))} />
        </div>

        <label style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input type="checkbox" checked={onlyCompatible} onChange={(e) => setOnlyCompatible(e.target.checked)} />
          Compatible with {activeRobot.name}
        </label>

        <button className="mf-btn mf-btn-sm" onClick={() => { setSearch(''); setCategory('all'); setRarity('all'); setUnlockFilter('all'); setMaxPrice(2000); setMaxWeight(120); setMaxEnergy(40); setOnlyCompatible(false); }}>
          Reset Filters
        </button>
      </aside>

      <div style={{ overflowY: 'auto', padding: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Showing <b style={{ color: 'var(--text-primary)' }}>{filtered.length}</b> of {COMPONENTS.length} modules • Click any card to ghost-preview on <b>{activeRobot.name}</b>
          </div>
          <div className="mf-stat-chip" style={{ color: '#f2c057' }}>BALANCE: {profile.credits} CR</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 11 }}>
          {filtered.map((def) => {
            const compat = isPartCompatible(def, activeRobot);
            return (
              <ComponentCard
                key={def.id}
                def={def}
                unlocked={unlockedSet.has(def.id)}
                equipped={equippedSet.has(def.id)}
                selected={selectedGhostDef?.id === def.id}
                compatible={compat.ok}
                credits={profile.credits}
                onSelect={(d) => setSelectedGhostDef((prev) => (prev?.id === d.id ? null : d))}
                onPreview={setPreviewDef}
                onBuy={onBuyComponent}
                onEquip={onEquipComponent}
              />
            );
          })}
        </div>
      </div>

      {/* Right Dock: Transparent Live Ghost Preview on Active Mech (Selection does NOT equip or spend credits!) */}
      {selectedGhostDef && (
        <aside
          style={{
            background: 'rgba(18, 26, 38, 0.96)',
            borderLeft: '1px solid var(--border-subtle)',
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            overflowY: 'auto'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
            <div>
              <span className="mf-badge" style={{ background: 'rgba(10,44,58,0.9)', color: '#7ef0ff', borderColor: 'rgba(56,232,255,0.5)' }}>
                GHOST PREVIEW ON MECH
              </span>
              <div className="font-display" style={{ fontSize: 17, fontWeight: 700, color: CATEGORY_META[selectedGhostDef.category].color, marginTop: 4 }}>
                {selectedGhostDef.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {selectedGhostDef.typeLabel} • #{selectedGhostDef.index} of {COMPONENTS.length}
              </div>
            </div>
            <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setSelectedGhostDef(null)} title="Deselect preview">
              <X size={15} />
            </button>
          </div>

          <div style={{ height: 260, borderRadius: 6, overflow: 'hidden', border: `1px solid ${ghostCompat.ok ? 'rgba(56,232,255,0.45)' : 'rgba(255,82,82,0.5)'}` }}>
            <RobotViewport
              design={activeRobot}
              ghostComponentId={selectedGhostDef.id}
              ghostMountId={ghostMountId}
              ghostCompatible={ghostCompat.ok}
              ghostReplacing={Boolean(ghostReplacingPart)}
              showHangar={false}
              cameraPreset="inspect"
              autoRotate={false}
              interactive
              graphicsQuality={profile.settings.graphicsQuality}
            />
          </div>

          {selectedGhostDef.category === 'weapon' && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`mf-btn mf-btn-sm ${weaponSlot === 'primary' ? 'mf-btn-cyan' : ''}`} style={{ flex: 1 }} onClick={() => setWeaponSlot('primary')}>
                Right Arm (R)
              </button>
              <button className={`mf-btn mf-btn-sm ${weaponSlot === 'secondary' ? 'mf-btn-cyan' : ''}`} style={{ flex: 1 }} onClick={() => setWeaponSlot('secondary')}>
                Left Arm (L)
              </button>
            </div>
          )}

          <div className="mf-surface" style={{ padding: 9, fontSize: 11 }}>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 4 }}>
              {!ghostCompat.ok ? (
                <span className="mf-badge mf-tag-danger">INCOMPATIBLE</span>
              ) : ghostReplacingPart ? (
                <span className="mf-badge mf-tag-warn">REPLACES {ghostReplacingPart.name}</span>
              ) : (
                <span className="mf-badge mf-tag-ok">MOUNT: {ghostMountId?.toUpperCase()}</span>
              )}
            </div>
            <div style={{ color: 'var(--text-secondary)' }}>{selectedGhostDef.description}</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
              Selection is preview-only. Loadout & credits stay unchanged until you buy or equip.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 'auto' }}>
            <button className="mf-btn mf-btn-sm" onClick={() => setPreviewDef(selectedGhostDef)}>
              <Eye size={13} /> Inspect Isolated 3D
            </button>
            {unlockedSet.has(selectedGhostDef.id) ? (
              <button
                className="mf-btn mf-btn-primary"
                disabled={!ghostCompat.ok}
                onClick={() => { onEquipComponent(selectedGhostDef); setSelectedGhostDef(null); }}
              >
                Equip on {activeRobot.name}
              </button>
            ) : (
              <button
                className="mf-btn mf-btn-cyan"
                disabled={profile.credits < selectedGhostDef.price}
                onClick={() => onBuyComponent(selectedGhostDef)}
              >
                {profile.credits >= selectedGhostDef.price ? <ShoppingCart size={13} /> : <Lock size={13} />}
                Unlock ({selectedGhostDef.price} CR)
              </button>
            )}
          </div>
        </aside>
      )}

      {previewDef && (
        <div className="mf-modal-backdrop" onClick={() => setPreviewDef(null)}>
          <div className="mf-modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <div>
                <span className={`mf-badge mf-rarity-${previewDef.rarity}`}>{previewDef.rarity}</span>
                <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{previewDef.name}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{previewDef.typeLabel} • #{previewDef.index} of {COMPONENTS.length}</div>
              </div>
              <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setPreviewDef(null)}><X size={16} /></button>
            </div>
            <div style={{ height: 260, borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border-default)', marginBottom: 12 }}>
              <RobotViewport previewComponentId={previewDef.id} showHangar={false} cameraPreset="inspect" autoRotate />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{previewDef.description}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="mf-btn" onClick={() => setPreviewDef(null)}>Close</button>
              {unlockedSet.has(previewDef.id) ? (
                <button className="mf-btn mf-btn-primary" onClick={() => { onEquipComponent(previewDef); setPreviewDef(null); }}>Equip on Active Mech</button>
              ) : (
                <button className="mf-btn mf-btn-cyan" disabled={profile.credits < previewDef.price} onClick={() => { onBuyComponent(previewDef); setPreviewDef(null); }}>
                  Buy ({previewDef.price} CR)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
