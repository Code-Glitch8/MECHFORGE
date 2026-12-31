import { useEffect, useRef } from 'react';
import type { ArenaDef } from '../game/types';

export interface MinimapActor {
  id: string;
  name: string;
  color: string;
  alive: boolean;
  x: number;
  z: number;
  facing?: number;
  stealth?: boolean;
}

export function ArenaMinimap({
  arena,
  actors,
  myId,
  myFacing,
  hazardStates,
  radarActive,
  time,
  size = 152
}: {
  arena: ArenaDef;
  actors: MinimapActor[];
  myId: string;
  myFacing: number;
  hazardStates?: Record<string, string>;
  radarActive: boolean;
  time: number;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== size * dpr || c.height !== size * dpr) {
      c.width = size * dpr;
      c.height = size * dpr;
    }
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const mapR = size * 0.455;
    const scale = mapR / Math.max(10, arena.radius);
    const toX = (wx: number) => cx + wx * scale;
    const toY = (wz: number) => cy + wz * scale;

    // Background clip circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, mapR + 3, 0, Math.PI * 2);
    ctx.clip();

    // Base sea/abyss color
    ctx.fillStyle = arena.hasLavaFloor
      ? '#4a180c'
      : arena.ringOut
      ? '#16263d'
      : '#101824';
    ctx.fillRect(0, 0, size, size);

    // Arena floor base disc
    ctx.beginPath();
    ctx.arc(cx, cy, mapR, 0, Math.PI * 2);
    ctx.fillStyle = arena.hasLavaFloor ? '#591c0d' : `${arena.floorColor}cc`;
    ctx.fill();

    // Subtle tactical grid rings
    ctx.strokeStyle = 'rgba(130, 180, 220, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, mapR * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Obstacles / decks / bridges / pillars (shaded by height!)
    const sortedObs = [...arena.obstacles].sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
    for (const obs of sortedObs) {
      if (obs.kind === 'rotor') {
        const ang = time * (obs.rotSpeed ?? 0.42);
        ctx.save();
        ctx.translate(toX(obs.x), toY(obs.z));
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(245, 166, 35, 0.72)';
        ctx.fillRect((-obs.width * scale) / 2, (-obs.depth * scale) / 2, obs.width * scale, obs.depth * scale);
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.translate(toX(obs.x), toY(obs.z));
      if (obs.rotation) ctx.rotate(obs.rotation);
      const w = obs.width * scale;
      const d = obs.depth * scale;
      const elev = obs.y ?? 0;
      if (obs.kind === 'platform' || obs.kind === 'bridge') {
        ctx.fillStyle = elev > 6 ? '#7b9ab8' : elev > 2 ? '#597490' : '#3a4c62';
        ctx.strokeStyle = 'rgba(210, 232, 250, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.fillRect(-w / 2, -d / 2, w, d);
        ctx.strokeRect(-w / 2, -d / 2, w, d);
      } else if (obs.kind === 'pillar' || obs.kind === 'structure') {
        ctx.fillStyle = '#182230';
        ctx.strokeStyle = arena.accentColor;
        ctx.lineWidth = 1;
        ctx.fillRect(-w / 2, -d / 2, w, d);
        ctx.strokeRect(-w / 2, -d / 2, w, d);
      } else {
        ctx.fillStyle = '#2a394b';
        ctx.fillRect(-w / 2, -d / 2, w, d);
      }
      ctx.restore();
    }

    // Ramps
    if (arena.ramps) {
      for (const rp of arena.ramps) {
        const ang = Math.atan2(rp.dirZ, rp.dirX);
        ctx.save();
        ctx.translate(toX(rp.x), toY(rp.z));
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(245, 198, 92, 0.55)';
        ctx.fillRect((-rp.length * scale) / 2, (-rp.width * scale) / 2, rp.length * scale, rp.width * scale);
        ctx.restore();
      }
    }

    // Live Hazards
    for (const hz of arena.hazards) {
      const phase = hazardStates?.[hz.id] ?? 'idle';
      const w = (hz.width ?? hz.radius * 1.4) * scale;
      const d = (hz.depth ?? hz.radius * 1.4) * scale;
      const isAct = phase === 'active';
      const isTel = phase === 'telegraph';
      const col =
        hz.kind === 'lava' ? 'rgba(255, 92, 28, '
        : hz.kind === 'cryo' || hz.kind === 'thin_ice' ? 'rgba(104, 224, 255, '
        : hz.kind === 'electric' || hz.kind === 'surge' ? 'rgba(56, 189, 248, '
        : hz.kind === 'water' || hz.kind === 'current' ? 'rgba(34, 211, 238, '
        : 'rgba(245, 166, 35, ';
      ctx.fillStyle = `${col}${isAct ? '0.62)' : isTel ? '0.35)' : '0.16)'}`;
      ctx.fillRect(toX(hz.x) - w / 2, toY(hz.z) - d / 2, w, d);
    }

    // Launch Pads
    if (arena.launchPads) {
      for (const lp of arena.launchPads) {
        ctx.beginPath();
        ctx.arc(toX(lp.x), toY(lp.z), Math.max(2.6, lp.radius * scale * 0.9), 0, Math.PI * 2);
        ctx.fillStyle = '#38f0ff';
        ctx.fill();
      }
    }

    // Rotating radar sweep line when sensor/radar is active
    if (radarActive) {
      const ang = time * 2.2;
      const grad = ctx.createConicGradient(ang - 0.55, cx, cy);
      grad.addColorStop(0, 'rgba(56, 224, 255, 0)');
      grad.addColorStop(0.14, 'rgba(56, 224, 255, 0.25)');
      grad.addColorStop(0.15, 'rgba(56, 224, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, mapR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Other live actors
    for (const a of actors) {
      if (!a.alive || a.id === myId) continue;
      if (a.stealth && !radarActive) continue;
      const px = toX(a.x);
      const py = toY(a.z);
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = a.color;
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#090d14';
      ctx.stroke();
    }

    // Local player arrow pointing strictly along facing yaw
    const me = actors.find((a) => a.id === myId);
    if (me && me.alive) {
      const px = toX(me.x);
      const py = toY(me.z);
      const fSin = Math.sin(myFacing);
      const fCos = Math.cos(myFacing);
      const ang = Math.atan2(fCos, fSin);
      // Subtle FOV cone
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 22, -0.45, 0.45);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fill();

      // Player crisp directional chevron
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -4.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 4.5);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#ffb83d';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Outer tactical bezel ring
    ctx.beginPath();
    ctx.arc(cx, cy, mapR + 2, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = arena.ringOut ? 'rgba(240, 108, 72, 0.72)' : 'rgba(56, 189, 248, 0.55)';
    ctx.stroke();
  }, [arena, actors, myId, myFacing, hazardStates, radarActive, time, size]);

  return (
    <div
      style={{
        width: size,
        height: size,
        position: 'relative',
        borderRadius: '50%',
        boxShadow: '0 8px 28px rgba(0,0,0,0.55)',
        background: 'rgba(10,15,24,0.86)'
      }}
    >
      <canvas ref={canvasRef} style={{ width: size, height: size, borderRadius: '50%', display: 'block' }} />
      <span
        className="font-mono"
        style={{
          position: 'absolute',
          bottom: -14,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 8.5,
          letterSpacing: '0.1em',
          color: radarActive ? '#7ef0ff' : 'var(--text-muted)',
          whiteSpace: 'nowrap'
        }}
      >
        {radarActive ? 'MAP • RADAR ON' : 'MAP'}
      </span>
    </div>
  );
}
