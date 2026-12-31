import { useMemo, useState } from 'react';
import { soundEngine } from '../game/audio';
import { CATEGORIES, COMPONENT_BY_ID, COMPONENTS, getComponent } from '../game/catalog';
import { COSMETIC_RARITY_META, getSkinsForComponent, resolveSkin } from '../game/skins';
import {
  computeRobotStats,
  createInstalledPart,
  equipPartOnDesign,
  exportBlueprintString,
  generateQuickBuild,
  getRecommendedParts,
  isPartCompatible
} from '../game/stats';
import type { ComponentCategory, ComponentDef, InstalledPart, PlayerProfile, RobotDesign, SkinDef } from '../game/types';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  FlipHorizontal2,
  Info,
  Play,
  Plus,
  Shuffle,
  Sliders,
  Sparkles,
  Trash2,
  Wrench,
  X
} from 'lucide-react';
import { CATEGORY_META, ComponentCard } from './ComponentCard';
import { RobotViewport } from './RobotViewport';
import { SkinThumbnail } from './SkinPreview';

interface GarageViewProps {
  profile: PlayerProfile;
  activeRobot: RobotDesign;
  onUpdateRobot: (design: RobotDesign) => void;
  onSelectRobot: (id: string) => void;
  onCreateRobot: (design: RobotDesign) => void;
  onDuplicateRobot: (design: RobotDesign) => void;
  onDeleteRobot: (id: string) => void;
  onBuyComponent: (def: ComponentDef) => void;
  onBuySkin: (skin: SkinDef) => void;
  onEquipPartSkin: (partUid: string, skinId: string) => void;
  onTestFight: (design: RobotDesign) => void;
  onSaveBlueprint: (design: RobotDesign) => void;
  onToast: (msg: string, tone?: 'ok' | 'danger' | 'cyan') => void;
}

const SWATCHES = ['#3f6ea6', '#2183a8', '#c45733', '#3a8c6c', '#5b6678', '#d8e2ee', '#d4742c', '#455168'];
const ACCENT_SWATCHES = ['#f5a623', '#38e8ff', '#48e89e', '#ff6e40', '#f5c842', '#70c8ff', '#ff5268', '#a87dff'];

export function GarageView({
  profile,
  activeRobot,
  onUpdateRobot,
  onSelectRobot,
  onCreateRobot,
  onDuplicateRobot,
  onDeleteRobot,
  onBuyComponent,
  onBuySkin,
  onEquipPartSkin,
  onTestFight,
  onSaveBlueprint,
  onToast
}: GarageViewProps) {
  const [builderMode, setBuilderMode] = useState<'simple' | 'advanced'>(profile.settings.defaultBuilderMode);
  const [selectedCat, setSelectedCat] = useState<ComponentCategory>('weapon');
  const [weaponSlot, setWeaponSlot] = useState<'primary' | 'secondary'>('primary');
  const [onlyUnlocked, setOnlyUnlocked] = useState(false);
  const [previewDef, setPreviewDef] = useState<ComponentDef | null>(null);
  const [selectedGhostDef, setSelectedGhostDef] = useState<ComponentDef | null>(null);
  const [equipPulse, setEquipPulse] = useState(0);
  const [selectedPartUid, setSelectedPartUid] = useState<string>(activeRobot.parts[0]?.uid ?? '');
  const [advTab, setAdvTab] = useState<'mount' | 'skins' | 'tuning' | 'abilities' | 'stats'>('mount');
  const [exportModal, setExportModal] = useState<string | null>(null);
  const ownedSkinSet = useMemo(() => new Set(profile.unlockedSkinIds ?? []), [profile.unlockedSkinIds]);

  const stats = useMemo(() => computeRobotStats(activeRobot), [activeRobot]);
  const unlockedSet = useMemo(() => new Set(profile.unlockedParts), [profile.unlockedParts]);
  const recommendedIds = useMemo(
    () => new Set(getRecommendedParts(activeRobot, selectedCat, profile.unlockedParts)),
    [activeRobot, selectedCat, profile.unlockedParts]
  );

  const categoryParts = useMemo(() => {
    const list = COMPONENTS.filter((c) => c.category === selectedCat && (!onlyUnlocked || unlockedSet.has(c.id)));
    return list.sort((a, b) => {
      const aRec = recommendedIds.has(a.id) ? 1 : 0;
      const bRec = recommendedIds.has(b.id) ? 1 : 0;
      if (aRec !== bRec) return bRec - aRec;
      const aUnl = unlockedSet.has(a.id) ? 1 : 0;
      const bUnl = unlockedSet.has(b.id) ? 1 : 0;
      if (aUnl !== bUnl) return bUnl - aUnl;
      return a.index - b.index;
    });
  }, [selectedCat, onlyUnlocked, unlockedSet, recommendedIds]);

  const equippedIds = useMemo(() => new Set(activeRobot.parts.map((p) => p.componentId)), [activeRobot.parts]);

  const handleEquip = (def: ComponentDef) => {
    soundEngine.equip();
    const role = def.category === 'weapon' ? weaponSlot : undefined;
    const updated = equipPartOnDesign(activeRobot, def.id, role);
    onUpdateRobot(updated);
    setSelectedGhostDef(null);
    setEquipPulse((k) => k + 1);
    onToast(`Equipped ${def.name}`, 'cyan');
  };

  const ghostCompat = useMemo(() => {
    if (!selectedGhostDef) return { ok: true, reason: undefined as string | undefined };
    return isPartCompatible(selectedGhostDef, activeRobot);
  }, [selectedGhostDef, activeRobot]);

  const ghostMountId = useMemo(() => {
    if (!selectedGhostDef) return null;
    if (selectedGhostDef.category === 'chassis') return 'core';
    if (selectedGhostDef.category === 'weapon') return weaponSlot;
    return selectedGhostDef.category;
  }, [selectedGhostDef, weaponSlot]);

  const ghostReplacedPart = useMemo(() => {
    if (!selectedGhostDef || !ghostMountId) return null;
    const existing = activeRobot.parts.find((p) => p.mountId === ghostMountId);
    if (!existing || existing.componentId === selectedGhostDef.id) return null;
    return getComponent(existing.componentId);
  }, [selectedGhostDef, ghostMountId, activeRobot.parts]);

  const handleQuickBuild = () => {
    soundEngine.equip();
    const built = generateQuickBuild(profile.unlockedParts);
    onUpdateRobot({ ...built, id: activeRobot.id, name: activeRobot.name });
    setEquipPulse((k) => k + 1);
    onToast('Quick Build generated from your unlocked components!', 'ok');
  };

  const handleRandomPart = () => {
    const pool = COMPONENTS.filter((c) => c.category === selectedCat && unlockedSet.has(c.id));
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    handleEquip(pick);
  };

  const selectedPart = activeRobot.parts.find((p) => p.uid === selectedPartUid) ?? activeRobot.parts[0];
  const selectedPartDef = selectedPart ? getComponent(selectedPart.componentId) : null;
  const chassisDef = getComponent(activeRobot.chassisId);
  const selectedMount = selectedPart ? chassisDef.mountPoints?.find((m) => m.id === selectedPart.mountId) : null;

  const updateSelectedPart = (fn: (p: InstalledPart) => InstalledPart) => {
    if (!selectedPart) return;
    onUpdateRobot({
      ...activeRobot,
      updatedAt: Date.now(),
      parts: activeRobot.parts.map((p) => (p.uid === selectedPart.uid ? fn(p) : p))
    });
    setEquipPulse((k) => k + 1);
  };

  const addAuxModule = () => {
    const nextAuxSlot = chassisDef.mountPoints?.find(
      (m) => m.id.startsWith('aux_') && !activeRobot.parts.some((p) => p.mountId === m.id)
    );
    const mountId = nextAuxSlot?.id ?? 'secondary';
    const part = createInstalledPart('coolant_loop', 'aux', mountId, Boolean(nextAuxSlot));
    onUpdateRobot({ ...activeRobot, parts: [...activeRobot.parts, part], updatedAt: Date.now() });
    setSelectedPartUid(part.uid);
    soundEngine.equip();
    onToast('Added auxiliary mounting rail module', 'cyan');
  };

  const removePart = (uid: string) => {
    const target = activeRobot.parts.find((p) => p.uid === uid);
    if (!target || target.slotRole === 'chassis') {
      onToast('Core chassis cannot be removed (replace it instead).', 'danger');
      return;
    }
    onUpdateRobot({
      ...activeRobot,
      updatedAt: Date.now(),
      parts: activeRobot.parts.filter((p) => p.uid !== uid)
    });
    soundEngine.click();
  };

  const simpleBars = [
    { key: 'durability', label: 'Durability', val: stats.simple.durability, color: '#38b87c', tip: 'Core hull integrity before destruction' },
    { key: 'speed', label: 'Speed', val: stats.simple.speed, color: '#4fc3f7', tip: 'Maximum arena traversal velocity' },
    { key: 'mobility', label: 'Mobility', val: stats.simple.mobility, color: '#68d391', tip: 'Turning agility, acceleration & lift' },
    { key: 'attack', label: 'Attack', val: stats.simple.attack, color: '#f08b3e', tip: 'Estimated weapon damage output' },
    { key: 'defence', label: 'Defence', val: stats.simple.defence, color: '#58b4e0', tip: 'Shields, armor mitigation & balance' },
    { key: 'energy', label: 'Energy', val: stats.simple.energy, color: '#e6b83e', tip: 'Available reactor power headroom' }
  ];

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Garage Sub-toolbar */}
      <div
        style={{
          padding: '8px 16px',
          background: 'rgba(11, 16, 23, 0.94)',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <select
            className="mf-select"
            style={{ width: 200, fontWeight: 600 }}
            value={activeRobot.id}
            onChange={(e) => onSelectRobot(e.target.value)}
          >
            {profile.robots.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <input
            className="mf-input"
            style={{ width: 170 }}
            value={activeRobot.name}
            maxLength={28}
            onChange={(e) => onUpdateRobot({ ...activeRobot, name: e.target.value, updatedAt: Date.now() })}
            placeholder="Robot Name"
          />
          <button
            className="mf-btn mf-btn-sm"
            onClick={() => {
              const nb = generateQuickBuild(profile.unlockedParts);
              onCreateRobot(nb);
              onToast(`Created new robot ${nb.name}`, 'ok');
            }}
            title="Create new robot"
          >
            <Plus size={13} /> New
          </button>
          <button className="mf-btn mf-btn-sm" onClick={() => onDuplicateRobot(activeRobot)} title="Duplicate robot">
            <Copy size={13} />
          </button>
          {profile.robots.length > 1 && (
            <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={() => onDeleteRobot(activeRobot.id)} title="Delete robot">
              <Trash2 size={13} />
            </button>
          )}
        </div>

        {/* Simple / Advanced Mode Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mf-badge" style={{ background: 'rgba(56,168,216,0.14)', color: '#8cd8f5', borderColor: 'rgba(56,168,216,0.3)' }}>
            {stats.archetype}
          </span>
          <div style={{ display: 'flex', background: 'var(--bg-input)', padding: 3, borderRadius: 4, border: '1px solid var(--border-default)' }}>
            <button
              className={`mf-btn mf-btn-sm ${builderMode === 'simple' ? 'mf-btn-primary' : 'mf-btn-ghost'}`}
              onClick={() => { setBuilderMode('simple'); soundEngine.click(); }}
            >
              <Wrench size={12} /> Simple Builder
            </button>
            <button
              className={`mf-btn mf-btn-sm ${builderMode === 'advanced' && advTab === 'skins' ? 'mf-btn-primary' : 'mf-btn-ghost'}`}
              onClick={() => { setBuilderMode('advanced'); setAdvTab('skins'); soundEngine.click(); }}
            >
              <Sparkles size={12} /> Skins
            </button>
            <button
              className={`mf-btn mf-btn-sm ${builderMode === 'advanced' && advTab !== 'skins' ? 'mf-btn-cyan' : 'mf-btn-ghost'}`}
              onClick={() => { setBuilderMode('advanced'); if (advTab === 'skins') setAdvTab('mount'); soundEngine.click(); }}
            >
              <Sliders size={12} /> Advanced Builder
            </button>
          </div>
        </div>
      </div>

      {/* Main Builder Area */}
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: builderMode === 'simple' ? '220px 1fr 370px' : '240px 1fr 410px', overflow: 'hidden' }}>
        {/* LEFT COLUMN */}
        {builderMode === 'simple' ? (
          <aside
            style={{
              background: 'rgba(13, 18, 25, 0.96)',
              borderRight: '1px solid var(--border-subtle)',
              padding: 12,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div className="mf-section-label" style={{ marginBottom: 4 }}>Humanoid Mech Slots</div>
            {CATEGORIES.map((cat) => {
              const slotHint: Record<ComponentCategory, string> = {
                chassis: 'Torso Frame',
                movement: 'Legs & Jetpack',
                weapon: 'Weapon Arms (R/L)',
                defence: 'Chest / Shield',
                sensor: 'Head / Visor',
                utility: 'Back Pack',
                special: 'Dorsal Core',
                enhancement: 'Spine Core'
              };
              const installed = activeRobot.parts.filter((p) => getComponent(p.componentId).category === cat.id);
              const active = selectedCat === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setSelectedCat(cat.id); soundEngine.click(); }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 11px',
                    borderRadius: 4,
                    border: `1px solid ${active ? 'rgba(230, 157, 30, 0.55)' : 'var(--border-subtle)'}`,
                    background: active ? 'rgba(230, 157, 30, 0.12)' : 'rgba(20, 27, 36, 0.65)',
                    transition: 'all 130ms ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-display" style={{ fontSize: 13, fontWeight: 700, color: active ? '#ffb83d' : 'var(--text-primary)' }}>
                      {cat.shortLabel}
                    </span>
                    <span className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{cat.count}</span>
                  </div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-muted)', letterSpacing: '0.04em' }}>{slotHint[cat.id]}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {installed.map((i) => getComponent(i.componentId).name).join(' + ') || 'Empty Slot'}
                  </div>
                </button>
              );
            })}

            <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={handleQuickBuild}>
                <Sparkles size={13} /> Quick Build
              </button>
              <button className="mf-btn mf-btn-sm" onClick={handleRandomPart}>
                <Shuffle size={13} /> Random Part
              </button>
            </div>
          </aside>
        ) : (
          <aside
            style={{
              background: 'rgba(13, 18, 25, 0.96)',
              borderRight: '1px solid var(--border-subtle)',
              padding: 12,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <span className="mf-section-label">Installed Slots ({activeRobot.parts.length})</span>
              <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={addAuxModule} title="Add auxiliary module">
                <Plus size={12} /> Aux
              </button>
            </div>
            {activeRobot.parts.map((part) => {
              const def = getComponent(part.componentId);
              const isSel = selectedPart?.uid === part.uid;
              return (
                <button
                  key={part.uid}
                  onClick={() => { setSelectedPartUid(part.uid); soundEngine.click(); }}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 4,
                    border: `1px solid ${isSel ? 'rgba(56, 168, 216, 0.65)' : 'var(--border-subtle)'}`,
                    background: isSel ? 'rgba(56, 168, 216, 0.14)' : 'rgba(20, 27, 36, 0.65)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    <span>{part.slotRole}</span>
                    <span>{def.weight}t • {def.energyCost}MW</span>
                  </div>
                  <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: isSel ? '#8cd8f5' : 'var(--text-primary)' }}>
                    {def.name}
                  </div>
                </button>
              );
            })}
            <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border-subtle)', fontSize: 11, color: 'var(--text-muted)' }}>
              Switching to Simple Builder preserves all offsets, rotations, and tuning sliders.
            </div>
          </aside>
        )}

        {/* CENTER 3D ROBOT VIEWPORT */}
        <section style={{ position: 'relative', minWidth: 0, minHeight: 0, overflow: 'hidden' }}>
          <RobotViewport
            design={activeRobot}
            ghostComponentId={builderMode === 'simple' ? selectedGhostDef?.id ?? null : null}
            ghostMountId={ghostMountId}
            ghostCompatible={ghostCompat.ok}
            ghostReplacing={Boolean(ghostReplacedPart)}
            autoRotate={false}
            showHangar
            interactive
            cameraPreset="builder"
            equipPulseKey={equipPulse}
            graphicsQuality={profile.settings.graphicsQuality}
          />

          {/* Top Overlay Row: Paint Swatches + Warnings positioned cleanly side-by-side without overlapping mech head/torso */}
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: 8,
              right: 8,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 8,
              pointerEvents: 'none',
              zIndex: 4
            }}
          >
            <div
              className="mf-panel"
              style={{
                padding: '6px 8px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                pointerEvents: 'auto',
                flexShrink: 0
              }}
            >
              <div className="mf-section-label" style={{ fontSize: 8.5 }}>Hull Finish</div>
              <div style={{ display: 'flex', gap: 3 }}>
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => onUpdateRobot({ ...activeRobot, primaryColor: hex, updatedAt: Date.now() })}
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 2,
                      background: hex,
                      border: activeRobot.primaryColor === hex ? '2px solid #fff' : '1px solid rgba(255,255,255,0.3)'
                    }}
                  />
                ))}
              </div>
              <div className="mf-section-label" style={{ fontSize: 8.5 }}>Accent Trim</div>
              <div style={{ display: 'flex', gap: 3 }}>
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => onUpdateRobot({ ...activeRobot, accentColor: hex, updatedAt: Date.now() })}
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 2,
                      background: hex,
                      border: activeRobot.accentColor === hex ? '2px solid #fff' : '1px solid rgba(255,255,255,0.3)'
                    }}
                  />
                ))}
              </div>
            </div>

            {stats.warnings.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 215, pointerEvents: 'auto' }}>
                {stats.warnings.slice(0, 2).map((w, i) => (
                  <div
                    key={`${w.code}-${i}`}
                    className="mf-panel"
                    style={{
                      padding: '4px 8px',
                      fontSize: 10,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 5,
                      borderLeft: `3px solid ${w.severity === 'error' ? '#d94c4c' : w.severity === 'warning' ? '#e0a02b' : '#38a8d8'}`
                    }}
                  >
                    {w.severity === 'info' ? <Info size={11} color="#38a8d8" /> : <AlertTriangle size={11} color={w.severity === 'error' ? '#f28585' : '#f2c057'} />}
                    <div>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 600, lineHeight: 1.2 }}>{w.message}</div>
                      {w.fixHint && <div style={{ color: 'var(--text-muted)', fontSize: 9, marginTop: 1 }}>{w.fixHint}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Transparent Ghost Component Preview Bar (selection NEVER modifies loadout!) */}
          {builderMode === 'simple' && selectedGhostDef ? (
            <div
              className="mf-panel"
              style={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                right: 12,
                padding: '9px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                borderColor: !ghostCompat.ok ? 'rgba(255,82,82,0.7)' : 'rgba(56,232,255,0.6)',
                zIndex: 5
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span className="mf-badge" style={{ background: 'rgba(10,44,58,0.92)', color: '#7ef0ff', borderColor: 'rgba(56,232,255,0.5)' }}>
                    GHOST PREVIEW
                  </span>
                  <b className="font-display" style={{ fontSize: 13.5, color: CATEGORY_META[selectedGhostDef.category].color }}>
                    {selectedGhostDef.name}
                  </b>
                  {!ghostCompat.ok ? (
                    <span className="mf-badge mf-tag-danger">INCOMPATIBLE</span>
                  ) : ghostReplacedPart ? (
                    <span className="mf-badge mf-tag-warn">REPLACES {ghostReplacedPart.name.toUpperCase()}</span>
                  ) : (
                    <span className="mf-badge mf-tag-ok">MOUNT: {ghostMountId?.toUpperCase()}</span>
                  )}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                  Preview only — equipped loadout and credits are unchanged until you click Equip.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {selectedGhostDef.category === 'weapon' && (
                  <>
                    <button className={`mf-btn mf-btn-sm ${weaponSlot === 'primary' ? 'mf-btn-cyan' : ''}`} onClick={() => setWeaponSlot('primary')}>R</button>
                    <button className={`mf-btn mf-btn-sm ${weaponSlot === 'secondary' ? 'mf-btn-cyan' : ''}`} onClick={() => setWeaponSlot('secondary')}>L</button>
                  </>
                )}
                <button className="mf-btn mf-btn-sm" onClick={() => setPreviewDef(selectedGhostDef)}>Inspect</button>
                {unlockedSet.has(selectedGhostDef.id) ? (
                  <button className="mf-btn mf-btn-sm mf-btn-primary" disabled={!ghostCompat.ok} onClick={() => handleEquip(selectedGhostDef)}>
                    Equip
                  </button>
                ) : (
                  <button className="mf-btn mf-btn-sm mf-btn-cyan" disabled={profile.credits < selectedGhostDef.price} onClick={() => onBuyComponent(selectedGhostDef)}>
                    Buy {selectedGhostDef.price} CR
                  </button>
                )}
                <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setSelectedGhostDef(null)} title="Clear ghost preview">
                  <X size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: 11,
                color: 'var(--text-secondary)',
                background: 'rgba(14, 21, 31, 0.78)',
                padding: '3px 10px',
                borderRadius: 3,
                pointerEvents: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              Click any card for transparent ghost preview • Drag to rotate
            </div>
          )}
        </section>

        {/* RIGHT COLUMN */}
        {builderMode === 'simple' ? (
          <aside
            style={{
              background: 'rgba(13, 18, 25, 0.96)',
              borderLeft: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0
            }}
          >
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.06em' }}>
                  {CATEGORIES.find((c) => c.id === selectedCat)?.label}
                </div>
                <label style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                  <input type="checkbox" checked={onlyUnlocked} onChange={(e) => setOnlyUnlocked(e.target.checked)} />
                  Owned only
                </label>
              </div>
              {selectedCat === 'weapon' && (
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button
                    className={`mf-btn mf-btn-sm ${weaponSlot === 'primary' ? 'mf-btn-primary' : ''}`}
                    style={{ flex: 1, minWidth: 0 }}
                    onClick={() => setWeaponSlot('primary')}
                  >
                    Right Arm (R)
                  </button>
                  <button
                    className={`mf-btn mf-btn-sm ${weaponSlot === 'secondary' ? 'mf-btn-primary' : ''}`}
                    style={{ flex: 1, minWidth: 0 }}
                    onClick={() => setWeaponSlot('secondary')}
                  >
                    Left Arm (L)
                  </button>
                </div>
              )}
            </div>

            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: 12,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                alignContent: 'start'
              }}
            >
              {categoryParts.map((def) => {
                const compat = isPartCompatible(def, activeRobot);
                return (
                  <ComponentCard
                    key={def.id}
                    def={def}
                    unlocked={unlockedSet.has(def.id)}
                    equipped={equippedIds.has(def.id)}
                    selected={selectedGhostDef?.id === def.id}
                    recommended={recommendedIds.has(def.id)}
                    compatible={compat.ok}
                    credits={profile.credits}
                    compact
                    onSelect={(d) => { soundEngine.click(); setSelectedGhostDef((prev) => (prev?.id === d.id ? null : d)); }}
                    onPreview={(d) => setPreviewDef(d)}
                    onEquip={handleEquip}
                    onBuy={onBuyComponent}
                  />
                );
              })}
            </div>
          </aside>
        ) : (
          <aside
            style={{
              background: 'rgba(13, 18, 25, 0.96)',
              borderLeft: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', borderBottom: '1px solid var(--border-subtle)', background: 'var(--bg-input)' }}>
              {([
                ['mount', 'Mount'],
                ['skins', 'Skins'],
                ['tuning', 'Tuning'],
                ['abilities', 'Abil'],
                ['stats', 'Specs']
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setAdvTab(id)}
                  className="font-display"
                  style={{
                    padding: '10px 3px',
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    color: advTab === id ? '#8cd8f5' : 'var(--text-muted)',
                    borderBottom: `2px solid ${advTab === id ? '#38a8d8' : 'transparent'}`,
                    background: advTab === id ? 'rgba(56,168,216,0.08)' : 'transparent'
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {advTab === 'skins' && selectedPart && selectedPartDef && (() => {
                const skins = getSkinsForComponent(selectedPart.componentId);
                const activeSkin = resolveSkin(activeRobot.partSkinIds?.[selectedPart.uid], selectedPart.componentId);
                const ownedSkins = skins.filter((s) => s.isDefault || ownedSkinSet.has(s.id));
                const lockedSkins = skins.filter((s) => !s.isDefault && !ownedSkinSet.has(s.id));
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div className="mf-surface" style={{ padding: 10, borderColor: COSMETIC_RARITY_META[activeSkin.rarity].border }}>
                      <div className="mf-section-label" style={{ fontSize: 9.5 }}>EQUIPPED ON {selectedPart.slotRole.toUpperCase()}</div>
                      <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: COSMETIC_RARITY_META[activeSkin.rarity].color }}>
                        {activeSkin.name} ({selectedPartDef.name})
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Per-part independent finish — zero combat stat effect</div>
                    </div>

                    <div>
                      <div className="mf-section-label" style={{ marginBottom: 6 }}>Compatible Owned ({ownedSkins.length})</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                        {ownedSkins.map((sk) => {
                          const isEq = activeSkin.id === sk.id;
                          const m = COSMETIC_RARITY_META[sk.rarity];
                          return (
                            <div key={sk.id} className="mf-surface" style={{ padding: 7, borderColor: isEq ? '#ffb83d' : m.border, display: 'flex', flexDirection: 'column', gap: 5 }}>
                              <SkinThumbnail skin={sk} height={58} />
                              <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: m.color }}>{sk.name}</div>
                              <button
                                className={`mf-btn mf-btn-sm ${isEq ? '' : 'mf-btn-primary'}`}
                                disabled={isEq}
                                onClick={() => {
                                  onEquipPartSkin(selectedPart.uid, sk.id);
                                  setEquipPulse((k) => k + 1);
                                }}
                              >
                                {isEq ? 'Active' : 'Apply'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {lockedSkins.length > 0 && (
                      <div>
                        <div className="mf-section-label" style={{ marginBottom: 6 }}>Locked Finishes ({lockedSkins.length})</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                          {lockedSkins.map((sk) => {
                            const m = COSMETIC_RARITY_META[sk.rarity];
                            return (
                              <div key={sk.id} className="mf-surface" style={{ padding: 7, borderColor: m.border, display: 'flex', flexDirection: 'column', gap: 5, opacity: 0.92 }}>
                                <SkinThumbnail skin={sk} height={58} />
                                <div className="font-display" style={{ fontSize: 11, fontWeight: 700, color: m.color }}>{sk.name}</div>
                                <button
                                  className="mf-btn mf-btn-sm mf-btn-cyan"
                                  disabled={profile.credits < sk.price}
                                  onClick={() => onBuySkin(sk)}
                                >
                                  Buy {sk.price} CR
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              {advTab === 'mount' && selectedPart && selectedPartDef && (
                <>
                  <div className="mf-surface" style={{ padding: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div className="font-display" style={{ fontSize: 15, fontWeight: 700 }}>{selectedPartDef.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{selectedPartDef.typeLabel} • Mount: {selectedMount?.label ?? selectedPart.mountId}</div>
                      </div>
                      <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={() => removePart(selectedPart.uid)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Quick Replace from owned parts in same category */}
                  <div>
                    <div className="mf-section-label" style={{ marginBottom: 6 }}>Swap Component</div>
                    <select
                      className="mf-select"
                      value={selectedPart.componentId}
                      onChange={(e) => {
                        const newDef = COMPONENT_BY_ID[e.target.value];
                        if (!newDef) return;
                        if (selectedPart.slotRole === 'chassis') {
                          onUpdateRobot(equipPartOnDesign(activeRobot, newDef.id));
                        } else {
                          updateSelectedPart((p) => ({ ...p, componentId: newDef.id }));
                        }
                        soundEngine.equip();
                      }}
                    >
                      {COMPONENTS.filter((c) => c.category === selectedPartDef.category && unlockedSet.has(c.id)).map((c) => (
                        <option key={c.id} value={c.id}>{c.name} ({c.weight}t / {c.energyCost}MW)</option>
                      ))}
                    </select>
                  </div>

                  {/* Offset X/Y/Z */}
                  {selectedPart.slotRole !== 'chassis' && (
                    <>
                      <div>
                        <div className="mf-section-label" style={{ marginBottom: 8 }}>Position Offset (Within Mount Bounds)</div>
                        {(['X Lateral', 'Y Vertical', 'Z Fore/Aft'] as const).map((lbl, axis) => {
                          const lim = selectedMount?.offsetLimit?.[axis] ?? 0.35;
                          return (
                            <div key={lbl} style={{ marginBottom: 8 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                                <span>{lbl}</span>
                                <span className="font-mono" style={{ color: '#8cd8f5' }}>{selectedPart.offset[axis].toFixed(2)}m</span>
                              </div>
                              <input
                                type="range"
                                className="mf-range"
                                min={-lim}
                                max={lim}
                                step={0.02}
                                value={selectedPart.offset[axis]}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  updateSelectedPart((p) => {
                                    const off = [...p.offset] as [number, number, number];
                                    off[axis] = v;
                                    return { ...p, offset: off };
                                  });
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>

                      <div>
                        <div className="mf-section-label" style={{ marginBottom: 8 }}>Orientation Rotation</div>
                        {(['Pitch (X)', 'Yaw (Y)', 'Roll (Z)'] as const).map((lbl, axis) => (
                          <div key={lbl} style={{ marginBottom: 8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                              <span>{lbl}</span>
                              <span className="font-mono" style={{ color: '#f2c057' }}>{Math.round((selectedPart.rotation[axis] * 180) / Math.PI)}°</span>
                            </div>
                            <input
                              type="range"
                              className="mf-range"
                              min={-Math.PI / 2}
                              max={Math.PI / 2}
                              step={0.05}
                              value={selectedPart.rotation[axis]}
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                updateSelectedPart((p) => {
                                  const rot = [...p.rotation] as [number, number, number];
                                  rot[axis] = v;
                                  return { ...p, rotation: rot };
                                });
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      <button
                        className={`mf-btn mf-btn-sm ${selectedPart.mirror ? 'mf-btn-cyan' : ''}`}
                        onClick={() => updateSelectedPart((p) => ({ ...p, mirror: !p.mirror }))}
                      >
                        <FlipHorizontal2 size={13} /> Mirrored Placement: {selectedPart.mirror ? 'ON' : 'OFF'}
                      </button>
                    </>
                  )}
                </>
              )}

              {advTab === 'tuning' && selectedPart && selectedPartDef && (
                <>
                  <div className="mf-surface" style={{ padding: 10 }}>
                    <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#ffb83d' }}>
                      {selectedPartDef.name} — Tuning
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Adjust module parameters. Extreme values incur thermal or energy tradeoffs.</div>
                  </div>
                  {selectedPartDef.tuningSpecs.map((spec) => {
                    const val = selectedPart.tuning?.[spec.key] ?? spec.defaultValue;
                    return (
                      <div key={spec.key} className="mf-surface" style={{ padding: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                          <span style={{ fontWeight: 600 }}>{spec.label}</span>
                          <span className="font-mono" style={{ color: '#ffb83d' }}>{val}{spec.unit ?? ''}</span>
                        </div>
                        <input
                          type="range"
                          className="mf-range"
                          min={spec.min}
                          max={spec.max}
                          step={spec.step}
                          value={val}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            updateSelectedPart((p) => ({ ...p, tuning: { ...p.tuning, [spec.key]: v } }));
                          }}
                        />
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>{spec.hint}</div>
                        {spec.tradeoff && <div style={{ fontSize: 10, color: '#e3908d', marginTop: 2 }}>Tradeoff: {spec.tradeoff}</div>}
                      </div>
                    );
                  })}
                </>
              )}

              {advTab === 'abilities' && (
                <>
                  <div className="mf-surface" style={{ padding: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Cpu size={16} color="#38bdf8" />
                    <div>
                      <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>
                        Active Ability Slots (Q / E / R / F)
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Only abilities registered by equipped modules appear in your combat HUD.
                      </div>
                    </div>
                  </div>
                  {(['slot1', 'slot2', 'slot3', 'slot4'] as const).map((slotKey, i) => {
                    const keyLabel = ['Q (1)', 'E (2)', 'R (3)', 'F (4)'][i];
                    return (
                      <div key={slotKey} className="mf-surface" style={{ padding: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 5 }}>
                          <span className="mf-section-label">Slot {i + 1} — Key {keyLabel}</span>
                        </div>
                        <select
                          className="mf-select"
                          value={activeRobot.abilitySlots?.[slotKey] ?? ''}
                          onChange={(e) => {
                            const val = e.target.value || null;
                            onUpdateRobot({
                              ...activeRobot,
                              updatedAt: Date.now(),
                              abilitySlots: {
                                ...(activeRobot.abilitySlots ?? { slot1: null, slot2: null, slot3: null, slot4: null }),
                                [slotKey]: val
                              }
                            });
                          }}
                        >
                          <option value="">(Unassigned)</option>
                          {stats.availableAbilities.map((ab) => (
                            <option key={ab.id} value={ab.id}>
                              {ab.name} ({ab.energyCost} MW • {ab.cooldown}s CD)
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                  <div className="mf-surface" style={{ padding: 10, fontSize: 11, color: 'var(--text-secondary)' }}>
                    <div className="mf-section-label" style={{ marginBottom: 6 }}>Pilot Enhancement Modifiers (Capped)</div>
                    <div className="font-mono" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                      <span>Speed: {Math.round(stats.modifiers.speedMult * 100)}%</span>
                      <span>Armor: {Math.round(stats.modifiers.armorMult * 100)}%</span>
                      <span>Spread: {Math.round(stats.modifiers.spreadMult * 100)}%</span>
                      <span>Resist: {Math.round(stats.modifiers.damageResist * 100)}%</span>
                      <span>Repair: {Math.round(stats.modifiers.repairMult * 100)}%</span>
                      <span>Ab. CD: {Math.round(stats.modifiers.abilityCooldownMult * 100)}%</span>
                    </div>
                  </div>
                </>
              )}

              {advTab === 'stats' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {[
                    ['Total Mass', `${stats.totalMass} / ${stats.maxMass} t`, stats.totalMass > stats.maxMass ? '#f28585' : '#edf2f7'],
                    ['Core Durability', `${stats.coreDurability} HP`, '#67d9a3'],
                    ['Shield Pool', `${stats.maxShield} SHD`, '#7ac6f0'],
                    ['Energy Net', `${stats.energyNet >= 0 ? '+' : ''}${stats.energyNet} MW`, stats.energyNet < 0 ? '#f28585' : '#f2c057'],
                    ['Heat / Cooling', `${stats.heatGeneration} / ${stats.coolingEfficiency}`, stats.heatGeneration > stats.coolingEfficiency ? '#f2c057' : '#67d9a3'],
                    ['Effective HP', `${stats.effectiveHp}`, '#edf2f7'],
                    ['Move Speed', `${stats.movementSpeed} m/s`, '#7ac6f0'],
                    ['Turn Speed', `${stats.turningSpeed} r/s`, '#edf2f7'],
                    ['Acceleration', `${stats.acceleration}`, '#edf2f7'],
                    ['Stability', `${stats.stability}%`, '#edf2f7'],
                    ['Flight Lift', `${stats.flightCapability}%`, '#8cd8f5'],
                    ['Structural Bal.', `${stats.structuralBalance}%`, '#e69d1e'],
                    ['DPS Estimate', `${stats.dpsEstimate}/s`, '#f2956b'],
                    ['Detection Range', `${stats.detectionRange}m`, '#67d9a3']
                  ].map(([k, v, col]) => (
                    <div key={k} className="mf-surface" style={{ padding: '8px 10px' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>{k}</div>
                      <div className="font-mono" style={{ fontSize: 14, fontWeight: 700, color: col }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Performance Summary Bar */}
      <footer
        style={{
          background: 'rgba(11, 16, 23, 0.96)',
          borderTop: '1px solid var(--border-subtle)',
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap'
        }}
      >
        {/* 6 Simple Understandable Stat Bars */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(90px, 128px))', gap: 14, flex: 1 }}>
          {simpleBars.map((b) => (
            <div key={b.key} title={b.tip}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
                <span className="mf-section-label" style={{ fontSize: 10 }}>{b.label}</span>
                <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{b.val}</span>
              </div>
              <div className="mf-bar-track">
                <div className="mf-bar-fill" style={{ width: `${b.val}%`, background: b.color }} />
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className={`mf-badge ${stats.isValid ? 'mf-tag-ok' : 'mf-tag-danger'}`} style={{ padding: '6px 10px' }}>
            {stats.isValid ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
            {stats.isValid ? `VALID • ${stats.totalMass}/${stats.maxMass}t` : 'FIX WARNINGS'}
          </span>
          <button
            className="mf-btn mf-btn-sm"
            onClick={() => {
              onSaveBlueprint(activeRobot);
              onToast(`Saved ${activeRobot.name} to Blueprints!`, 'ok');
            }}
          >
            Save BP
          </button>
          <button
            className="mf-btn mf-btn-sm"
            onClick={() => setExportModal(exportBlueprintString(activeRobot))}
            title="Export JSON blueprint"
          >
            <Download size={13} />
          </button>
          <button
            className="mf-btn mf-btn-primary"
            disabled={!stats.isValid}
            onClick={() => onTestFight(activeRobot)}
          >
            <Play size={14} /> Test Robot
          </button>
        </div>
      </footer>

      {/* Component 3D Preview Modal */}
      {previewDef && (
        <div className="mf-modal-backdrop" onClick={() => setPreviewDef(null)}>
          <div className="mf-modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <span className={`mf-badge mf-rarity-${previewDef.rarity}`} style={{ marginBottom: 4 }}>{previewDef.rarity}</span>
                <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700 }}>{previewDef.name}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{previewDef.typeLabel}</div>
              </div>
              <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setPreviewDef(null)}><X size={16} /></button>
            </div>
            <div style={{ height: 250, borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border-default)', marginBottom: 14 }}>
              <RobotViewport previewComponentId={previewDef.id} showHangar={false} cameraPreset="inspect" autoRotate />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>{previewDef.description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div className="mf-surface" style={{ padding: 10 }}>
                <div className="mf-section-label" style={{ color: '#6fd3a2', marginBottom: 4 }}>Advantages</div>
                {previewDef.pros.map((p) => <div key={p} style={{ fontSize: 12 }}>+ {p}</div>)}
              </div>
              <div className="mf-surface" style={{ padding: 10 }}>
                <div className="mf-section-label" style={{ color: '#e3908d', marginBottom: 4 }}>Disadvantages</div>
                {previewDef.cons.map((c) => <div key={c} style={{ fontSize: 12 }}>− {c}</div>)}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="mf-btn" onClick={() => setPreviewDef(null)}>Close</button>
              {unlockedSet.has(previewDef.id) ? (
                <button
                  className="mf-btn mf-btn-primary"
                  onClick={() => {
                    handleEquip(previewDef);
                    setPreviewDef(null);
                  }}
                >
                  Equip Module
                </button>
              ) : (
                <button
                  className="mf-btn mf-btn-cyan"
                  disabled={profile.credits < previewDef.price}
                  onClick={() => {
                    onBuyComponent(previewDef);
                    setPreviewDef(null);
                  }}
                >
                  Purchase ({previewDef.price} CR)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Export Blueprint Modal */}
      {exportModal && (
        <div className="mf-modal-backdrop" onClick={() => setExportModal(null)}>
          <div className="mf-modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display" style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Export Blueprint JSON</h3>
            <textarea
              readOnly
              className="mf-input font-mono"
              style={{ height: 240, fontSize: 11, marginBottom: 12 }}
              value={exportModal}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                className="mf-btn mf-btn-primary"
                onClick={() => {
                  navigator.clipboard?.writeText(exportModal);
                  onToast('Blueprint JSON copied to clipboard!', 'ok');
                  setExportModal(null);
                }}
              >
                <Copy size={13} /> Copy & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
