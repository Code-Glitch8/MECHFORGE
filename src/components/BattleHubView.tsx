import { useEffect, useMemo, useRef, useState } from 'react';
import { ARENAS } from '../game/arenas';
import { soundEngine } from '../game/audio';
import { BOT_DIFFICULTY_ORDER, getBotPreset } from '../game/bots';
import { getComponent } from '../game/catalog';
import { getWsUrl } from '../game/cryptoStore';
import { computeRobotStats, ensureAbilitySlots, getTuningVal } from '../game/stats';
import type { ArenaId, BotDifficulty, MatchMode, PlayerProfile, RobotDesign } from '../game/types';
import {
  AlertTriangle,
  Bot,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  History,
  MapPin,
  Radio,
  Swords,
  Users,
  X
} from 'lucide-react';
import { BattleModeScene, type CarouselModeId } from './BattleModeScene';
import type { OnlineMatchSession } from './ManualArenaView';

export interface LaunchManualMatch {
  matchId: string;
  mode: MatchMode;
  arenaId: ArenaId;
  botDifficulty?: BotDifficulty;
  tutorialMode?: boolean;
  online?: OnlineMatchSession | null;
}

interface RoomState {
  code: string;
  mode: 'private_1v1' | 'private_ffa';
  arenaId: ArenaId;
  durationSec: number;
  hostId: string;
  requiredPlayers: number;
  players: { id: string; name: string; robotName: string; ready: boolean }[];
}

interface BattleHubViewProps {
  profile: PlayerProfile;
  activeRobot: RobotDesign;
  onStartMatch: (cfg: LaunchManualMatch) => void;
  onOpenGarage: () => void;
  onToast: (msg: string, tone?: 'ok' | 'danger' | 'cyan') => void;
}

function buildSummaryStats(design: RobotDesign) {
  const st = computeRobotStats(design);
  const pPart = design.parts.find((p) => p.slotRole === 'primary') ?? null;
  const sPart = design.parts.find((p) => p.slotRole === 'secondary') ?? null;
  const pDef = pPart ? getComponent(pPart.componentId) : null;
  const sDef = sPart ? getComponent(sPart.componentId) : null;
  const pFreq = pPart ? getTuningVal(pPart, 'firing_frequency', getTuningVal(pPart, 'pulse_frequency', getTuningVal(pPart, 'attack_interval', 55))) : 55;
  const pPwr = pPart ? getTuningVal(pPart, 'energy_per_shot', getTuningVal(pPart, 'projectile_strength', getTuningVal(pPart, 'impact_strength', 55))) : 55;
  const sFreq = sPart ? getTuningVal(sPart, 'firing_frequency', getTuningVal(sPart, 'pulse_frequency', getTuningVal(sPart, 'attack_interval', 55))) : 55;
  const sPwr = sPart ? getTuningVal(sPart, 'energy_per_shot', getTuningVal(sPart, 'projectile_strength', getTuningVal(sPart, 'impact_strength', 55))) : 55;

  const slots = ensureAbilitySlots(design);
  const abMap = new Map(st.availableAbilities.map((a) => [a.id, a]));
  const abilities = [slots.slot1, slots.slot2, slots.slot3, slots.slot4].map((id) => {
    const ab = id ? abMap.get(id) ?? null : null;
    if (!ab) return null;
    const srcPart = design.parts.find((p) => p.componentId === ab.sourceComponentId);
    return { ...ab, sourceUid: srcPart?.uid ?? null };
  });
  const partSeeds = design.parts
    .filter((p) => p.slotRole !== 'chassis')
    .map((p) => {
      const def = getComponent(p.componentId);
      return {
        uid: p.uid,
        componentId: p.componentId,
        slotRole: p.slotRole,
        mountId: p.mountId,
        category: def.category,
        label: def.name,
        durability: Math.max(55, Math.round(def.durability)),
        coolingCapacity: def.coolingCapacity ?? 0,
        energyOutput: def.energyOutput ?? 0,
        shieldStrength: def.shieldStrength ?? 0,
        damageReduction: def.damageReduction ?? 0,
        armorBonus: def.armorBonus ?? 0,
        statModifiers: def.statModifiers ?? null,
        hasRadar: Boolean(def.detectionRange)
      };
    });
  return {
    totalMass: st.totalMass,
    stability: st.stability,
    coreDurability: st.coreDurability,
    maxShield: st.maxShield,
    energyCapacity: st.energyCapacity,
    energyRegen: st.energyRegen,
    coolingEfficiency: st.coolingEfficiency,
    movementSpeed: st.movementSpeed,
    acceleration: st.acceleration,
    jumpPower: st.jumpPower,
    canFly: st.canFly,
    flightCeiling: st.flightCeiling,
    canHover: st.canHover,
    isAmphibious: st.isAmphibious,
    hasMagnetic: st.hasMagnetic,
    hasRadar: st.hasRadar,
    modifiers: st.modifiers,
    primaryUid: pPart?.uid ?? null,
    primaryId: pDef?.id ?? null,
    primaryDmg: pDef ? Math.round((pDef.damage ?? 25) * (0.85 + pPwr * 0.0035)) : 25,
    primaryCd: pDef ? Math.max(0.24, (pDef.cooldown ?? 0.9) * (1.2 - pFreq * 0.004)) : 0.9,
    primarySpeed: pDef?.projectileSpeed ?? 44,
    primaryEnergy: pDef ? pDef.energyCost * st.modifiers.energyCostMult : 8,
    primaryHeat: pDef?.heatGeneration ?? 5,
    primaryKind: pDef?.weaponKind ?? 'pulse',
    primaryMelee: Boolean(pDef?.isMelee),
    primaryAoe: pDef?.aoeRadius ?? 0,
    secondaryUid: sPart?.uid ?? null,
    secondaryId: sDef?.id ?? null,
    secondaryDmg: sDef ? Math.round((sDef.damage ?? 28) * (0.85 + sPwr * 0.0035)) : 0,
    secondaryCd: sDef ? Math.max(0.28, (sDef.cooldown ?? 1.4) * (1.2 - sFreq * 0.004)) : 1.4,
    secondarySpeed: sDef?.projectileSpeed ?? 36,
    secondaryEnergy: sDef ? sDef.energyCost * st.modifiers.energyCostMult : 12,
    secondaryHeat: sDef?.heatGeneration ?? 8,
    secondaryKind: sDef?.weaponKind ?? 'rocket',
    secondaryMelee: Boolean(sDef?.isMelee),
    secondaryAoe: sDef?.aoeRadius ?? 0,
    abilities,
    partSeeds
  };
}

const MODE_LIST: {
  id: CarouselModeId;
  title: string;
  subtitle: string;
  tag: string;
  accent: string;
  desc: string;
  icon: typeof Swords;
}[] = [
  {
    id: 'quick_1v1',
    title: 'QUICK DUEL',
    subtitle: '1v1',
    tag: 'VERSUS',
    accent: '#e69d1e',
    desc: 'Direct head-to-head mech duel against another pilot.',
    icon: Swords
  },
  {
    id: 'ffa_4p',
    title: 'FREE FOR ALL',
    subtitle: '1v1v1v1',
    tag: '4-PLAYER',
    accent: '#f07148',
    desc: 'Four-player chaotic arena brawl. No teams — last surviving mech takes first.',
    icon: Users
  },
  {
    id: 'private',
    title: 'PRIVATE MATCH',
    subtitle: 'CUSTOM ROOM',
    tag: 'ROOM CODE',
    accent: '#48b89f',
    desc: 'Create or join invite-only 1v1 or 4-player FFA lobbies with custom arena rules.',
    icon: Users
  },
  {
    id: 'practice',
    title: 'PRACTICE MODE',
    subtitle: 'TRAINING & BOTS',
    tag: 'TRAINING',
    accent: '#e5be4f',
    desc: 'Train solo against armor dummies or duel a predefined Bot from Low to High difficulty.',
    icon: Crosshair
  }
];

export function BattleHubView({
  profile,
  activeRobot,
  onStartMatch,
  onOpenGarage,
  onToast
}: BattleHubViewProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedArena, setSelectedArena] = useState<ArenaId>('cinder_basin');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('low');
  const [privateMode, setPrivateMode] = useState<'private_1v1' | 'private_ffa'>('private_1v1');
  const [durationSec, setDurationSec] = useState(150);
  const [joinCode, setJoinCode] = useState('');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [queueInfo, setQueueInfo] = useState<{ mode: 'quick_1v1' | 'ffa_4p'; count: number; needed: number } | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const handedOffRef = useRef(false);

  const stats = useMemo(() => computeRobotStats(activeRobot), [activeRobot]);
  const botPreset = useMemo(() => getBotPreset(botDifficulty), [botDifficulty]);
  const currentMode = MODE_LIST[selectedIdx];
  const prevIdx = (selectedIdx - 1 + MODE_LIST.length) % MODE_LIST.length;
  const nextIdx = (selectedIdx + 1) % MODE_LIST.length;

  const shiftMode = (delta: number) => {
    setSelectedIdx((prev) => (prev + delta + MODE_LIST.length) % MODE_LIST.length);
    soundEngine.modeSwitch();
  };

  // ArrowLeft / ArrowRight carousel switching (ignoring active text inputs!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (room || queueInfo) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); shiftMode(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); shiftMode(1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [room, queueInfo]);

  useEffect(() => {
    handedOffRef.current = false;
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(getWsUrl());
      wsRef.current = ws;
      ws.onopen = () => {
        setWsConnected(true);
        ws?.send(JSON.stringify({ type: 'hello', playerId: profile.profileId }));
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'queued') {
            setQueueInfo({ mode: msg.mode, count: msg.count, needed: msg.needed });
          } else if (msg.type === 'room_update') {
            setRoom({
              code: msg.code, mode: msg.mode, arenaId: msg.arenaId,
              durationSec: msg.durationSec, hostId: msg.hostId,
              requiredPlayers: msg.requiredPlayers, players: msg.players
            });
          } else if (msg.type === 'room_error') {
            onToast(msg.error || 'Room error', 'danger');
          } else if (msg.type === 'match_init' && ws) {
            handedOffRef.current = true;
            setQueueInfo(null);
            setRoom(null);
            onStartMatch({
              matchId: msg.matchId,
              mode: msg.mode,
              arenaId: msg.arenaId,
              online: { ws, matchId: msg.matchId, yourId: msg.yourId, roster: msg.roster }
            });
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => setWsConnected(false);
    } catch {
      setWsConnected(false);
    }
    return () => {
      if (!handedOffRef.current) ws?.close();
    };
  }, [profile.profileId]);

  const guardReady = () => {
    if (!stats.isValid) {
      onToast('Fix robot compatibility errors in Garage before deploying.', 'danger');
      return false;
    }
    return true;
  };

  const joinQueue = (mode: 'quick_1v1' | 'ffa_4p') => {
    if (!guardReady()) return;
    if (!wsConnected || !wsRef.current || wsRef.current.readyState !== 1) {
      onToast('Live matchmaking server is unavailable here. Use Practice Mode to pilot now!', 'danger');
      return;
    }
    soundEngine.click();
    wsRef.current.send(JSON.stringify({
      type: 'queue_join',
      mode,
      playerId: profile.profileId,
      name: profile.username,
      design: activeRobot,
      summaryStats: buildSummaryStats(activeRobot),
      arenaId: selectedArena
    }));
  };

  const createPrivateRoom = () => {
    if (!guardReady()) return;
    if (!wsConnected || !wsRef.current || wsRef.current.readyState !== 1) {
      onToast('Match server offline — cannot create an online room code.', 'danger');
      return;
    }
    soundEngine.click();
    wsRef.current.send(JSON.stringify({
      type: 'create_room',
      mode: privateMode,
      arenaId: selectedArena,
      durationSec,
      playerId: profile.profileId,
      name: profile.username,
      design: activeRobot,
      summaryStats: buildSummaryStats(activeRobot)
    }));
  };

  const joinPrivateRoom = () => {
    if (!guardReady()) return;
    const code = joinCode.trim().toUpperCase();
    if (!code || !wsRef.current || wsRef.current.readyState !== 1) {
      onToast('Enter a valid room code while connected to the match server.', 'danger');
      return;
    }
    wsRef.current.send(JSON.stringify({
      type: 'join_room',
      code,
      playerId: profile.profileId,
      name: profile.username,
      design: activeRobot,
      summaryStats: buildSummaryStats(activeRobot)
    }));
  };

  const selectedArenaDef = ARENAS.find((a) => a.id === selectedArena) ?? ARENAS[0];
  const meInRoom = room?.players.find((p) => p.id === profile.profileId);
  const PrevMode = MODE_LIST[prevIdx];
  const NextMode = MODE_LIST[nextIdx];

  return (
    <div style={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', background: '#090d16' }}>
      {/* Hero Cinematic 3D Carousel Stage */}
      <div style={{ position: 'relative', minHeight: 495, flex: '1 0 495px', overflow: 'hidden', borderBottom: '1px solid rgba(148,163,184,0.18)' }}>
        <BattleModeScene
          mode={currentMode.id}
          privateMode={privateMode}
          arenaId={selectedArena}
          activeRobot={activeRobot}
        />

        {/* Soft edge vignette for high-contrast UI legibility */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(7,10,18,0.68) 0%, rgba(7,10,18,0.08) 38%, rgba(7,10,18,0.28) 65%, rgba(7,10,18,0.92) 100%)',
            pointerEvents: 'none'
          }}
        />

        {/* Top bar inside stage */}
        <div style={{ position: 'relative', zIndex: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 10, letterSpacing: '0.26em', color: currentMode.accent, fontWeight: 800 }}>DEPLOY // MODE SELECT</div>
            <div style={{ fontSize: 13, color: '#e2e8f0', marginTop: 2 }}>
              Piloting <b style={{ color: '#ffb83d' }}>{activeRobot.name}</b> • {stats.archetype} • {stats.movementSpeed} m/s
              {stats.canFly && <span style={{ color: '#38bdf8' }}> • FLIGHT {stats.flightCeiling}m</span>}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className={`mf-badge ${wsConnected ? 'mf-tag-ok' : 'mf-tag-warn'}`}>
              <span className={`mf-dot ${wsConnected ? 'mf-dot-ok' : 'mf-dot-amber'}`} />
              {wsConnected ? 'MATCH SERVER ONLINE' : 'OFFLINE — PRACTICE READY'}
            </span>
            {!stats.isValid && (
              <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={onOpenGarage}>
                <AlertTriangle size={13} /> Fix Errors
              </button>
            )}
          </div>
        </div>

        {/* Left / Right Peeking Mode Tabs + Arrow Buttons */}
        <button
          onClick={() => shiftMode(-1)}
          aria-label={`Previous mode: ${PrevMode.title}`}
          style={{
            position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', zIndex: 6,
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 16px', borderRadius: 8,
            background: 'rgba(10,16,28,0.68)', backdropFilter: 'blur(8px)',
            border: `1px solid ${PrevMode.accent}55`, color: '#cbd5e1', cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <ChevronLeft size={22} color={PrevMode.accent} />
          <div style={{ textAlign: 'left', display: 'none' }} className="mf-peek-label" />
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 9, letterSpacing: '0.16em', color: PrevMode.accent, fontWeight: 800 }}>{PrevMode.subtitle}</div>
            <div className="font-display" style={{ fontSize: 13, fontWeight: 700, opacity: 0.88 }}>{PrevMode.title}</div>
          </div>
        </button>

        <button
          onClick={() => shiftMode(1)}
          aria-label={`Next mode: ${NextMode.title}`}
          style={{
            position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', zIndex: 6,
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 16px', borderRadius: 8,
            background: 'rgba(10,16,28,0.68)', backdropFilter: 'blur(8px)',
            border: `1px solid ${NextMode.accent}55`, color: '#cbd5e1', cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 9, letterSpacing: '0.16em', color: NextMode.accent, fontWeight: 800 }}>{NextMode.subtitle}</div>
            <div className="font-display" style={{ fontSize: 13, fontWeight: 700, opacity: 0.88 }}>{NextMode.title}</div>
          </div>
          <ChevronRight size={22} color={NextMode.accent} />
        </button>

        {/* Bottom-centered Active Mode Action Deck */}
        <div
          style={{
            position: 'absolute', left: '50%', bottom: 18, transform: 'translateX(-50%)',
            zIndex: 6, width: 'min(740px, calc(100% - 40px))',
            background: 'rgba(10, 15, 26, 0.78)', backdropFilter: 'blur(12px)',
            border: `1px solid ${currentMode.accent}66`,
            borderTop: `3px solid ${currentMode.accent}`,
            borderRadius: 10, padding: '16px 22px',
            boxShadow: `0 18px 48px rgba(0,0,0,0.58), 0 0 32px ${currentMode.accent}22`
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 280px', minWidth: 230 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span className="mf-badge" style={{ borderColor: currentMode.accent, color: currentMode.accent, background: `${currentMode.accent}18` }}>
                  {currentMode.tag}
                </span>
                <span style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.14em' }}>
                  {currentMode.subtitle}
                </span>
              </div>
              <div className="font-display" style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.06em', lineHeight: 1.05, color: '#f8fafc' }}>
                {currentMode.title}
              </div>
              <p style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 4, lineHeight: 1.35 }}>
                {currentMode.desc}
              </p>
            </div>

            {/* Mode-specific action area */}
            <div style={{ flex: '0 1 auto', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', minWidth: 220 }}>
              {currentMode.id === 'quick_1v1' && (
                <button
                  className="mf-btn mf-btn-primary"
                  style={{ padding: '12px 28px', fontSize: 14, fontWeight: 800, letterSpacing: '0.12em', minWidth: 210 }}
                  onClick={() => joinQueue('quick_1v1')}
                >
                  <Swords size={16} /> QUEUE QUICK 1v1
                </button>
              )}

              {currentMode.id === 'ffa_4p' && (
                <button
                  className="mf-btn mf-btn-primary"
                  style={{ padding: '12px 28px', fontSize: 14, fontWeight: 800, letterSpacing: '0.12em', minWidth: 210, borderColor: '#f07148' }}
                  onClick={() => joinQueue('ffa_4p')}
                >
                  <Users size={16} /> QUEUE 4P FFA
                </button>
              )}

              {currentMode.id === 'private' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 265 }}>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      className={`mf-btn mf-btn-sm ${privateMode === 'private_1v1' ? 'mf-btn-cyan' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => { setPrivateMode('private_1v1'); soundEngine.modeSwitch(); }}
                    >
                      1v1
                    </button>
                    <button
                      className={`mf-btn mf-btn-sm ${privateMode === 'private_ffa' ? 'mf-btn-cyan' : ''}`}
                      style={{ flex: 1 }}
                      onClick={() => { setPrivateMode('private_ffa'); soundEngine.modeSwitch(); }}
                    >
                      1v1v1v1
                    </button>
                  </div>
                  <button className="mf-btn mf-btn-primary mf-btn-sm" onClick={createPrivateRoom}>
                    Create Room ({privateMode === 'private_ffa' ? '4P' : '1v1'})
                  </button>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <input
                      className="mf-input font-mono"
                      style={{ padding: '5px 8px', fontSize: 11.5 }}
                      placeholder="MF-XXXX"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                    />
                    <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={joinPrivateRoom}>Join</button>
                  </div>
                </div>
              )}

              {currentMode.id === 'practice' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 270 }}>
                  <button
                    className="mf-btn mf-btn-primary"
                    style={{ padding: '10px 20px', fontSize: 13, fontWeight: 800, letterSpacing: '0.1em', width: '100%' }}
                    onClick={() => {
                      if (!guardReady()) return;
                      soundEngine.click();
                      onStartMatch({
                        matchId: `prac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
                        mode: 'practice',
                        arenaId: selectedArena
                      });
                    }}
                  >
                    <Crosshair size={15} /> ENTER TRAINING ARENA
                  </button>
                  <button
                    className="mf-btn mf-btn-cyan"
                    style={{ padding: '10px 20px', fontSize: 13, fontWeight: 800, letterSpacing: '0.1em', width: '100%', borderColor: botPreset.badgeColor }}
                    onClick={() => {
                      if (!guardReady()) return;
                      soundEngine.click();
                      onStartMatch({
                        matchId: `bot_${botDifficulty}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                        mode: 'bot',
                        arenaId: selectedArena,
                        botDifficulty
                      });
                    }}
                  >
                    <Bot size={15} /> PLAY BOT — {botPreset.name}
                  </button>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                    {BOT_DIFFICULTY_ORDER.map((diff) => {
                      const p = getBotPreset(diff);
                      const active = botDifficulty === diff;
                      return (
                        <button
                          key={diff}
                          className="mf-btn mf-btn-sm"
                          onClick={() => { setBotDifficulty(diff); soundEngine.click(); }}
                          style={{
                            borderColor: active ? p.badgeColor : 'rgba(148,163,184,0.28)',
                            background: active ? `${p.badgeColor}26` : 'rgba(12,18,28,0.8)',
                            color: active ? p.badgeColor : '#94a3b8',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            fontSize: 10.5
                          }}
                        >
                          {diff}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#cbd5e1', textAlign: 'center', lineHeight: 1.3 }}>
                    <b style={{ color: botPreset.badgeColor }}>{botPreset.title}:</b> {botPreset.description}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Clickable Mode Tabs & Indicators */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            {MODE_LIST.map((m, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={m.id}
                  onClick={() => { setSelectedIdx(idx); soundEngine.modeSwitch(); }}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 999,
                    border: `1px solid ${active ? m.accent : 'rgba(148,163,184,0.22)'}`,
                    background: active ? `${m.accent}24` : 'transparent',
                    color: active ? '#f8fafc' : '#94a3b8',
                    fontSize: 10.5,
                    fontWeight: 800,
                    letterSpacing: '0.09em',
                    cursor: 'pointer'
                  }}
                >
                  {m.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Arena Selection & Match History Strip Below Stage */}
      <div style={{ padding: 20, maxWidth: 1380, width: '100%', margin: '0 auto', display: 'grid', gridTemplateColumns: '1.7fr 1fr', gap: 16, alignItems: 'start' }}>
        <div className="mf-panel" style={{ padding: 16 }}>
          <div className="font-display" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <MapPin size={16} color="#e69d1e" /> Select Combat Arena ({ARENAS.length} Arenas)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
            {ARENAS.map((a) => {
              const active = selectedArena === a.id;
              return (
                <button
                  key={a.id}
                  onClick={() => { setSelectedArena(a.id); soundEngine.click(); }}
                  style={{
                    textAlign: 'left', padding: 12, borderRadius: 5,
                    border: `1px solid ${active ? a.accentColor : 'var(--border-subtle)'}`,
                    background: active ? `linear-gradient(135deg, ${a.skyBottom}88 0%, rgba(15,21,29,0.95) 100%)` : 'rgba(18,25,34,0.85)',
                    display: 'flex', flexDirection: 'column', gap: 4
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="font-display" style={{ fontSize: 14, fontWeight: 700 }}>{a.name}</span>
                    {a.ringOut && <span className="mf-badge mf-tag-danger" style={{ fontSize: 9 }}>DROP EDGE</span>}
                  </div>
                  <div style={{ fontSize: 10, color: a.accentColor, fontWeight: 600 }}>{a.environment}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{a.description}</div>
                </button>
              );
            })}
          </div>
          <div className="mf-surface" style={{ padding: 10, marginTop: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
            <b style={{ color: selectedArenaDef.accentColor }}>{selectedArenaDef.name} Tip:</b> {selectedArenaDef.tacticalTip}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="mf-panel" style={{ padding: 16 }}>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Match Duration (Private Rooms)</div>
            <select className="mf-select" value={durationSec} onChange={(e) => setDurationSec(Number(e.target.value))}>
              <option value={90}>90 Seconds (Fast Duel)</option>
              <option value={150}>150 Seconds (Standard)</option>
              <option value={210}>210 Seconds (Extended FFA)</option>
            </select>
          </div>

          <div className="mf-panel" style={{ padding: 16 }}>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <History size={15} color="var(--text-muted)" /> Match History
            </div>
            {profile.matchHistory.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No completed matches yet. Enter Practice or Queue 1v1/FFA!</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {profile.matchHistory.slice(0, 6).map((m) => (
                  <div key={m.id} className="mf-surface" style={{ padding: '7px 10px', fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <span className={`mf-badge ${m.placement === 1 ? 'mf-tag-ok' : 'mf-rarity-common'}`} style={{ marginRight: 6 }}>#{m.placement}</span>
                      <b>{m.mode.replace('_', ' ').toUpperCase()}</b>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{m.duration}s • {m.kills} K • {m.damageDealt} DMG</div>
                    </div>
                    <span className="font-mono" style={{ color: '#f2c057', fontSize: 11 }}>+{m.creditsEarned} CR</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Matchmaking Queue Overlay */}
      {queueInfo && (
        <div className="mf-modal-backdrop">
          <div className="mf-modal" style={{ maxWidth: 420, textAlign: 'center' }}>
            <Radio size={34} color="#e69d1e" style={{ marginBottom: 8 }} />
            <h3 className="font-display" style={{ fontSize: 22, fontWeight: 700 }}>
              {queueInfo.mode === 'ffa_4p' ? '1v1v1v1 FFA QUEUE' : 'QUICK 1v1 QUEUE'}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '8px 0 16px' }}>
              Players in queue: <b>{queueInfo.count} / {queueInfo.needed}</b>
            </p>
            <button
              className="mf-btn mf-btn-danger"
              onClick={() => {
                wsRef.current?.send(JSON.stringify({ type: 'queue_cancel', playerId: profile.profileId }));
                setQueueInfo(null);
              }}
            >
              Cancel Queue
            </button>
          </div>
        </div>
      )}

      {/* Private Room Lobby Modal */}
      {room && (
        <div className="mf-modal-backdrop">
          <div className="mf-modal" style={{ maxWidth: 560 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div className="mf-section-label">Private Room Lobby ({room.mode === 'private_ffa' ? '1v1v1v1 FFA' : '1v1'})</div>
                <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#67d9a3', letterSpacing: '0.14em' }}>
                  {room.code}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="mf-btn mf-btn-sm" onClick={() => { navigator.clipboard?.writeText(room.code); onToast('Room code copied!', 'cyan'); }}>
                  <Copy size={12} /> Copy
                </button>
                <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={() => { wsRef.current?.send(JSON.stringify({ type: 'room_leave' })); setRoom(null); }}>
                  <X size={13} />
                </button>
              </div>
            </div>

            {room.hostId === profile.profileId && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                <select className="mf-select" value={room.mode} onChange={(e) => wsRef.current?.send(JSON.stringify({ type: 'room_config', mode: e.target.value }))}>
                  <option value="private_1v1">Mode: 1v1 Duel</option>
                  <option value="private_ffa">Mode: 1v1v1v1 FFA</option>
                </select>
                <select className="mf-select" value={room.arenaId} onChange={(e) => wsRef.current?.send(JSON.stringify({ type: 'room_config', arenaId: e.target.value }))}>
                  {ARENAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
              {room.players.map((p) => (
                <div key={p.id} className="mf-surface" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <b>{p.name}</b> {p.id === room.hostId && <span className="mf-badge mf-rarity-epic">HOST</span>}
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Robot: {p.robotName}</div>
                  </div>
                  <span className={`mf-badge ${p.ready ? 'mf-tag-ok' : 'mf-rarity-common'}`}>{p.ready ? 'READY' : 'NOT READY'}</span>
                </div>
              ))}
              {room.players.length < room.requiredPlayers && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: 8 }}>
                  Waiting for {room.requiredPlayers - room.players.length} more player(s) to join with code {room.code}...
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                className={`mf-btn ${meInRoom?.ready ? '' : 'mf-btn-cyan'}`}
                onClick={() => wsRef.current?.send(JSON.stringify({ type: 'room_ready', ready: !meInRoom?.ready, design: activeRobot, summaryStats: buildSummaryStats(activeRobot) }))}
              >
                {meInRoom?.ready ? 'Cancel Ready' : 'Ready Up'}
              </button>
              {room.hostId === profile.profileId && (
                <button
                  className="mf-btn mf-btn-primary"
                  disabled={room.players.length < room.requiredPlayers || !room.players.every((p) => p.ready)}
                  onClick={() => wsRef.current?.send(JSON.stringify({ type: 'room_start' }))}
                >
                  Start Match
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
