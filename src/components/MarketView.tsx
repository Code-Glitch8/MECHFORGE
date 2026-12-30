import { useMemo, useState } from 'react';
import { CATEGORIES, COMPONENTS } from '../game/catalog';
import { isPartCompatible } from '../game/stats';
import type { ComponentCategory, ComponentDef, PlayerProfile, Rarity, RobotDesign } from '../game/types';
import { Search, ShoppingBag, X } from 'lucide-react';
import { ComponentCard } from './ComponentCard';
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

  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateColumns: '260px 1fr', overflow: 'hidden' }}>
      <aside style={{ background: 'rgba(13,18,25,0.96)', borderRight: '1px solid var(--border-subtle)', padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <ShoppingBag size={18} color="#e69d1e" />
            <h1 className="font-display" style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.08em' }}>PARTS MARKET</h1>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {profile.unlockedParts.length} / {COMPONENTS.length} Components Unlocked
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
            Earned through gameplay credits only. No loot boxes or paid advantages.
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 6 }}>Search Catalog</div>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--text-muted)' }} />
            <input className="mf-input" style={{ paddingLeft: 30 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Beam, module, cryo..." />
          </div>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 6 }}>Category</div>
          <select className="mf-select" value={category} onChange={(e) => setCategory(e.target.value as ComponentCategory | 'all')}>
            <option value="all">All 8 Categories (80)</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label} ({c.count})</option>
            ))}
          </select>
        </div>

        <div>
          <div className="mf-section-label" style={{ marginBottom: 6 }}>Rarity</div>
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
          <div className="mf-section-label" style={{ marginBottom: 6 }}>Unlock Status</div>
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

      <div style={{ overflowY: 'auto', padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Showing <b style={{ color: 'var(--text-primary)' }}>{filtered.length}</b> engineered modules
          </div>
          <div className="mf-stat-chip" style={{ color: '#f2c057' }}>BALANCE: {profile.credits} CR</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }}>
          {filtered.map((def) => (
            <ComponentCard
              key={def.id}
              def={def}
              unlocked={unlockedSet.has(def.id)}
              equipped={equippedSet.has(def.id)}
              credits={profile.credits}
              onPreview={setPreviewDef}
              onBuy={onBuyComponent}
              onEquip={onEquipComponent}
            />
          ))}
        </div>
      </div>

      {previewDef && (
        <div className="mf-modal-backdrop" onClick={() => setPreviewDef(null)}>
          <div className="mf-modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <div>
                <span className={`mf-badge mf-rarity-${previewDef.rarity}`}>{previewDef.rarity}</span>
                <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{previewDef.name}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{previewDef.typeLabel} • #{previewDef.index} of 80</div>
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
