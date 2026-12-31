import { useEffect, useRef, useState } from 'react';
import { ARENAS } from '../game/arenas';
import { soundEngine } from '../game/audio';
import { getComponent } from '../game/catalog';
import { getWsUrl } from '../game/cryptoStore';
import { computeRobotStats, ensureAbilitySlots, getTuningVal } from '../game/stats';
import type { ArenaId, MatchMode, PlayerProfile, RobotDesign } from '../game/types';
import {
  AlertTriangle,
  Copy,
  Crosshair,
  History,
  MapPin,
  Radio,
  Swords,
  Trophy,
  Users,
  X
} from 'lucide-react';
import type { OnlineMatchSession } from './ManualArenaView';

export interface LaunchManualMatch {
  matchId: string;
  mode: MatchMode;
  arenaId: ArenaId;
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

export function BattleHubView({
  profile,
  activeRobot,
  onStartMatch,
  onOpenGarage,
  onToast
}: BattleHubViewProps) {
  const [selectedArena, setSelectedArena] = useState<ArenaId>('cinder_basin');
  const [privateMode, setPrivateMode] = useState<'private_1v1' | 'private_ffa'>('private_1v1');
  const [durationSec, setDurationSec] = useState(150);
  const [joinCode, setJoinCode] = useState('');
  const [room, setRoom] = useState<RoomState | null>(null);
  const [queueInfo, setQueueInfo] = useState<{ mode: 'quick_1v1' | 'ranked_1v1' | 'ffa_4p'; count: number; needed: number } | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const handedOffRef = useRef(false);

  const stats = computeRobotStats(activeRobot);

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

  const joinQueue = (mode: 'quick_1v1' | 'ranked_1v1' | 'ffa_4p') => {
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
      rating: profile.localRating,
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

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20, maxWidth: 1360, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '0.1em' }}>BATTLE MODES</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Piloting: <b style={{ color: '#ffb83d' }}>{activeRobot.name}</b> ({stats.archetype} • {stats.effectiveHp} EHP • {stats.movementSpeed} m/s)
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

      {/* 5 Battle Mode Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))', gap: 12, marginBottom: 20 }}>
        <div className="mf-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, borderTop: '2px solid #e69d1e' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Swords size={20} color="#e69d1e" />
            <span className="mf-badge mf-rarity-common">UNRANKED</span>
          </div>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>Quick Match — 1v1</div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>
            Direct 1v1 player duel against an available opponent. No rating change.
          </p>
          <button className="mf-btn mf-btn-primary mf-btn-sm" onClick={() => joinQueue('quick_1v1')}>Queue Quick 1v1</button>
        </div>

        <div className="mf-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, borderTop: '2px solid #38bdf8' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Trophy size={20} color="#38bdf8" />
            <span className="mf-badge mf-rarity-rare">RANKED • LOCAL</span>
          </div>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>Ranked — 1v1</div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>
            Matches locally reported ratings ({profile.localRating}); search range widens over wait time.
          </p>
          <button className="mf-btn mf-btn-cyan mf-btn-sm" onClick={() => joinQueue('ranked_1v1')}>Queue Ranked 1v1</button>
        </div>

        <div className="mf-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, borderTop: '2px solid #f07148' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Users size={20} color="#f07148" />
            <span className="mf-badge mf-rarity-epic">UNRANKED</span>
          </div>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>FREE FOR ALL — 1v1v1v1</div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>
            Four-Player Free-for-All elimination. No teams. Last surviving mech wins 1st–4th.
          </p>
          <button className="mf-btn mf-btn-primary mf-btn-sm" onClick={() => joinQueue('ffa_4p')}>Queue 4-Player FFA</button>
        </div>

        <div className="mf-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, borderTop: '2px solid #48b89f' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Users size={20} color="#48b89f" />
            <span className="mf-badge mf-tag-ok">UNRANKED</span>
          </div>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>Private Room</div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className={`mf-btn mf-btn-sm ${privateMode === 'private_1v1' ? 'mf-btn-cyan' : ''}`} style={{ flex: 1 }} onClick={() => setPrivateMode('private_1v1')}>1v1</button>
            <button className={`mf-btn mf-btn-sm ${privateMode === 'private_ffa' ? 'mf-btn-cyan' : ''}`} style={{ flex: 1 }} onClick={() => setPrivateMode('private_ffa')}>1v1v1v1</button>
          </div>
          <button className="mf-btn mf-btn-sm" onClick={createPrivateRoom}>Create Room</button>
          <div style={{ display: 'flex', gap: 4 }}>
            <input className="mf-input font-mono" style={{ padding: '4px 8px', fontSize: 11 }} placeholder="MF-XXXX" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} />
            <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={joinPrivateRoom}>Join</button>
          </div>
        </div>

        <div className="mf-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, borderTop: '2px solid #e5be4f' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Crosshair size={20} color="#e5be4f" />
            <span className="mf-badge mf-rarity-uncommon">UNRANKED</span>
          </div>
          <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>Practice Arena</div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', flex: 1 }}>
            Test manual movement, mouse aim, weapons, abilities, target dummies, and arena hazards solo.
          </p>
          <button
            className="mf-btn mf-btn-primary mf-btn-sm"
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
            Enter Practice
          </button>
        </div>
      </div>

      {/* 6 Combat Arenas Selector */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.65fr 1fr', gap: 16, alignItems: 'start' }}>
        <div className="mf-panel" style={{ padding: 16 }}>
          <div className="font-display" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <MapPin size={16} color="#e69d1e" /> Select Combat Arena ({ARENAS.length} Arenas)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(215px, 1fr))', gap: 10 }}>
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
              <History size={15} color="var(--text-muted)" /> Local Match History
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
              {queueInfo.mode === 'ffa_4p' ? '1v1v1v1 FFA QUEUE' : queueInfo.mode === 'ranked_1v1' ? 'RANKED 1v1 QUEUE' : 'QUICK 1v1 QUEUE'}
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '8px 0 16px' }}>
              Players in queue: <b>{queueInfo.count} / {queueInfo.needed}</b>
              {queueInfo.mode === 'ranked_1v1' && <><br />Searching near local rating {profile.localRating} (range widens gradually)</>}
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
