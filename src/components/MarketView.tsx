import { useMemo, useState } from 'react';
import { CATEGORIES, COMPONENTS, getComponent } from '../game/catalog';
import { CRATES, type CrateRollOutcome } from '../game/cosmeticEconomy';
import { COSMETIC_RARITY_META, COSMETIC_RARITY_ORDER, SKIN_BY_ID, SKINS } from '../game/skins';
import { isPartCompatible } from '../game/stats';
import type { ComponentCategory, ComponentDef, CosmeticRarity, CrateTier, PlayerProfile, Rarity, RobotDesign, SkinDef } from '../game/types';
import { Eye, Lock, Package, Palette, Search, ShoppingBag, ShoppingCart, Sparkles, X } from 'lucide-react';
import { CATEGORY_META, ComponentCard } from './ComponentCard';
import { CosmeticCrateView } from './CosmeticCrateView';
import { RobotViewport } from './RobotViewport';
import { SkinCard } from './SkinPreview';

type MarketTab = 'components' | 'skins' | 'collections' | 'crates' | 'owned';

interface MarketViewProps {
  profile: PlayerProfile;
  activeRobot: RobotDesign;
  onBuyComponent: (def: ComponentDef) => void;
  onEquipComponent: (def: ComponentDef) => void;
  onBuySkin: (skin: SkinDef) => void;
  onEquipSkin: (skin: SkinDef) => void;
  onOpenCrates: (crateId: CrateTier, count: 1 | 5 | 10) => CrateRollOutcome[] | null;
}

export function MarketView({
  profile,
  activeRobot,
  onBuyComponent,
  onEquipComponent,
  onBuySkin,
  onEquipSkin,
  onOpenCrates
}: MarketViewProps) {
  const [tab, setTab] = useState<MarketTab>('crates');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ComponentCategory | 'all'>('all');
  const [rarity, setRarity] = useState<Rarity | 'all'>('all');
  const [skinRarity, setSkinRarity] = useState<CosmeticRarity | 'all'>('all');
  const [unlockFilter, setUnlockFilter] = useState<'all' | 'locked' | 'owned'>('all');
  const [maxPrice, setMaxPrice] = useState(2000);
  const [maxWeight, setMaxWeight] = useState(120);
  const [maxEnergy, setMaxEnergy] = useState(40);
  const [onlyCompatible, setOnlyCompatible] = useState(false);
  const [selectedGhostDef, setSelectedGhostDef] = useState<ComponentDef | null>(null);
  const [weaponSlot, setWeaponSlot] = useState<'primary' | 'secondary'>('primary');
  const [previewDef, setPreviewDef] = useState<ComponentDef | null>(null);
  const [previewSkin, setPreviewSkin] = useState<SkinDef | null>(null);
  const [skinLimit, setSkinLimit] = useState(48);

  const unlockedSet = useMemo(() => new Set(profile.unlockedParts), [profile.unlockedParts]);
  const ownedSkinSet = useMemo(() => new Set(profile.unlockedSkinIds ?? []), [profile.unlockedSkinIds]);
  const equippedSet = useMemo(() => new Set(activeRobot.parts.map((p) => p.componentId)), [activeRobot.parts]);
  const equippedSkinSet = useMemo(() => new Set(Object.values(activeRobot.partSkinIds ?? {})), [activeRobot.partSkinIds]);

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

  const filteredSkins = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SKINS.filter((s) => {
      if (s.isDefault) return false;
      if (skinRarity !== 'all' && s.rarity !== skinRarity) return false;
      const comp = getComponent(s.componentId);
      if (category !== 'all' && comp.category !== category) return false;
      const isOwned = ownedSkinSet.has(s.id);
      if (tab === 'owned' && !isOwned) return false;
      if (unlockFilter === 'owned' && !isOwned) return false;
      if (unlockFilter === 'locked' && isOwned) return false;
      if (q && !`${s.name} ${comp.name} ${s.materialFamily}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => COSMETIC_RARITY_META[b.rarity].tierOrder - COSMETIC_RARITY_META[a.rarity].tierOrder);
  }, [search, skinRarity, category, unlockFilter, ownedSkinSet, tab]);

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

  const tabs: { id: MarketTab; label: string; icon: typeof ShoppingBag }[] = [
    { id: 'crates', label: 'Supply Cases', icon: Package },
    { id: 'skins', label: 'Individual Skins', icon: Palette },
    { id: 'collections', label: 'Collections', icon: Sparkles },
    { id: 'components', label: 'Components (121)', icon: ShoppingBag },
    { id: 'owned', label: 'Owned Items', icon: Eye }
  ];

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* AAA Esports Marketplace Sub-Header */}
      <div
        style={{
          padding: '10px 18px',
          background: 'linear-gradient(90deg, rgba(16,22,34,0.98) 0%, rgba(22,30,45,0.96) 100%)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShoppingBag size={18} color="#ffb83d" />
            <span className="font-display" style={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.1em' }}>MARKETPLACE</span>
          </div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`mf-btn mf-btn-sm ${tab === id ? 'mf-btn-primary' : 'mf-btn-ghost'}`}
                onClick={() => { setTab(id); setSelectedGhostDef(null); }}
              >
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mf-stat-chip" style={{ color: '#c084fc' }}>SKINS: {SKINS.filter((s) => !s.isDefault && ownedSkinSet.has(s.id)).length}</span>
          <span className="mf-stat-chip" style={{ color: '#f2c057' }}>BALANCE: {profile.credits} CR</span>
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'crates' ? (
        <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          <div style={{ maxWidth: 1320, margin: '0 auto' }}>
            <CosmeticCrateView
              profile={profile}
              activeRobot={activeRobot}
              onOpenCrates={onOpenCrates}
              onEquipSkin={onEquipSkin}
              onPreviewSkin={setPreviewSkin}
            />
          </div>
        </div>
      ) : tab === 'collections' ? (
        <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          <div style={{ maxWidth: 1320, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {CRATES.map((crate) => (
              <div key={crate.id} className="mf-panel" style={{ padding: 16, borderLeft: `3px solid ${crate.accentColor}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div className="mf-section-label" style={{ color: crate.accentColor }}>{crate.subtitle}</div>
                    <h2 className="font-display" style={{ fontSize: 22, fontWeight: 700 }}>{crate.name} Collection</h2>
                  </div>
                  <button className="mf-btn mf-btn-sm mf-btn-primary" onClick={() => setTab('crates')}>
                    <Package size={12} /> Open Case
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 9 }}>
                  {crate.skinIds.slice(0, 10).map((id) => {
                    const skin = SKIN_BY_ID[id];
                    if (!skin) return null;
                    return (
                      <SkinCard
                        key={id}
                        skin={skin}
                        compact
                        owned={ownedSkinSet.has(skin.id)}
                        equipped={equippedSkinSet.has(skin.id)}
                        compatibleWithActive={equippedSet.has(skin.componentId)}
                        credits={profile.credits}
                        onPreview={setPreviewSkin}
                        onBuy={onBuySkin}
                        onEquip={onEquipSkin}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'skins' || tab === 'owned' ? (
        <div style={{ flex: 1, overflowY: 'auto', padding: 18 }}>
          <div style={{ maxWidth: 1360, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="mf-panel" style={{ padding: 12, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', minWidth: 220, flex: 1 }}>
                <Search size={14} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--text-muted)' }} />
                <input className="mf-input" style={{ paddingLeft: 30 }} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skins or components..." />
              </div>
              <select className="mf-select" style={{ width: 170 }} value={category} onChange={(e) => setCategory(e.target.value as ComponentCategory | 'all')}>
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                <button className={`mf-btn mf-btn-sm ${skinRarity === 'all' ? 'mf-btn-primary' : ''}`} onClick={() => setSkinRarity('all')}>All</button>
                {COSMETIC_RARITY_ORDER.map((r) => (
                  <button key={r} className="mf-btn mf-btn-sm" style={{ borderColor: skinRarity === r ? COSMETIC_RARITY_META[r].color : undefined, color: COSMETIC_RARITY_META[r].color }} onClick={() => setSkinRarity(r)}>
                    {COSMETIC_RARITY_META[r].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {filteredSkins.length === 0 ? (
              <div className="mf-panel" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                {tab === 'owned' ? 'No unlocked collectible skins yet. Open a Supply Case or buy skins individually!' : 'No skins match your filter.'}
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 11 }}>
                  {filteredSkins.slice(0, skinLimit).map((skin) => (
                    <SkinCard
                      key={skin.id}
                      skin={skin}
                      owned={ownedSkinSet.has(skin.id)}
                      equipped={equippedSkinSet.has(skin.id)}
                      compatibleWithActive={equippedSet.has(skin.componentId)}
                      credits={profile.credits}
                      onPreview={setPreviewSkin}
                      onBuy={onBuySkin}
                      onEquip={onEquipSkin}
                    />
                  ))}
                </div>
                {filteredSkins.length > skinLimit && (
                  <div style={{ textAlign: 'center' }}>
                    <button className="mf-btn mf-btn-cyan" onClick={() => setSkinLimit((n) => n + 48)}>Load More Skins</button>
                  </div>
                )}
              </>
            )}

            {tab === 'owned' && (
              <div className="mf-panel" style={{ padding: 14 }}>
                <div className="mf-section-label" style={{ marginBottom: 8 }}>Owned Components ({profile.unlockedParts.length}/{COMPONENTS.length})</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {profile.unlockedParts.slice(0, 60).map((cid) => (
                    <span key={cid} className="mf-badge mf-rarity-common">{getComponent(cid).name}</span>
                  ))}
                  {profile.unlockedParts.length > 60 && <span className="mf-badge mf-tag-ok">+{profile.unlockedParts.length - 60} more</span>}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
    <div
      style={{
        flex: 1,
        minHeight: 0,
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
    </div>
      )}

      {previewSkin && (() => {
        const meta = COSMETIC_RARITY_META[previewSkin.rarity];
        const comp = getComponent(previewSkin.componentId);
        const isOwned = ownedSkinSet.has(previewSkin.id) || Boolean(previewSkin.isDefault);
        const isEq = equippedSkinSet.has(previewSkin.id);
        return (
          <div className="mf-modal-backdrop" onClick={() => setPreviewSkin(null)}>
            <div className="mf-modal" style={{ maxWidth: 680, borderTop: `3px solid ${meta.color}` }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <div>
                  <span className="mf-badge" style={{ color: meta.color, borderColor: meta.border, background: meta.bg }}>{meta.label}</span>
                  <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700, color: meta.color, marginTop: 4 }}>{previewSkin.name}</h3>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Fits: {comp.name} • {previewSkin.materialFamily.replace(/_/g, ' ')}</div>
                </div>
                <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setPreviewSkin(null)}><X size={16} /></button>
              </div>
              <div style={{ height: 270, borderRadius: 4, overflow: 'hidden', border: `1px solid ${meta.border}`, marginBottom: 12 }}>
                <RobotViewport previewComponentId={previewSkin.componentId} previewSkinId={previewSkin.id} showHangar={false} cameraPreset="inspect" autoRotate />
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{previewSkin.description}</p>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="mf-btn" onClick={() => setPreviewSkin(null)}>Close</button>
                {isOwned ? (
                  <button className="mf-btn mf-btn-primary" disabled={isEq || !equippedSet.has(previewSkin.componentId)} onClick={() => { onEquipSkin(previewSkin); setPreviewSkin(null); }}>
                    {isEq ? 'Equipped' : equippedSet.has(previewSkin.componentId) ? 'Equip on Active Mech' : `Equip ${comp.name} First`}
                  </button>
                ) : (
                  <button className="mf-btn mf-btn-cyan" disabled={profile.credits < previewSkin.price} onClick={() => { onBuySkin(previewSkin); setPreviewSkin(null); }}>
                    Buy ({previewSkin.price} CR)
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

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
