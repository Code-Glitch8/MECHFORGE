import { useState } from 'react';
import type { AbilityDef } from '../game/types';
import {
  Activity,
  Anchor,
  CircleDot,
  Crosshair,
  EyeOff,
  Flame,
  Radio,
  Radar,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Wind,
  Wrench,
  Zap
} from 'lucide-react';

export function getAbilityIcon(kind?: AbilityDef['kind'], isWeapon?: boolean, isRam?: boolean) {
  if (isRam) return Flame;
  if (isWeapon) return Crosshair;
  switch (kind) {
    case 'shield_dome':
    case 'directional_shield':
      return Shield;
    case 'reactive_barrier':
    case 'phase_veil':
      return ShieldAlert;
    case 'radar_scan':
      return Radar;
    case 'sensor_relay':
      return Radio;
    case 'repair_drone':
    case 'emergency_repair_burst':
      return Wrench;
    case 'dash_burst':
    case 'blink_step':
      return Wind;
    case 'stealth_veil':
      return EyeOff;
    case 'overdrive':
      return Flame;
    case 'tether_anchor':
      return Anchor;
    case 'gravity_pulse':
      return CircleDot;
    case 'disruption_pulse':
      return Zap;
    case 'stabilizer_field':
      return Activity;
    case 'decoy_beacon':
      return Sparkles;
    default:
      return Swords;
  }
}

export function AbilityCircle({
  name,
  subtitle,
  keyLabel,
  color,
  icon: Icon,
  cd,
  maxCd,
  disabled = false,
  lowEnergy = false,
  size = 56
}: {
  name: string;
  subtitle?: string;
  keyLabel: string;
  color: string;
  icon: typeof Zap;
  cd: number;
  maxCd: number;
  disabled?: boolean;
  lowEnergy?: boolean;
  size?: number;
}) {
  const [hovered, setHovered] = useState(false);
  const onCd = cd > 0.04;
  const ratio = onCd ? Math.max(0, Math.min(1, cd / Math.max(0.05, maxCd))) : 0;
  const r = size / 2 - 4;
  const circ = 2 * Math.PI * r;
  // Sweep smoothly from full circle back down to 0 as timer resets!
  const dashOffset = circ * (1 - ratio);

  return (
    <div
      style={{ position: 'relative', pointerEvents: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Hover Tooltip with Full Name & Cooldown Info */}
      {hovered && (
        <div
          className="mf-panel"
          style={{
            position: 'absolute',
            bottom: size + 12,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '5px 10px',
            whiteSpace: 'nowrap',
            zIndex: 25,
            borderColor: color,
            pointerEvents: 'none',
            textAlign: 'center'
          }}
        >
          <div className="font-display" style={{ fontSize: 12, fontWeight: 700, color }}>{name}</div>
          <div className="font-mono" style={{ fontSize: 9.5, color: 'var(--text-secondary)' }}>
            {disabled ? 'OFFLINE' : onCd ? `${cd.toFixed(1)}s / ${maxCd.toFixed(1)}s` : subtitle || 'READY'}
          </div>
        </div>
      )}

      {/* Circular Icon Button with Radial Cooldown Reset Ring */}
      <div
        style={{
          position: 'relative',
          width: size,
          height: size,
          borderRadius: '50%',
          background: disabled
            ? 'rgba(20, 24, 30, 0.85)'
            : onCd
            ? 'rgba(14, 20, 30, 0.88)'
            : `radial-gradient(circle at 50% 38%, ${color}2e 0%, rgba(15, 22, 34, 0.92) 72%)`,
          border: `1.5px solid ${disabled ? '#4a5568' : onCd ? 'rgba(148,168,194,0.35)' : `${color}cc`}`,
          boxShadow: !disabled && !onCd && !lowEnergy ? `0 0 14px ${color}40, inset 0 0 10px ${color}1f` : '0 4px 12px rgba(0,0,0,0.45)',
          display: 'grid',
          placeItems: 'center',
          opacity: disabled ? 0.48 : lowEnergy ? 0.68 : 1,
          transition: 'border-color 140ms ease, box-shadow 140ms ease, transform 120ms ease',
          transform: hovered ? 'scale(1.08)' : 'scale(1)'
        }}
      >
        <svg
          width={size}
          height={size}
          style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)', pointerEvents: 'none' }}
        >
          {/* Dimmed background track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={3.5}
          />
          {/* Live sweeping radial timer ring */}
          {onCd && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={color}
              strokeWidth={3.5}
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
            />
          )}
        </svg>

        <Icon
          size={Math.round(size * 0.42)}
          color={disabled ? '#64748b' : onCd ? '#94a3b8' : color}
          style={{ opacity: onCd ? 0.45 : 1 }}
        />

        {disabled ? (
          <span className="font-mono" style={{ position: 'absolute', fontSize: 9, fontWeight: 700, color: '#f28585', background: 'rgba(10,12,18,0.85)', padding: '0 3px', borderRadius: 2 }}>
            OFF
          </span>
        ) : onCd ? (
          <span className="font-mono" style={{ position: 'absolute', fontSize: 12, fontWeight: 700, color: '#ffffff', textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}>
            {cd >= 10 ? cd.toFixed(0) : cd.toFixed(1)}
          </span>
        ) : null}
      </div>

      {/* Compact keybind pill below rim */}
      <span
        className="font-mono"
        style={{
          marginTop: -9,
          zIndex: 2,
          fontSize: 8.5,
          fontWeight: 700,
          padding: '1px 5px',
          borderRadius: 99,
          background: 'rgba(10, 14, 22, 0.96)',
          border: `1px solid ${disabled ? '#475569' : `${color}88`}`,
          color: disabled ? '#94a3b8' : color,
          whiteSpace: 'nowrap'
        }}
      >
        {keyLabel}
      </span>
    </div>
  );
}
