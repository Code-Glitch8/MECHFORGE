import { useCallback, useEffect, useMemo, useState } from 'react';
import { soundEngine } from './game/audio';
import { COMPONENTS } from './game/catalog';
import {
  createNewLocalProfile,
  deleteLocalProfile,
  loadEncryptedProfile,
  saveEncryptedProfile
} from './game/cryptoStore';
import { computeRobotStats, equipPartOnDesign } from './game/stats';
import type {
  AppView,
  ComponentDef,
  LocalFriend,
  MatchRecord,
  MatchStanding,
  PlayerProfile,
  RobotDesign
} from './game/types';
import {
  ChevronRight,
  Layers,
  Play,
  Settings,
  ShieldCheck,
  ShoppingBag,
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

const NAV_ITEMS: { id: AppView; label: string; icon: typeof Wrench }[] = [
  { id: 'garage', label: 'Garage', icon: Wrench },
  { id: 'battle', label: 'Battle', icon: Swords },
  { id: 'market', label: 'Market', icon: ShoppingBag },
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

  useEffect(() => {
    loadEncryptedProfile().then(({ profile: loaded, error }) => {
      if (loaded) {
        soundEngine.enabled = loaded.settings.audioEnabled;
        soundEngine.volume = loaded.settings.sfxVolume;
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

  const persistProfile = useCallback((updater: (p: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      saveEncryptedProfile(next).catch(() => {});
      return next;
    });
  }, []);

  const handleCreateProfile = async () => {
    const clean = usernameInput.trim();
    if (!clean) return;
    const p = await createNewLocalProfile(clean);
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

  // First-time local profile registration (no account/email/cloud required)
  if (!profile || !activeRobot || !activeStats) {
    return (
      <div className="mf-app" style={{ display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="mf-panel" style={{ width: '100%', maxWidth: 460, padding: 28, textAlign: 'center' }}>
          <div className="mf-brand-mark" style={{ width: 42, height: 42, fontSize: 22, margin: '0 auto 12px' }}>M</div>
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
            Stored locally with AES-GCM-256 encryption. No account or cloud database required.
          </div>
        </div>
      </div>
    );
  }

  const handleUpdateRobot = (design: RobotDesign) => {
    persistProfile((p) => ({ ...p, robots: p.robots.map((r) => (r.id === design.id ? design : r)) }));
  };

  const handleCreateRobot = (design: RobotDesign) => {
    persistProfile((p) => ({
      ...p,
      robots: [...p.robots, design],
      activeRobotId: design.id,
      achievements: p.achievements.map((a) =>
        a.id === 'builder_4' ? { ...a, progress: p.robots.length + 1, unlocked: a.unlocked || p.robots.length + 1 >= a.target } : a
      )
    }));
  };

  const handleDuplicateRobot = (design: RobotDesign) => {
    const copy: RobotDesign = {
      ...JSON.parse(JSON.stringify(design)),
      id: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${design.name} B`,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    handleCreateRobot(copy);
    toast(`Duplicated as ${copy.name}`, 'cyan');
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
    if (profile.unlockedParts.includes(def.id)) return;
    if (profile.credits < def.price) {
      toast(`Need ${def.price - profile.credits} more credits to unlock ${def.name}.`, 'danger');
      return;
    }
    soundEngine.buy();
    persistProfile((p) => {
      const nextUnlocked = [...p.unlockedParts, def.id];
      return {
        ...p,
        credits: p.credits - def.price,
        unlockedParts: nextUnlocked,
        achievements: p.achievements.map((a) =>
          a.id === 'collector_38' ? { ...a, progress: nextUnlocked.length, unlocked: a.unlocked || nextUnlocked.length >= a.target } : a
        )
      };
    });
    toast(`Unlocked ${def.name}!`, 'ok');
  };

  const handleEquipFromMarket = (def: ComponentDef) => {
    soundEngine.equip();
    handleUpdateRobot(equipPartOnDesign(activeRobot, def.id));
    toast(`Equipped ${def.name} on ${activeRobot.name}`, 'cyan');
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

  const handleMatchFinished = (standings: MatchStanding[], credits: number, ratingDelta: number, duration: number) => {
    if (!activeMatch) return;
    const me = standings.find((s) => s.playerId === (activeMatch.online?.yourId ?? 'local_player'));
    const placement = me?.placement ?? standings.length;
    const won = placement === 1;
    const isFFA = activeMatch.mode === 'ffa_4p' || activeMatch.mode === 'private_ffa';
    const rec: MatchRecord = {
      id: `m_${Date.now().toString(36)}`,
      timestamp: Date.now(),
      mode: activeMatch.mode,
      arenaId: activeMatch.arenaId,
      playerRobotName: activeRobot.name,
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

    persistProfile((p) => {
      const nextMatches = p.matchesPlayed + 1;
      const nextWins = p.wins + (won ? 1 : 0);
      const nextLosses = p.losses + (won ? 0 : 1);
      const nextFfaWins = p.ffaWins + (isFFA && won ? 1 : 0);
      const nextDmg = p.totalDamage + (me?.damageDealt ?? 0);
      return {
        ...p,
        credits: p.credits + credits,
        localRating: Math.max(800, p.localRating + ratingDelta),
        matchesPlayed: nextMatches,
        wins: nextWins,
        losses: nextLosses,
        ffaWins: nextFfaWins,
        totalKills: p.totalKills + (me?.kills ?? 0),
        totalDamage: nextDmg,
        matchHistory: [rec, ...p.matchHistory].slice(0, 40),
        robots: p.robots.map((r) =>
          r.id === activeRobot.id ? { ...r, wins: (r.wins ?? 0) + (won ? 1 : 0), losses: (r.losses ?? 0) + (won ? 0 : 1) } : r
        ),
        achievements: p.achievements.map((a) => {
          if (a.id === 'first_match') return { ...a, progress: nextMatches, unlocked: a.unlocked || nextMatches >= 1 };
          if (a.id === 'first_win') return { ...a, progress: nextWins, unlocked: a.unlocked || nextWins >= 1 };
          if (a.id === 'ffa_podium') return { ...a, progress: nextFfaWins, unlocked: a.unlocked || nextFfaWins >= 1 };
          if (a.id === 'damage_2500') return { ...a, progress: nextDmg, unlocked: a.unlocked || nextDmg >= 2500 };
          return a;
        })
      };
    });
  };

  return (
    <div className="mf-app">
      <header className="mf-topbar">
        <button className="mf-brand" onClick={() => { soundEngine.click(); setActiveMatch(null); setView('menu'); }}>
          <span className="mf-brand-mark">M</span>
          <span>MECHFORGE</span>
        </button>

        <nav className="mf-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`mf-nav-item ${!activeMatch && view === id ? 'active' : ''}`}
              onClick={() => { soundEngine.click(); setActiveMatch(null); setView(id); }}
            >
              <Icon size={14} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="mf-topbar-stats">
          <div className="mf-stat-chip" style={{ color: '#f2c057' }}>{profile.credits} CR</div>
          <div className="mf-stat-chip" style={{ color: '#8cd8f5' }}>{profile.localRating} LR</div>
        </div>
      </header>

      <main className="mf-main-stage">
        {activeMatch ? (
          <ManualArenaView
            mode={activeMatch.mode}
            arenaId={activeMatch.arenaId}
            playerDesign={activeRobot}
            playerName={profile.username}
            settings={profile.settings}
            online={activeMatch.online}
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
          />
        ) : view === 'menu' ? (
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <RobotViewport design={activeRobot} showHangar autoRotate={false} cameraPreset="menu" graphicsQuality={profile.settings.graphicsQuality} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(14,22,34,0.82) 0%, rgba(14,22,34,0.28) 42%, rgba(14,22,34,0.0) 70%)', pointerEvents: 'none' }} />

            <div className="mf-anim-in" style={{ position: 'absolute', top: '50%', left: 36, transform: 'translateY(-50%)', maxWidth: 430, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div className="mf-section-label" style={{ color: 'var(--accent-amber)', marginBottom: 4 }}>
                  MANUAL-PILOTED 3D COMBAT ARENA
                </div>
                <h1 className="font-display" style={{ fontSize: 50, fontWeight: 700, letterSpacing: '0.1em', lineHeight: 0.96 }}>
                  MECHFORGE
                </h1>
                <p style={{ fontSize: 12, letterSpacing: '0.07em', color: 'var(--text-secondary)', marginTop: 8, textTransform: 'uppercase' }}>
                  Build. Customize. Pilot. Compete.
                </p>
              </div>

              <div className="mf-panel" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div className="mf-section-label" style={{ fontSize: 9 }}>Pilot: {profile.username}</div>
                    <div className="font-display" style={{ fontSize: 17, fontWeight: 700, color: '#ffb83d' }}>{activeRobot.name}</div>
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

              <div style={{ display: 'flex', gap: 10 }}>
                <button className="mf-btn mf-btn-primary" style={{ padding: '11px 18px', fontSize: 13 }} onClick={() => { soundEngine.click(); setView('battle'); }}>
                  <Play size={15} /> Enter Battle Hub
                </button>
                <button className="mf-btn" style={{ padding: '11px 18px', fontSize: 13 }} onClick={() => { soundEngine.click(); setView('garage'); }}>
                  <Wrench size={15} /> Open Garage
                </button>
              </div>
            </div>

            <div className="mf-panel" style={{ position: 'absolute', bottom: 24, right: 24, padding: '11px 16px', display: 'flex', gap: 18, alignItems: 'center' }}>
              <div>
                <div className="mf-section-label" style={{ fontSize: 9 }}>Parts</div>
                <div className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>{profile.unlockedParts.length}/{COMPONENTS.length}</div>
              </div>
              <div>
                <div className="mf-section-label" style={{ fontSize: 9 }}>Modes</div>
                <div className="font-mono" style={{ fontSize: 13, fontWeight: 700 }}>1v1 / 1v1v1v1</div>
              </div>
              <div>
                <div className="mf-section-label" style={{ fontSize: 9 }}>Arenas</div>
                <div className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>6</div>
              </div>
              <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setView('market')}>Market <ChevronRight size={13} /></button>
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
            onTestFight={() => setActiveMatch({ mode: 'practice', arenaId: 'cinder_basin' })}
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
            onUpdateProfile={(next) => { setProfile(next); saveEncryptedProfile(next).catch(() => {}); }}
            onReplaceProfile={(next) => { setProfile(next); saveEncryptedProfile(next).catch(() => {}); }}
            onToast={toast}
          />
        ) : (
          <SettingsView
            profile={profile}
            onUpdateProfile={(next) => { setProfile(next); saveEncryptedProfile(next).catch(() => {}); }}
            onResetProfile={async () => {
              await deleteLocalProfile(profile.profileId);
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
