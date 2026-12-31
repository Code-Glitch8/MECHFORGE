import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './game/audio';
import { COMPONENTS, getComponent } from './game/catalog';
import { CRATES, rollCratesAtomic, type CrateRollOutcome } from './game/cosmeticEconomy';
import {
  createNewLocalProfile,
  deleteLocalProfile,
  loadEncryptedProfile,
  saveEncryptedProfile
} from './game/cryptoStore';
import { migrateRobotDesign } from './game/profileMigrations';
import { didRankUp } from './game/ranks';
import { SKINS } from './game/skins';
import { computeRobotStats, equipPartOnDesign } from './game/stats';
import type {
  AppView,
  ComponentDef,
  CrateTier,
  GameSettings,
  LocalFriend,
  MatchRecord,
  MatchStanding,
  PlayerProfile,
  RobotDesign,
  SkinDef
} from './game/types';
import {
  ChevronRight,
  Home,
  Layers,
  Package,
  Palette,
  Play,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  User,
  Users,
  Wrench
} from 'lucide-react';
import { BattleHubView, type LaunchManualMatch } from './components/BattleHubView';
import { BlueprintsView, FriendsView, ProfileView, RankingsView, SettingsView } from './components/CommunityViews';
import { GarageView } from './components/GarageView';
import { ManualArenaView } from './components/ManualArenaView';
import { MarketView } from './components/MarketView';
import { RobotViewport } from './components/RobotViewport';
import { SkinCollectionView } from './components/SkinCollectionView';

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Wrench }[] = [
  { id: 'menu', label: 'Home', icon: Home },
  { id: 'garage', label: 'Garage', icon: Wrench },
  { id: 'battle', label: 'Battle', icon: Swords },
  { id: 'market', label: 'Market', icon: ShoppingBag },
  { id: 'collection', label: 'Collection', icon: Palette },
  { id: 'blueprints', label: 'Blueprints', icon: Layers },
  { id: 'rankings', label: 'Rankings', icon: Trophy },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'settings', label: 'Settings', icon: Settings }
];

interface ToastItem {
  id: number;
  msg: string;
  tone?: 'ok' | 'danger' | 'cyan';
}

export function App() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [usernameInput, setUsernameInput] = useState('');
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [view, setView] = useState<AppView>('menu');
  const [activeMatch, setActiveMatch] = useState<LaunchManualMatch | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Ref-backed authoritative profile pointer so persistence side effects NEVER run inside React state updaters!
  const profileRef = useRef<PlayerProfile | null>(null);
  profileRef.current = profile;
  const completedMatchIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    loadEncryptedProfile().then(({ profile: loaded, error }) => {
      if (loaded) {
        soundEngine.enabled = loaded.settings.audioEnabled;
        soundEngine.volume = loaded.settings.sfxVolume;
        profileRef.current = loaded;
        // Seed completedMatchIdsRef from persisted history to guarantee zero double-awards even across re-mounts
        for (const rec of loaded.matchHistory ?? []) {
          completedMatchIdsRef.current.add(rec.id);
        }
        setProfile(loaded);
      } else if (error) {
        setLoadError(error);
      }
      setLoading(false);
    });
  }, []);

  const toast = useCallback((msg: string, tone: 'ok' | 'danger' | 'cyan' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, msg, tone }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const commitProfile = useCallback((next: PlayerProfile) => {
    profileRef.current = next;
    setProfile(next);
    saveEncryptedProfile(next).catch(() => {});
  }, []);

  const persistProfile = useCallback((updater: (p: PlayerProfile) => PlayerProfile) => {
    const current = profileRef.current;
    if (!current) return;
    const next = updater(current);
    if (next === current) return;
    commitProfile(next);
  }, [commitProfile]);

  const handleCreateProfile = async () => {
    const clean = usernameInput.trim();
    if (!clean) return;
    const p = await createNewLocalProfile(clean);
    profileRef.current = p;
    setProfile(p);
    setLoadError(null);
    toast(`Welcome, ${p.username}! Profile encrypted locally.`, 'ok');
  };

  const activeRobot = useMemo(() => {
    if (!profile) return null;
    return profile.robots.find((r) => r.id === profile.activeRobotId) ?? profile.robots[0];
  }, [profile]);

  const activeStats = useMemo(() => (activeRobot ? computeRobotStats(activeRobot) : null), [activeRobot]);

  if (loading) {
    return (
      <div className="mf-app" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="font-display" style={{ fontSize: 22, letterSpacing: '0.16em', color: '#ffb83d' }}>
          UNLOCKING LOCAL HANGAR...
        </div>
      </div>
    );
  }

  if (!profile || !activeRobot || !activeStats) {
    return (
      <div className="mf-app" style={{ display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="mf-panel" style={{ width: '100%', maxWidth: 460, padding: 28, textAlign: 'center', borderTop: '3px solid #ffb83d' }}>
          <div className="mf-brand-mark" style={{ width: 44, height: 44, fontSize: 22, margin: '0 auto 12px' }}>M</div>
          <h1 className="font-display" style={{ fontSize: 34, fontWeight: 700, letterSpacing: '0.14em' }}>MECHFORGE</h1>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', letterSpacing: '0.08em', textTransform: 'uppercase', margin: '6px 0 18px' }}>
            Build. Customize. Pilot. Compete.
          </p>
          {loadError && (
            <div className="mf-surface" style={{ padding: 10, fontSize: 12, color: '#f28585', marginBottom: 14 }}>
              {loadError}
            </div>
          )}
          <div style={{ textAlign: 'left', marginBottom: 14 }}>
            <label className="mf-section-label" style={{ display: 'block', marginBottom: 6 }}>Pilot Display Name</label>
            <input
              className="mf-input"
              maxLength={22}
              placeholder="Enter callsign (e.g. VANGUARD)"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleCreateProfile(); }}
            />
          </div>
          <button
            className="mf-btn mf-btn-primary mf-btn-lg"
            style={{ width: '100%', marginBottom: 14 }}
            disabled={!usernameInput.trim()}
            onClick={handleCreateProfile}
          >
            Initialize Local Profile
          </button>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={14} color="#38b87c" />
            Stored locally and encrypted on this device. No account or cloud database required.
          </div>
        </div>
      </div>
    );
  }

  const handleUpdateRobot = (design: RobotDesign) => {
    persistProfile((p) => ({ ...p, robots: p.robots.map((r) => (r.id === design.id ? design : r)) }));
  };

  const handleCreateRobot = (design: RobotDesign) => {
    const migrated = migrateRobotDesign(design);
    persistProfile((p) => ({
      ...p,
      robots: [...p.robots, migrated],
      activeRobotId: migrated.id,
      achievements: p.achievements.map((a) =>
        a.id === 'builder_4' ? { ...a, progress: p.robots.length + 1, unlocked: a.unlocked || p.robots.length + 1 >= a.target } : a
      )
    }));
  };

  const handleDuplicateRobot = (design: RobotDesign) => {
    // Remap part UIDs cleanly while preserving every single part's equipped skin!
    const oldCopy: RobotDesign = JSON.parse(JSON.stringify(design));
    const newSkinMap: Record<string, string> = {};
    const newParts = oldCopy.parts.map((pt) => {
      const nextUid = `${pt.slotRole}_${pt.componentId}_${Math.random().toString(36).slice(2, 7)}`;
      const skinId = oldCopy.partSkinIds?.[pt.uid];
      if (skinId) newSkinMap[nextUid] = skinId;
      return { ...pt, uid: nextUid };
    });
    const copy: RobotDesign = {
      ...oldCopy,
      id: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${design.name} B`,
      parts: newParts,
      partSkinIds: newSkinMap,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    handleCreateRobot(copy);
    toast(`Duplicated ${copy.name} with all skins intact`, 'cyan');
  };

  const handleDeleteRobot = (id: string) => {
    persistProfile((p) => {
      if (p.robots.length <= 1) return p;
      const nextList = p.robots.filter((r) => r.id !== id);
      return {
        ...p,
        robots: nextList,
        activeRobotId: p.activeRobotId === id ? nextList[0].id : p.activeRobotId,
        favoriteRobotId: p.favoriteRobotId === id ? nextList[0].id : p.favoriteRobotId
      };
    });
    toast('Robot removed.', 'ok');
  };

  const handleBuyComponent = (def: ComponentDef) => {
    const cur = profileRef.current;
    if (!cur || cur.unlockedParts.includes(def.id)) return;
    if (cur.credits < def.price) {
      toast(`Need ${def.price - cur.credits} more credits to unlock ${def.name}.`, 'danger');
      return;
    }
    soundEngine.buy();
    const nextUnlocked = [...cur.unlockedParts, def.id];
    commitProfile({
      ...cur,
      credits: cur.credits - def.price,
      unlockedParts: nextUnlocked,
      achievements: cur.achievements.map((a) =>
        a.id === 'collector_38' ? { ...a, progress: nextUnlocked.length, unlocked: a.unlocked || nextUnlocked.length >= a.target } : a
      )
    });
    toast(`Unlocked ${def.name}!`, 'ok');
  };

  const handleEquipFromMarket = (def: ComponentDef) => {
    soundEngine.equip();
    handleUpdateRobot(equipPartOnDesign(activeRobot, def.id));
    toast(`Equipped ${def.name} on ${activeRobot.name}`, 'cyan');
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    const cur = profileRef.current;
    if (!cur) return;
    const nextSettings = { ...cur.settings, ...patch };
    soundEngine.enabled = nextSettings.audioEnabled;
    soundEngine.volume = nextSettings.sfxVolume;
    commitProfile({ ...cur, settings: nextSettings });
  };

  const handleEquipPartSkin = (partUid: string, skinId: string) => {
    const cur = profileRef.current;
    if (!cur) return;
    const bot = cur.robots.find((r) => r.id === cur.activeRobotId) ?? cur.robots[0];
    if (!bot) return;
    soundEngine.equip();
    handleUpdateRobot({
      ...bot,
      updatedAt: Date.now(),
      partSkinIds: { ...(bot.partSkinIds ?? {}), [partUid]: skinId }
    });
    toast('Skin applied!', 'cyan');
  };

  const handleEquipSkinGlobal = (skin: SkinDef) => {
    const cur = profileRef.current;
    if (!cur) return;
    const bot = cur.robots.find((r) => r.id === cur.activeRobotId) ?? cur.robots[0];
    const targetPart = bot?.parts.find((p) => p.componentId === skin.componentId);
    if (!targetPart) {
      toast(`Equip ${getComponent(skin.componentId).name} on ${bot?.name ?? 'your mech'} first.`, 'danger');
      return;
    }
    handleEquipPartSkin(targetPart.uid, skin.id);
  };

  const handleOpenCrates = (crateId: CrateTier, count: 1 | 5 | 10): CrateRollOutcome[] | null => {
    const cur = profileRef.current;
    if (!cur) return null;
    const res = rollCratesAtomic(cur, crateId, count);
    if (res.error) {
      toast(res.error, 'danger');
      return null;
    }
    commitProfile(res.nextProfile);
    return res.outcomes;
  };

  const handleSaveBlueprint = (design: RobotDesign) => {
    persistProfile((p) => ({
      ...p,
      savedBlueprints: [
        {
          id: `bp_${Date.now().toString(36)}`,
          name: design.name,
          author: p.username,
          description: `${computeRobotStats(design).archetype} build saved locally.`,
          tags: [computeRobotStats(design).archetype],
          design: JSON.parse(JSON.stringify(design)),
          createdAt: Date.now()
        },
        ...p.savedBlueprints
      ]
    }));
  };

  // STRICT IDEMPOTENT MATCH COMPLETION (guarded by permanent matchId ref + history check, outside state updater!)
  const handleMatchFinished = (
    matchId: string,
    standings: MatchStanding[],
    credits: number,
    ratingDelta: number,
    duration: number
  ) => {
    const cur = profileRef.current;
    if (!cur || !matchId) return;
    if (completedMatchIdsRef.current.has(matchId) || cur.matchHistory.some((m) => m.id === matchId)) {
      return; // Strictly ignore duplicate completion events!
    }
    completedMatchIdsRef.current.add(matchId);

    const matchMeta = activeMatch;
    const mode = matchMeta?.mode ?? 'quick_1v1';
    const arenaId = matchMeta?.arenaId ?? 'cinder_basin';
    const myPlayerId = matchMeta?.online?.yourId ?? 'local_player';
    const me = standings.find((s) => s.playerId === myPlayerId);
    const placement = me?.placement ?? standings.length;
    const won = placement === 1;
    const isFFA = mode === 'ffa_4p' || mode === 'private_ffa';
    const bot = cur.robots.find((r) => r.id === cur.activeRobotId) ?? cur.robots[0];

    const rec: MatchRecord = {
      id: matchId, // permanent unique match ID!
      timestamp: Date.now(),
      mode,
      arenaId,
      playerRobotName: bot.name,
      opponents: standings.filter((s) => s.playerId !== me?.playerId).map((s) => s.name),
      placement,
      totalPlayers: standings.length,
      result: won ? 'win' : 'loss',
      duration: Math.round(duration * 10) / 10,
      damageDealt: me?.damageDealt ?? 0,
      damageTaken: me?.damageTaken ?? 0,
      kills: me?.kills ?? 0,
      creditsEarned: credits,
      ratingDelta
    };

    const nextMatches = cur.matchesPlayed + 1;
    const nextWins = cur.wins + (won ? 1 : 0);
    const nextLosses = cur.losses + (won ? 0 : 1);
    const nextFfaWins = cur.ffaWins + (isFFA && won ? 1 : 0);
    const nextDmg = cur.totalDamage + (me?.damageDealt ?? 0);

    const nextRating = Math.max(800, cur.localRating + ratingDelta);
    const rankCheck = didRankUp(cur.localRating, nextRating);
    const nextRankKey = rankCheck.rankedUp
      ? `${rankCheck.next.tier.id}_${rankCheck.next.division || 'apex'}`
      : cur.lastRankKey;

    commitProfile({
      ...cur,
      credits: cur.credits + credits,
      localRating: nextRating,
      lastRankKey: nextRankKey,
      matchesPlayed: nextMatches,
      wins: nextWins,
      losses: nextLosses,
      ffaWins: nextFfaWins,
      totalKills: cur.totalKills + (me?.kills ?? 0),
      totalDamage: nextDmg,
      matchHistory: [rec, ...cur.matchHistory].slice(0, 60),
      robots: cur.robots.map((r) =>
        r.id === bot.id ? { ...r, wins: (r.wins ?? 0) + (won ? 1 : 0), losses: (r.losses ?? 0) + (won ? 0 : 1) } : r
      ),
      achievements: cur.achievements.map((a) => {
        if (a.id === 'first_match') return { ...a, progress: nextMatches, unlocked: a.unlocked || nextMatches >= 1 };
        if (a.id === 'first_win') return { ...a, progress: nextWins, unlocked: a.unlocked || nextWins >= 1 };
        if (a.id === 'ffa_podium') return { ...a, progress: nextFfaWins, unlocked: a.unlocked || nextFfaWins >= 1 };
        if (a.id === 'damage_2500') return { ...a, progress: nextDmg, unlocked: a.unlocked || nextDmg >= 2500 };
        return a;
      })
    });
  };

  const ownedSkinCount = SKINS.filter((s) => !s.isDefault && (profile.unlockedSkinIds ?? []).includes(s.id)).length;
  const recentMatch = profile.matchHistory[0];
  const featuredCrate = CRATES[3]; // Mythical Supply Case

  return (
    <div className="mf-app">
      {/* Hide top navigation bar entirely during active matches — Escape menu replaces it! */}
      {!activeMatch && (
        <header className="mf-topbar">
          <button className="mf-brand" onClick={() => { soundEngine.click(); setActiveMatch(null); setView('menu'); }}>
            <span className="mf-brand-mark">M</span>
            <span>MECHFORGE</span>
          </button>

          <nav className="mf-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`mf-nav-item ${view === id ? 'active' : ''}`}
                onClick={() => { soundEngine.click(); setActiveMatch(null); setView(id); }}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="mf-topbar-stats">
            <div className="mf-stat-chip" style={{ color: '#f2c057' }}>{profile.credits} CR</div>
            <div className="mf-stat-chip" style={{ color: '#8cd8f5' }}>{profile.localRating} LR</div>
          </div>
        </header>
      )}

      <main className="mf-main-stage">
        {activeMatch ? (
          <ManualArenaView
            matchId={activeMatch.matchId}
            mode={activeMatch.mode}
            arenaId={activeMatch.arenaId}
            playerDesign={activeRobot}
            playerName={profile.username}
            initialRating={profile.localRating}
            lastRankKey={profile.lastRankKey}
            settings={profile.settings}
            online={activeMatch.online}
            onUpdateSettings={handleUpdateSettings}
            onFinished={handleMatchFinished}
            onExit={() => {
              activeMatch.online?.ws.close();
              setActiveMatch(null);
            }}
            onOpenGarage={() => {
              activeMatch.online?.ws.close();
              setActiveMatch(null);
              setView('garage');
            }}
            onOpenMainMenu={() => {
              activeMatch.online?.ws.close();
              setActiveMatch(null);
              setView('menu');
            }}
          />
        ) : view === 'menu' ? (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <RobotViewport design={activeRobot} showHangar autoRotate={false} cameraPreset="menu" graphicsQuality={profile.settings.graphicsQuality} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(10,14,22,0.88) 0%, rgba(12,18,28,0.34) 44%, rgba(10,14,22,0.08) 72%)', pointerEvents: 'none' }} />

            {/* Left Tactical Esports Hero Stack */}
            <div className="mf-anim-in" style={{ position: 'absolute', top: '50%', left: 32, transform: 'translateY(-50%)', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <div className="mf-section-label" style={{ color: 'var(--accent-amber-bright)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={12} /> COMPETITIVE 3D MECH ARENA • LIVE MULTIPLAYER
                </div>
                <h1 className="font-display" style={{ fontSize: 52, fontWeight: 700, letterSpacing: '0.1em', lineHeight: 0.94, textShadow: '0 6px 28px rgba(0,0,0,0.65)' }}>
                  MECHFORGE
                </h1>
                <p style={{ fontSize: 12, letterSpacing: '0.09em', color: 'var(--text-secondary)', marginTop: 8, textTransform: 'uppercase' }}>
                  Build. Skin. Pilot. Dominate.
                </p>
              </div>

              <div className="mf-panel" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, borderLeft: '3px solid #ffb83d' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="mf-section-label" style={{ fontSize: 9 }}>PILOT: {profile.username} • {profile.wins}W / {profile.losses}L</div>
                    <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#ffb83d' }}>{activeRobot.name}</div>
                  </div>
                  <span className="mf-badge mf-rarity-rare">{activeStats.archetype}</span>
                </div>
                <div className="font-mono" style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-secondary)' }}>
                  <span>EHP {activeStats.effectiveHp}</span>
                  <span>DPS {activeStats.dpsEstimate}</span>
                  <span>SPD {activeStats.movementSpeed}</span>
                  <span>{activeStats.availableAbilities.length} ABIL</span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {profile.robots.map((r) => (
                    <button key={r.id} className={`mf-btn mf-btn-sm ${r.id === activeRobot.id ? 'mf-btn-cyan' : ''}`} onClick={() => persistProfile((p) => ({ ...p, activeRobotId: r.id }))}>
                      {r.name}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
                <button className="mf-btn mf-btn-primary mf-btn-lg" onClick={() => { soundEngine.click(); setView('battle'); }}>
                  <Play size={15} /> Quick Play
                </button>
                <button className="mf-btn mf-btn-cyan mf-btn-lg" onClick={() => { soundEngine.click(); setView('battle'); }}>
                  <Users size={15} /> Private Match
                </button>
                <button className="mf-btn" onClick={() => { soundEngine.click(); setView('garage'); }}>
                  <Wrench size={14} /> Garage & Skins
                </button>
                <button className="mf-btn" onClick={() => { soundEngine.click(); setView('market'); }}>
                  <Package size={14} /> Supply Cases
                </button>
              </div>
            </div>

            {/* Right Featured Mythical Case + Recent Match Telemetry */}
            <div style={{ position: 'absolute', bottom: 22, right: 24, display: 'flex', flexDirection: 'column', gap: 10, width: 310 }}>
              <div
                className="mf-panel"
                onClick={() => { soundEngine.click(); setView('market'); }}
                role="button"
                tabIndex={0}
                style={{
                  padding: '12px 14px',
                  cursor: 'pointer',
                  borderColor: 'rgba(255,110,199,0.6)',
                  background: 'linear-gradient(135deg, rgba(64,22,78,0.88) 0%, rgba(16,24,38,0.92) 65%)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mf-section-label" style={{ fontSize: 9, color: '#ff6ec7' }}>FEATURED COLLECTION</span>
                  <Sparkles size={13} color="#ff6ec7" />
                </div>
                <div className="font-display" style={{ fontSize: 17, fontWeight: 700, color: '#fff', marginTop: 2 }}>{featuredCrate.name}</div>
                <div style={{ fontSize: 11, color: '#d8b4fe', marginTop: 2 }}>
                  30% Mythical • 45% Legendary • Open 1× / 5× / 10×
                </div>
              </div>

              {recentMatch && (
                <div className="mf-panel" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="mf-section-label" style={{ fontSize: 8.5 }}>LAST MATCH</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: recentMatch.result === 'win' ? '#4fe0a0' : '#f28585' }}>
                      #{recentMatch.placement} {recentMatch.mode.replace('_', ' ').toUpperCase()}
                    </div>
                  </div>
                  <div className="font-mono" style={{ fontSize: 11, color: '#f2c057' }}>+{recentMatch.creditsEarned} CR</div>
                </div>
              )}

              <div className="mf-panel" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div className="mf-section-label" style={{ fontSize: 8.5 }}>Parts / Skins</div>
                  <div className="font-mono" style={{ fontSize: 12.5, fontWeight: 700 }}>{profile.unlockedParts.length}/{COMPONENTS.length} • {ownedSkinCount} Skins</div>
                </div>
                <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setView('collection')}>Vault <ChevronRight size={13} /></button>
              </div>
            </div>
          </div>
        ) : view === 'garage' ? (
          <GarageView
            profile={profile}
            activeRobot={activeRobot}
            onUpdateRobot={handleUpdateRobot}
            onSelectRobot={(id) => persistProfile((p) => ({ ...p, activeRobotId: id }))}
            onCreateRobot={handleCreateRobot}
            onDuplicateRobot={handleDuplicateRobot}
            onDeleteRobot={handleDeleteRobot}
            onBuyComponent={handleBuyComponent}
            onEquipPartSkin={handleEquipPartSkin}
            onOpenCases={() => setView('market')}
            onTestFight={() => setActiveMatch({
              matchId: `prac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
              mode: 'practice',
              arenaId: 'cinder_basin'
            })}
            onSaveBlueprint={handleSaveBlueprint}
            onToast={toast}
          />
        ) : view === 'battle' ? (
          <BattleHubView
            profile={profile}
            activeRobot={activeRobot}
            onStartMatch={setActiveMatch}
            onOpenGarage={() => setView('garage')}
            onToast={toast}
          />
        ) : view === 'market' ? (
          <MarketView
            profile={profile}
            activeRobot={activeRobot}
            onBuyComponent={handleBuyComponent}
            onEquipComponent={handleEquipFromMarket}
            onEquipSkin={handleEquipSkinGlobal}
            onOpenCrates={handleOpenCrates}
          />
        ) : view === 'collection' ? (
          <SkinCollectionView
            profile={profile}
            activeRobot={activeRobot}
            onEquipSkin={handleEquipSkinGlobal}
            onOpenCases={() => setView('market')}
          />
        ) : view === 'blueprints' ? (
          <BlueprintsView
            profile={profile}
            onCloneDesign={handleCreateRobot}
            onDeleteBlueprint={(id) => persistProfile((p) => ({ ...p, savedBlueprints: p.savedBlueprints.filter((b) => b.id !== id) }))}
            onToast={toast}
          />
        ) : view === 'rankings' ? (
          <RankingsView profile={profile} />
        ) : view === 'friends' ? (
          <FriendsView
            profile={profile}
            onAddFriend={(f: LocalFriend) => persistProfile((p) => ({ ...p, friends: [f, ...p.friends] }))}
            onRemoveFriend={(id) => persistProfile((p) => ({ ...p, friends: p.friends.filter((f) => f.id !== id) }))}
            onGoToPrivateRoom={() => setView('battle')}
            onToast={toast}
          />
        ) : view === 'profile' ? (
          <ProfileView
            profile={profile}
            onUpdateProfile={commitProfile}
            onReplaceProfile={commitProfile}
            onToast={toast}
          />
        ) : (
          <SettingsView
            profile={profile}
            onUpdateProfile={commitProfile}
            onResetProfile={async () => {
              await deleteLocalProfile(profile.profileId);
              profileRef.current = null;
              completedMatchIdsRef.current.clear();
              setProfile(null);
            }}
            onToast={toast}
          />
        )}
      </main>

      <div className="mf-toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`mf-toast ${t.tone ?? ''}`}>{t.msg}</div>
        ))}
      </div>
    </div>
  );
}
export default App;
