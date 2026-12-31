import { useState } from 'react';
import { soundEngine } from '../game/audio';
import { COMPONENTS } from '../game/catalog';
import { exportEncryptedBackup, importEncryptedBackup } from '../game/cryptoStore';
import { BUILTIN_BLUEPRINTS } from '../game/presets';
import { computeRobotStats, defaultKeyBindings, exportBlueprintString, formatKeyCode, getLocalRankLabel, importBlueprintString } from '../game/stats';
import type { BlueprintEntry, KeyBindings, LocalFriend, PlayerProfile, RobotDesign } from '../game/types';
import {
  Award,
  Copy,
  Download,
  KeyRound,
  Layers,
  Lock,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  Upload,
  User,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { RankBadge } from './RankBadge';
import { RobotViewport } from './RobotViewport';

// =========================================================================
// BLUEPRINTS VIEW (Local-only save, rename, duplicate, delete, import/export)
// =========================================================================
export function BlueprintsView({
  profile,
  onCloneDesign,
  onDeleteBlueprint,
  onToast
}: {
  profile: PlayerProfile;
  onCloneDesign: (design: RobotDesign) => void;
  onDeleteBlueprint: (id: string) => void;
  onToast: (msg: string, tone?: 'ok' | 'danger' | 'cyan') => void;
}) {
  const [tab, setTab] = useState<'templates' | 'mine'>('templates');
  const [previewBp, setPreviewBp] = useState<RobotDesign | null>(null);
  const [importText, setImportText] = useState('');
  const [showImport, setShowImport] = useState(false);

  const list: BlueprintEntry[] = tab === 'templates' ? BUILTIN_BLUEPRINTS : profile.savedBlueprints;

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20, maxWidth: 1320, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '0.1em' }}>BLUEPRINTS</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Stored locally in your encrypted profile. Export JSON files to share builds.</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className={`mf-btn mf-btn-sm ${tab === 'templates' ? 'mf-btn-primary' : ''}`} onClick={() => setTab('templates')}>Built-In Templates</button>
          <button className={`mf-btn mf-btn-sm ${tab === 'mine' ? 'mf-btn-primary' : ''}`} onClick={() => setTab('mine')}>Saved Blueprints ({profile.savedBlueprints.length})</button>
          <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={() => setShowImport(true)}><Upload size={13} /> Import JSON</button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mf-panel" style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
          No saved blueprints yet. Click "Save BP" inside the Garage to store a design here.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
          {list.map((bp) => {
            const st = computeRobotStats(bp.design);
            return (
              <div key={bp.id} className="mf-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div className="font-display" style={{ fontSize: 17, fontWeight: 700 }}>{bp.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{bp.author} • {st.archetype}</div>
                  </div>
                  <span className={`mf-badge ${st.isValid ? 'mf-tag-ok' : 'mf-tag-danger'}`}>{st.isValid ? 'VALID' : 'WARN'}</span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{bp.description}</p>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {bp.tags.map((t) => <span key={t} className="mf-badge mf-rarity-common">{t}</span>)}
                </div>
                <div className="font-mono" style={{ display: 'flex', gap: 14, fontSize: 11, color: 'var(--text-muted)', padding: '6px 0', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span>EHP {st.effectiveHp}</span>
                  <span>DPS {st.dpsEstimate}</span>
                  <span>SPD {st.movementSpeed}</span>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                  <button className="mf-btn mf-btn-sm" onClick={() => setPreviewBp(bp.design)}>Preview 3D</button>
                  <button className="mf-btn mf-btn-sm" onClick={() => { navigator.clipboard?.writeText(exportBlueprintString(bp.design)); onToast('Exported JSON copied!', 'cyan'); }}>
                    <Download size={12} /> Export
                  </button>
                  {tab === 'mine' && (
                    <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={() => onDeleteBlueprint(bp.id)}><Trash2 size={12} /></button>
                  )}
                  <button className="mf-btn mf-btn-sm mf-btn-primary" style={{ marginLeft: 'auto' }} onClick={() => { onCloneDesign({ ...bp.design, id: `clone_${Date.now().toString(36)}`, name: `${bp.name} CLONE` }); onToast(`Loaded ${bp.name} into Garage!`, 'ok'); }}>
                    <Copy size={12} /> Clone
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewBp && (
        <div className="mf-modal-backdrop" onClick={() => setPreviewBp(null)}>
          <div className="mf-modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <h3 className="font-display" style={{ fontSize: 20, fontWeight: 700 }}>{previewBp.name}</h3>
              <button className="mf-btn mf-btn-sm mf-btn-ghost" onClick={() => setPreviewBp(null)}><X size={16} /></button>
            </div>
            <div style={{ height: 340, borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border-default)' }}>
              <RobotViewport design={previewBp} showHangar cameraPreset="builder" autoRotate />
            </div>
          </div>
        </div>
      )}

      {showImport && (
        <div className="mf-modal-backdrop" onClick={() => setShowImport(false)}>
          <div className="mf-modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display" style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Import Blueprint JSON</h3>
            <textarea className="mf-input font-mono" style={{ height: 220, fontSize: 11, marginBottom: 12 }} placeholder="Paste exported MECHFORGE_BP_V2 JSON here..." value={importText} onChange={(e) => setImportText(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="mf-btn" onClick={() => setShowImport(false)}>Cancel</button>
              <button
                className="mf-btn mf-btn-primary"
                onClick={() => {
                  const res = importBlueprintString(importText, profile.unlockedParts);
                  if (!res.design) {
                    onToast(res.warnings[0] || 'Invalid blueprint JSON.', 'danger');
                    return;
                  }
                  onCloneDesign(res.design);
                  setShowImport(false);
                  setImportText('');
                  onToast(res.warnings.length ? `Imported with notes: ${res.warnings[0]}` : `Imported ${res.design.name}!`, res.warnings.length ? 'cyan' : 'ok');
                }}
              >
                Validate & Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// RANKINGS VIEW (Honest Local Career Stats & Player-Reported Rating)
// =========================================================================
export function RankingsView({ profile }: { profile: PlayerProfile }) {
  const wr = profile.matchesPlayed > 0 ? Math.round((profile.wins / profile.matchesPlayed) * 100) : 0;
  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20, maxWidth: 1120, margin: '0 auto' }}>
      <div style={{ marginBottom: 16 }}>
        <h1 className="font-display" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Trophy size={24} color="#e5be4f" /> LOCAL CAREER & RATING
        </h1>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
          Stored locally in encrypted browser storage. Ratings are player-reported for Ranked 1v1 matchmaking and are <b>not</b> independently verified global rankings.
        </p>
      </div>

      <div className="mf-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <RankBadge rating={profile.localRating} size={64} showLabel />
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Climb from <b>Prototype</b> → <b>Bronze</b> → <b>Steel</b> → <b>Cobalt</b> → <b>Titanium</b> → <b>Apex</b> in Ranked 1v1 matches (local profile rating).
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 18 }}>
        {[
          ['Local Rating', `${profile.localRating}`, getLocalRankLabel(profile.localRating)],
          ['Matches Played', `${profile.matchesPlayed}`, `${profile.wins}W / ${profile.losses}L`],
          ['Win Rate', `${wr}%`, `${profile.ffaWins} FFA Victories`],
          ['Combat Output', `${profile.totalKills} KO`, `${Math.round(profile.totalDamage)} DMG Total`]
        ].map(([lbl, val, sub]) => (
          <div key={lbl} className="mf-panel" style={{ padding: 16 }}>
            <div className="mf-section-label" style={{ fontSize: 10 }}>{lbl}</div>
            <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#ffb83d', marginTop: 4 }}>{val}</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sub}</div>
          </div>
        ))}
      </div>

      <div className="mf-panel" style={{ padding: 16 }}>
        <div className="mf-section-label" style={{ marginBottom: 10 }}>Robot Performance (Local)</div>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ textAlign: 'left', color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase' }}>
              <th style={{ padding: 10 }}>Robot</th>
              <th style={{ padding: 10 }}>Archetype</th>
              <th style={{ padding: 10 }}>W / L</th>
              <th style={{ padding: 10 }}>DPS Est</th>
              <th style={{ padding: 10 }}>EHP</th>
            </tr>
          </thead>
          <tbody>
            {profile.robots.map((r) => {
              const st = computeRobotStats(r);
              return (
                <tr key={r.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: 10, fontWeight: 700 }}>{r.name}</td>
                  <td style={{ padding: 10 }}><span className="mf-badge mf-rarity-rare">{st.archetype}</span></td>
                  <td className="font-mono" style={{ padding: 10 }}>{r.wins ?? 0} / {r.losses ?? 0}</td>
                  <td className="font-mono" style={{ padding: 10 }}>{st.dpsEstimate}</td>
                  <td className="font-mono" style={{ padding: 10 }}>{st.effectiveHp}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =========================================================================
// FRIENDS VIEW (Local Saved Friends + Private Room Codes)
// =========================================================================
export function FriendsView({
  profile,
  onAddFriend,
  onRemoveFriend,
  onGoToPrivateRoom,
  onToast
}: {
  profile: PlayerProfile;
  onAddFriend: (f: LocalFriend) => void;
  onRemoveFriend: (id: string) => void;
  onGoToPrivateRoom: () => void;
  onToast: (msg: string, tone?: 'ok' | 'danger' | 'cyan') => void;
}) {
  const [nameInput, setNameInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20, maxWidth: 1040, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="font-display" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={24} color="#48b89f" /> FRIENDS (LOCAL LIST)
          </h1>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            No global account directory is stored. Save friend callsigns locally and connect using temporary Private Room invitation codes (`MF-XXXX`).
          </div>
        </div>
        <button className="mf-btn mf-btn-primary" onClick={onGoToPrivateRoom}>Open Private Room (1v1 / FFA)</button>
      </div>

      <div className="mf-panel" style={{ padding: 14, display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, marginBottom: 18 }}>
        <input className="mf-input" placeholder="Friend callsign" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />
        <input className="mf-input" placeholder="Note (optional)" value={noteInput} onChange={(e) => setNoteInput(e.target.value)} />
        <button
          className="mf-btn mf-btn-cyan"
          onClick={() => {
            if (!nameInput.trim()) return;
            onAddFriend({ id: `fr_${Date.now().toString(36)}`, name: nameInput.trim().slice(0, 22), note: noteInput.trim().slice(0, 60), addedAt: Date.now() });
            setNameInput('');
            setNoteInput('');
            onToast('Friend saved to local roster.', 'ok');
          }}
        >
          <UserPlus size={14} /> Add Friend
        </button>
      </div>

      <div className="mf-panel" style={{ padding: 16 }}>
        {profile.friends.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Your local friend list is empty. Create a Private Room code in Battle to invite anyone directly!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {profile.friends.map((f) => (
              <div key={f.id} className="mf-surface" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <b className="font-display" style={{ fontSize: 15 }}>{f.name}</b>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.note || 'Saved locally'}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="mf-btn mf-btn-sm mf-btn-cyan" onClick={onGoToPrivateRoom}>Create Invite Code</button>
                  <button className="mf-btn mf-btn-sm mf-btn-danger" onClick={() => onRemoveFriend(f.id)}><Trash2 size={12} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// =========================================================================
// PROFILE VIEW (Encrypted Backup Export / Import with PBKDF2 Passphrase)
// =========================================================================
export function ProfileView({
  profile,
  onUpdateProfile,
  onReplaceProfile,
  onToast
}: {
  profile: PlayerProfile;
  onUpdateProfile: (p: PlayerProfile) => void;
  onReplaceProfile: (p: PlayerProfile) => void;
  onToast: (msg: string, tone?: 'ok' | 'danger' | 'cyan') => void;
}) {
  const [nameDraft, setNameDraft] = useState(profile.username);
  const [exportPass, setExportPass] = useState('');
  const [exportOut, setExportOut] = useState('');
  const [importPass, setImportPass] = useState('');
  const [importIn, setImportIn] = useState('');
  const [backupErr, setBackupErr] = useState('');
  const fav = profile.robots.find((r) => r.id === profile.favoriteRobotId) ?? profile.robots[0];

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20, maxWidth: 1160, margin: '0 auto' }}>
      <div className="mf-panel" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 58, height: 58, borderRadius: 6, background: 'linear-gradient(135deg,#e69d1e,#9a5a08)', display: 'grid', placeItems: 'center', color: '#0b0f14' }}>
            <User size={28} />
          </div>
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input className="mf-input font-display" style={{ fontSize: 19, fontWeight: 700, width: 210, padding: '4px 10px' }} value={nameDraft} maxLength={22} onChange={(e) => setNameDraft(e.target.value)} />
              <button className="mf-btn mf-btn-sm mf-btn-primary" onClick={() => { onUpdateProfile({ ...profile, username: nameDraft.trim() || profile.username }); onToast('Username updated locally.', 'ok'); }}>Save</button>
            </div>
            <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
              PROFILE ID: {profile.profileId}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <RankBadge rating={profile.localRating} size={56} />
          <div style={{ textAlign: 'right' }}>
            <span className="mf-badge mf-tag-ok"><ShieldCheck size={12} /> ENCRYPTED LOCAL PROFILE</span>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{getLocalRankLabel(profile.localRating)}</div>
          </div>
        </div>
      </div>

      <div className="mf-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
        <RankBadge rating={profile.localRating} size={64} showLabel />
        <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Climb from <b>Prototype</b> → <b>Bronze</b> → <b>Steel</b> → <b>Cobalt</b> → <b>Titanium</b> → <b>Apex</b> in Ranked 1v1 matches (local profile rating).
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 18 }}>
        {[
          ['Credits', `${profile.credits} CR`, '#f2c057'],
          ['Local Rating', `${profile.localRating}`, '#8cd8f5'],
          ['Modules Unlocked', `${profile.unlockedParts.length} / ${COMPONENTS.length}`, '#e69d1e'],
          ['Matches / Kills', `${profile.matchesPlayed} / ${profile.totalKills}`, '#67d9a3']
        ].map(([k, v, c]) => (
          <div key={k} className="mf-panel" style={{ padding: 14 }}>
            <div className="mf-section-label" style={{ fontSize: 10 }}>{k}</div>
            <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, color: c, marginTop: 4 }}>{v}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Encrypted Backup / Recovery */}
        <div className="mf-panel" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="font-display" style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <KeyRound size={17} color="#e69d1e" /> Encrypted Recovery Backup
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.45 }}>
            Local encryption protects saved data against casual exposure, not device owners modifying browser storage. Clearing browser data deletes local progress unless you export a backup.
          </p>

          <div className="mf-surface" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="mf-section-label" style={{ fontSize: 10 }}>Export Backup</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input type="password" className="mf-input" placeholder="Passphrase (min 6 chars)" value={exportPass} onChange={(e) => setExportPass(e.target.value)} />
              <button
                className="mf-btn mf-btn-sm mf-btn-primary"
                onClick={async () => {
                  try {
                    setBackupErr('');
                    const data = await exportEncryptedBackup(profile, exportPass);
                    setExportOut(data);
                    navigator.clipboard?.writeText(data);
                    onToast('Encrypted backup generated & copied!', 'ok');
                  } catch (err) {
                    setBackupErr((err as Error).message);
                  }
                }}
              >
                <Lock size={12} /> Export
              </button>
            </div>
            {exportOut && <textarea readOnly className="mf-input font-mono" style={{ height: 74, fontSize: 10 }} value={exportOut} />}
          </div>

          <div className="mf-surface" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="mf-section-label" style={{ fontSize: 10 }}>Restore From Backup</div>
            <textarea className="mf-input font-mono" style={{ height: 74, fontSize: 10 }} placeholder="Paste your saved encrypted backup JSON..." value={importIn} onChange={(e) => setImportIn(e.target.value)} />
            <div style={{ display: 'flex', gap: 6 }}>
              <input type="password" className="mf-input" placeholder="Recovery passphrase" value={importPass} onChange={(e) => setImportPass(e.target.value)} />
              <button
                className="mf-btn mf-btn-sm mf-btn-cyan"
                onClick={async () => {
                  try {
                    setBackupErr('');
                    const restored = await importEncryptedBackup(importIn, importPass);
                    onReplaceProfile(restored);
                    onToast(`Restored profile ${restored.username}!`, 'ok');
                  } catch (err) {
                    setBackupErr((err as Error).message);
                  }
                }}
              >
                Restore
              </button>
            </div>
          </div>
          {backupErr && <div style={{ fontSize: 12, color: '#f28585' }}>{backupErr}</div>}
        </div>

        {/* Achievements & Favorite Mech */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="mf-panel" style={{ padding: 16 }}>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Layers size={16} color="#38bdf8" /> Favorite Robot
            </div>
            <div style={{ height: 170, borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border-subtle)', marginBottom: 8 }}>
              <RobotViewport design={fav} showHangar={false} cameraPreset="builder" autoRotate />
            </div>
            <select className="mf-select" value={profile.favoriteRobotId} onChange={(e) => onUpdateProfile({ ...profile, favoriteRobotId: e.target.value })}>
              {profile.robots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>

          <div className="mf-panel" style={{ padding: 16 }}>
            <div className="font-display" style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Award size={16} color="#e5be4f" /> Achievements
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {profile.achievements.map((a) => (
                <div key={a.id} className="mf-surface" style={{ padding: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <b style={{ color: a.unlocked ? '#67d9a3' : undefined }}>{a.title}</b>
                    <span className={`mf-badge ${a.unlocked ? 'mf-tag-ok' : 'mf-rarity-common'}`}>{a.unlocked ? 'DONE' : `+${a.reward} CR`}</span>
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{a.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// SETTINGS VIEW (Remappable Controls, Sensitivity, Gamepad, Reduced FX)
// =========================================================================
export function SettingsView({
  profile,
  onUpdateProfile,
  onResetProfile,
  onToast
}: {
  profile: PlayerProfile;
  onUpdateProfile: (p: PlayerProfile) => void;
  onResetProfile: () => void;
  onToast: (msg: string, tone?: 'ok' | 'danger' | 'cyan') => void;
}) {
  const s = profile.settings;
  const [rebinding, setRebinding] = useState<keyof KeyBindings | null>(null);

  const setS = (patch: Partial<PlayerProfile['settings']>) => {
    const next = { ...s, ...patch };
    soundEngine.enabled = next.audioEnabled;
    soundEngine.volume = next.sfxVolume;
    onUpdateProfile({ ...profile, settings: next });
  };

  const captureKey = (field: keyof KeyBindings) => {
    setRebinding(field);
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      window.removeEventListener('keydown', handler);
      setRebinding(null);
      setS({ keybindings: { ...s.keybindings, [field]: e.code } });
      onToast(`Bound ${field} to ${formatKeyCode(e.code)}`, 'cyan');
    };
    window.addEventListener('keydown', handler, { once: true });
  };

  return (
    <div style={{ height: '100%', overflowY: 'auto', padding: 20, maxWidth: 820, margin: '0 auto' }}>
      <h1 className="font-display" style={{ fontSize: 28, fontWeight: 700, letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <Settings size={24} color="#a4b4c6" /> SETTINGS & CONTROLS
      </h1>
      <div className="mf-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><b>Audio & SFX</b><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Weapon fire, boosts, shields, hazards, and UI cues.</div></div>
          <button className={`mf-btn mf-btn-sm ${s.audioEnabled ? 'mf-btn-primary' : ''}`} onClick={() => setS({ audioEnabled: !s.audioEnabled })}>{s.audioEnabled ? 'ENABLED' : 'MUTED'}</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}><b>SFX Volume</b><span className="font-mono">{Math.round(s.sfxVolume * 100)}%</span></div>
            <input type="range" className="mf-range" min={0} max={1} step={0.05} value={s.sfxVolume} onChange={(e) => setS({ sfxVolume: Number(e.target.value) })} />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}><b>Mouse Sensitivity</b><span className="font-mono">{s.mouseSensitivity.toFixed(1)}×</span></div>
            <input type="range" className="mf-range" min={0.4} max={2.5} step={0.1} value={s.mouseSensitivity} onChange={(e) => setS({ mouseSensitivity: Number(e.target.value) })} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          <div>
            <label className="mf-section-label" style={{ display: 'block', marginBottom: 5 }}>Graphics</label>
            <select className="mf-select" value={s.graphicsQuality} onChange={(e) => setS({ graphicsQuality: e.target.value as 'high' | 'medium' | 'low' })}>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label className="mf-section-label" style={{ display: 'block', marginBottom: 5 }}>Default Builder</label>
            <select className="mf-select" value={s.defaultBuilderMode} onChange={(e) => setS({ defaultBuilderMode: e.target.value as 'simple' | 'advanced' })}>
              <option value="simple">Simple Builder</option>
              <option value="advanced">Advanced Builder</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, justifyContent: 'flex-end' }}>
            <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={s.reducedEffects} onChange={(e) => setS({ reducedEffects: e.target.checked })} /> Reduced Effects</label>
            <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={s.invertY} onChange={(e) => setS({ invertY: e.target.checked })} /> Invert Y Aim</label>
            <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={s.controllerEnabled} onChange={(e) => setS({ controllerEnabled: e.target.checked })} /> Gamepad Support</label>
          </div>
        </div>

        {/* Remappable Keybindings */}
        <div style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div className="mf-section-label">Keybindings (Click to Remap)</div>
            <button className="mf-btn mf-btn-sm" onClick={() => setS({ keybindings: defaultKeyBindings() })}>Reset Defaults</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {(Object.keys(s.keybindings) as (keyof KeyBindings)[]).map((k) => (
              <button key={k} className={`mf-surface ${rebinding === k ? 'mf-btn-cyan' : ''}`} style={{ padding: '7px 9px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }} onClick={() => captureKey(k)}>
                <span style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>{k}</span>
                <b className="font-mono" style={{ color: '#ffb83d' }}>{rebinding === k ? '...' : formatKeyCode(s.keybindings[k])}</b>
              </button>
            ))}
          </div>
        </div>

        <div style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="mf-btn mf-btn-danger"
            onClick={() => {
              if (window.confirm('Delete your encrypted local profile and start fresh?')) {
                onResetProfile();
              }
            }}
          >
            Delete Local Profile
          </button>
        </div>
      </div>
    </div>
  );
}
