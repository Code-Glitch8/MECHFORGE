import { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import { getComponent } from '../game/catalog';
import {
  CRATES,
  DUPLICATE_SALVAGE_RATIO,
  ROULETTE_STRIP_LEN,
  getCrateBundlePrice,
  type CrateRollOutcome
} from '../game/cosmeticEconomy';
import { COSMETIC_RARITY_META, COSMETIC_RARITY_ORDER, SKIN_BY_ID } from '../game/skins';
import type { CrateDef, CrateTier, PlayerProfile, RobotDesign, SkinDef } from '../game/types';
import { Check, Eye, Package, Sparkles, X, Zap } from 'lucide-react';
import { SkinThumbnail } from './SkinPreview';

const CARD_W = 132;
const CARD_GAP = 8;
const CARD_STEP = CARD_W + CARD_GAP;

function highestRarity(outcomes: CrateRollOutcome[]) {
  return outcomes.reduce((best, o) =>
    COSMETIC_RARITY_META[o.skin.rarity].tierOrder > COSMETIC_RARITY_META[best.rarity].tierOrder ? o.skin : best,
    outcomes[0].skin
  );
}

export function CosmeticCrateView({
  profile,
  activeRobot,
  onOpenCrates,
  onEquipSkin,
  onPreviewSkin
}: {
  profile: PlayerProfile;
  activeRobot: RobotDesign;
  onOpenCrates: (crateId: CrateTier, count: 1 | 5 | 10) => CrateRollOutcome[] | null;
  onEquipSkin: (skin: SkinDef) => void;
  onPreviewSkin: (skin: SkinDef) => void;
}) {
  const [inspectCrate, setInspectCrate] = useState<CrateDef | null>(null);
  const [spinSession, setSpinSession] = useState<{
    crate: CrateDef;
    count: 1 | 5 | 10;
    outcomes: CrateRollOutcome[];
    totalCost: number;
    totalRefund: number;
    startedAt: number;
  } | null>(null);
  const [progressArr, setProgressArr] = useState<number[]>([]);
  const [spinDone, setSpinDone] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const openingLockRef = useRef(false);
  const lastTickIdxRef = useRef<number[]>([]);

  const ownedSet = useMemo(() => new Set(profile.unlockedSkinIds ?? []), [profile.unlockedSkinIds]);
  const equippedCompIds = useMemo(() => new Set(activeRobot.parts.map((p) => p.componentId)), [activeRobot.parts]);

  const startOpen = (crate: CrateDef, count: 1 | 5 | 10) => {
    if (openingLockRef.current) return;
    openingLockRef.current = true;
    try {
      const outcomes = onOpenCrates(crate.id, count);
      if (!outcomes || outcomes.length === 0) return;
      const totalCost = getCrateBundlePrice(crate, count);
      const totalRefund = outcomes.reduce((sum, o) => sum + o.refundCredits, 0);
      soundEngine.crateOpen();
      lastTickIdxRef.current = outcomes.map(() => -1);
      setProgressArr(outcomes.map(() => 0));
      setSpinDone(false);
      setSkipped(false);
      setSpinSession({ crate, count, outcomes, totalCost, totalRefund, startedAt: performance.now() });
    } finally {
      window.setTimeout(() => { openingLockRef.current = false; }, 320);
    }
  };

  // Drive silky vibrant fast->slow cubic-out roulette animation across 1, 5, or 10 reels simultaneously!
  useEffect(() => {
    if (!spinSession || spinDone || skipped) return;
    let raf = 0;
    const baseDur = spinSession.count === 1 ? 4400 : spinSession.count === 5 ? 4600 : 4800;
    const stagger = spinSession.count === 1 ? 0 : spinSession.count === 5 ? 240 : 140;

    const tick = (now: number) => {
      const elapsed = now - spinSession.startedAt;
      let allDone = true;
      const next = spinSession.outcomes.map((o, i) => {
        const localT = Math.max(0, Math.min(1, (elapsed - i * stagger) / baseDur));
        if (localT < 1) allDone = false;
        // Fast explosive start -> dramatic slow crawl onto center arrow!
        const eased = 1 - Math.pow(1 - localT, 4.15);
        // Play audible tick only on reel 0 (or final stopping reels) so multi-open stays crisp!
        const curCard = Math.floor(eased * o.winnerIndex);
        if (i === 0 && curCard !== lastTickIdxRef.current[i] && localT < 0.995) {
          lastTickIdxRef.current[i] = curCard;
          soundEngine.crateTick(0.88 + localT * 0.42);
        }
        return eased;
      });
      setProgressArr(next);
      if (allDone) {
        setSpinDone(true);
        const best = highestRarity(spinSession.outcomes);
        soundEngine.crateReveal(best.rarity);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [spinSession, spinDone, skipped]);

  const handleSkip = () => {
    if (!spinSession || spinDone) return;
    setSkipped(true);
    setProgressArr(spinSession.outcomes.map(() => 1));
    setSpinDone(true);
    soundEngine.crateReveal(highestRarity(spinSession.outcomes).rarity);
  };

  const compactReel = (spinSession?.count ?? 1) >= 5;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Crate Policy Banner */}
      <div className="mf-panel" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderLeft: '3px solid #ffb83d' }}>
        <div>
          <div className="font-display" style={{ fontSize: 15, fontWeight: 700, letterSpacing: '0.06em', color: '#ffb83d' }}>
            SUPPLY CASES — TRANSPARENT ODDS • 1× / 5× / 10× MULTI-OPEN
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            MECHFORGE Credits only (no real-money purchases). Every case lists all 20 pool skins and exact rarity odds before opening. Duplicate pulls convert automatically to {Math.round(DUPLICATE_SALVAGE_RATIO * 100)}% Credit salvage refund.
          </div>
        </div>
        <div className="mf-stat-chip" style={{ color: '#f2c057' }}>CASES OPENED: {profile.crateOpenCount ?? 0}</div>
      </div>

      {/* 4 Case Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
        {CRATES.map((crate) => {
          const p1 = getCrateBundlePrice(crate, 1);
          const p5 = getCrateBundlePrice(crate, 5);
          const p10 = getCrateBundlePrice(crate, 10);
          const ownedInPool = crate.skinIds.filter((id) => ownedSet.has(id)).length;
          return (
            <div
              key={crate.id}
              className={`mf-crate-card mf-crate-${crate.id}`}
              style={{
                padding: 16,
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                border: `1px solid ${crate.accentColor}88`,
                background: `linear-gradient(160deg, ${crate.accentColor}1c 0%, rgba(20,28,41,0.96) 45%, rgba(12,17,26,0.98) 100%)`,
                boxShadow: `0 10px 28px rgba(0,0,0,0.45), inset 0 1px 0 ${crate.accentColor}44`
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 7,
                      display: 'grid',
                      placeItems: 'center',
                      background: `linear-gradient(135deg, ${crate.accentColor}44, rgba(16,22,33,0.95))`,
                      border: `1.5px solid ${crate.accentColor}`,
                      boxShadow: `0 0 18px ${crate.accentColor}40`
                    }}
                  >
                    <Package size={24} color={crate.accentColor} />
                  </div>
                  <div>
                    <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: crate.accentColor, lineHeight: 1.1 }}>
                      {crate.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {crate.subtitle} • {ownedInPool}/20 Owned
                    </div>
                  </div>
                </div>
                <button className="mf-btn mf-btn-sm" onClick={() => setInspectCrate(crate)}>
                  <Eye size={12} /> Pool (20)
                </button>
              </div>

              <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>{crate.description}</p>

              {/* Exact Odds Breakdown Bars */}
              <div className="mf-surface" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div className="mf-section-label" style={{ fontSize: 9.5, marginBottom: 2 }}>Exact Drop Odds per Crate</div>
                {COSMETIC_RARITY_ORDER.map((rar) => {
                  const pct = crate.odds[rar];
                  const cnt = crate.counts[rar];
                  const meta = COSMETIC_RARITY_META[rar];
                  return (
                    <div key={rar} style={{ display: 'grid', gridTemplateColumns: '68px 1fr 64px', alignItems: 'center', gap: 6, opacity: pct > 0 ? 1 : 0.35 }}>
                      <span className="font-display" style={{ fontSize: 10.5, fontWeight: 700, color: meta.color }}>{meta.label}</span>
                      <div className="mf-bar-track" style={{ height: 6 }}>
                        <div className="mf-bar-fill" style={{ width: `${pct}%`, background: rar === 'mythical' ? 'linear-gradient(90deg,#ff5ec4,#38e8ff)' : meta.color }} />
                      </div>
                      <span className="font-mono" style={{ fontSize: 10, textAlign: 'right', color: 'var(--text-primary)' }}>{pct}% ({cnt})</span>
                    </div>
                  );
                })}
              </div>

              {/* 1x / 5x / 10x Multi-Open Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginTop: 'auto' }}>
                <button
                  className="mf-btn mf-btn-sm mf-btn-primary"
                  style={{ flexDirection: 'column', gap: 1, padding: '8px 6px' }}
                  disabled={profile.credits < p1}
                  onClick={() => startOpen(crate, 1)}
                >
                  <span>OPEN 1×</span>
                  <span className="font-mono" style={{ fontSize: 10, opacity: 0.9 }}>{p1} CR</span>
                </button>
                <button
                  className="mf-btn mf-btn-sm mf-btn-cyan"
                  style={{ flexDirection: 'column', gap: 1, padding: '8px 6px' }}
                  disabled={profile.credits < p5}
                  onClick={() => startOpen(crate, 5)}
                >
                  <span>OPEN 5×</span>
                  <span className="font-mono" style={{ fontSize: 10 }}>{p5} CR</span>
                </button>
                <button
                  className="mf-btn mf-btn-sm"
                  style={{
                    flexDirection: 'column',
                    gap: 1,
                    padding: '8px 6px',
                    borderColor: crate.accentColor,
                    background: `linear-gradient(135deg, ${crate.accentColor}30, rgba(28,38,56,0.94))`,
                    color: '#fff'
                  }}
                  disabled={profile.credits < p10}
                  onClick={() => startOpen(crate, 10)}
                >
                  <span>OPEN 10×</span>
                  <span className="font-mono" style={{ fontSize: 10, color: '#ffe08a' }}>{p10} CR</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inspect Full 20-Skin Pool Modal */}
      {inspectCrate && (
        <div className="mf-modal-backdrop" onClick={() => setInspectCrate(null)}>
          <div className="mf-modal" style={{ maxWidth: 960 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <div className="mf-section-label" style={{ color: inspectCrate.accentColor }}>COMPLETE 20-SKIN POOL</div>
                <h2 className="font-display" style={{ fontSize: 24, fontWeight: 700 }}>{inspectCrate.name}</h2>
              </div>
              <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setInspectCrate(null)}><X size={16} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 8 }}>
              {inspectCrate.skinIds.map((id) => {
                const skin = SKIN_BY_ID[id];
                if (!skin) return null;
                const meta = COSMETIC_RARITY_META[skin.rarity];
                const isOwned = ownedSet.has(skin.id);
                return (
                  <div
                    key={id}
                    className="mf-surface"
                    onClick={() => onPreviewSkin(skin)}
                    style={{ padding: 7, borderColor: meta.border, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}
                  >
                    <SkinThumbnail skin={skin} height={64} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                      <span className="font-display" style={{ fontSize: 11, fontWeight: 700, color: meta.color, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{skin.name}</span>
                      {isOwned && <Check size={12} color="#38e89e" />}
                    </div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {getComponent(skin.componentId).name}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIBRANT FAST -> SLOW ROULETTE OPENING MODAL (1x, 5x, AND 10x!) */}
      {spinSession && (
        <div className="mf-modal-backdrop" style={{ background: 'radial-gradient(circle at 50% 42%, rgba(255,110,199,0.22) 0%, rgba(16,24,40,0.92) 48%, rgba(4,6,12,0.97) 100%)', zIndex: 140 }}>
          <div className={`mf-roulette-shell ${spinDone ? 'done' : 'spinning'}`} style={{ width: '100%', maxWidth: compactReel ? 1140 : 960, maxHeight: '92vh', overflowY: 'auto' }}>
            {/* Top Flashing Lights Header */}
            <div className="mf-roulette-bulbs" aria-hidden="true">
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} className={`mf-bulb ${spinDone ? 'settled' : ''}`} style={{ animationDelay: `${(i % 6) * 0.12}s` }} />
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div className="mf-section-label" style={{ color: spinSession.crate.accentColor, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={13} />
                  {spinDone ? 'REWARD UNLOCKED!' : `ROLLING ${spinSession.count}× ${spinSession.crate.name.toUpperCase()}...`}
                </div>
                <h2 className="font-display" style={{ fontSize: 26, fontWeight: 700, letterSpacing: '0.08em' }}>
                  {spinDone ? `${spinSession.outcomes.length} SKIN${spinSession.outcomes.length > 1 ? 'S' : ''} RECEIVED` : 'MAY THE BEST DROP WIN'}
                </h2>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {!spinDone && (
                  <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={handleSkip}>
                    <Zap size={12} /> Skip Spin
                  </button>
                )}
                {spinDone && (
                  <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setSpinSession(null)}><X size={16} /></button>
                )}
              </div>
            </div>

            {/* Horizontal Rolling Lanes with Center Arrow Pointers */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: spinSession.count === 10 ? '1fr 1fr' : '1fr',
                gap: compactReel ? 8 : 14
              }}
            >
              {spinSession.outcomes.map((outcome, laneIdx) => {
                const prog = progressArr[laneIdx] ?? 0;
                const startCard = 3; // start on index 3 so left side of reel is already full of cards
                const jitter = ((laneIdx * 37) % 19 - 9) * 1.2;
                const curCardPos = startCard + prog * (outcome.winnerIndex - startCard);
                const offsetPx = curCardPos * CARD_STEP + CARD_W / 2 + prog * jitter;
                const laneH = compactReel ? 82 : 142;
                const meta = COSMETIC_RARITY_META[outcome.skin.rarity];
                return (
                  <div
                    key={laneIdx}
                    data-lane={laneIdx}
                    data-winner={outcome.skin.name}
                    data-settled={spinDone ? 'true' : 'false'}
                    className={`mf-reel-viewport ${spinDone ? 'mf-reel-landed' : ''}`}
                    style={{
                      height: laneH,
                      borderColor: spinDone ? meta.color : spinSession.crate.accentColor,
                      boxShadow: spinDone ? `0 0 22px ${meta.glow}` : undefined
                    }}
                  >
                    {/* Top & Bottom Center Arrow Indicator */}
                    <div className="mf-reel-arrow-top" />
                    <div className="mf-reel-center-line" />
                    <div className="mf-reel-arrow-bottom" />

                    {/* Rolling Strip (anchored at viewport left: 50%, pure px translate3d so winner centers dead-on!) */}
                    <div
                      className="mf-reel-strip"
                      style={{
                        gap: CARD_GAP,
                        width: ROULETTE_STRIP_LEN * CARD_STEP - CARD_GAP,
                        transform: `translate3d(${-offsetPx}px, 0, 0)`
                      }}
                    >
                      {outcome.reelStrip.map((item, ci) => {
                        const im = COSMETIC_RARITY_META[item.rarity];
                        const isWin = spinDone && ci === outcome.winnerIndex;
                        return (
                          <div
                            key={`${laneIdx}_${ci}`}
                            className={`mf-reel-item ${isWin ? 'mf-reel-winner' : ''}`}
                            style={{
                              width: CARD_W,
                              height: laneH - 12,
                              borderColor: im.color,
                              background: item.rarity === 'mythical'
                                ? 'linear-gradient(155deg, rgba(255,80,190,0.48), rgba(22,30,52,0.96) 55%, rgba(56,232,255,0.42))'
                                : `linear-gradient(160deg, ${im.glow}, rgba(18,24,36,0.96) 65%)`,
                              boxShadow: isWin ? `0 0 26px ${im.color}, inset 0 0 18px ${im.glow}` : undefined
                            }}
                          >
                            <div style={{ width: '100%', height: compactReel ? 40 : 78, borderRadius: 3, overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
                              <SkinThumbnail skin={item} height={compactReel ? 38 : 74} />
                            </div>
                            <div className="font-display" style={{ fontSize: compactReel ? 9.5 : 11, fontWeight: 700, color: im.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', textAlign: 'center' }}>
                              {item.name}
                            </div>
                            {!compactReel && (
                              <div style={{ fontSize: 9, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {getComponent(item.componentId).name}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Settled Rewards Summary & Actions */}
            {spinDone && (
              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="mf-surface" style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {spinSession.outcomes.map((o, i) => {
                    const meta = COSMETIC_RARITY_META[o.skin.rarity];
                    const canEquip = equippedCompIds.has(o.skin.componentId);
                    return (
                      <div key={i} className="mf-surface" style={{ padding: '7px 10px', borderColor: meta.color, display: 'flex', alignItems: 'center', gap: 8, minWidth: 195 }}>
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: meta.color, boxShadow: `0 0 10px ${meta.color}`, flexShrink: 0 }} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color: meta.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {o.skin.name}
                          </div>
                          <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                            {o.isDuplicate ? `DUPLICATE • +${o.refundCredits} CR REFUND` : `NEW • ${meta.label.toUpperCase()}`}
                          </div>
                        </div>
                        {canEquip && (
                          <button className="mf-btn mf-btn-sm mf-btn-primary" style={{ padding: '3px 7px', fontSize: 9.5 }} onClick={() => onEquipSkin(o.skin)}>
                            Equip
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <div className="font-mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Spent <b style={{ color: '#ffb83d' }}>{spinSession.totalCost} CR</b>
                    {spinSession.totalRefund > 0 && <> • Salvage Refund <b style={{ color: '#4fe0a0' }}>+{spinSession.totalRefund} CR</b></>}
                    {' '}• Balance <b style={{ color: '#f2c057' }}>{profile.credits} CR</b>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="mf-btn mf-btn-sm mf-btn-primary" disabled={profile.credits < getCrateBundlePrice(spinSession.crate, spinSession.count)} onClick={() => startOpen(spinSession.crate, spinSession.count)}>
                      Open {spinSession.count}× Again
                    </button>
                    <button className="mf-btn mf-btn-sm" onClick={() => setSpinSession(null)}>Done</button>
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Flashing Lights Footer */}
            <div className="mf-roulette-bulbs" style={{ marginTop: 12, marginBottom: 0 }} aria-hidden="true">
              {Array.from({ length: 18 }).map((_, i) => (
                <span key={i} className={`mf-bulb ${spinDone ? 'settled' : ''}`} style={{ animationDelay: `${((i + 3) % 6) * 0.12}s` }} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
