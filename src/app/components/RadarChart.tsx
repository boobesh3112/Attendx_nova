import { useMemo } from "react";
import { motion } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

interface RadarMetric {
  label: string;
  value: number;  // 0–100
  color?: string;
}

interface RadarChartProps {
  metrics: RadarMetric[];
  size?: number;
  color?: string;
  label?: string;
}

const DEFAULT_COLOR = "#a78bfa";

function polarToXY(angle: number, r: number, cx: number, cy: number) {
  const rad = (angle - 90) * (Math.PI / 180);
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function RadarChart({ metrics, size = 240, color = DEFAULT_COLOR, label }: RadarChartProps) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.38;
  const n = metrics.length;
  const level = effectiveAnimLevel();

  const angles = useMemo(
    () => metrics.map((_, i) => (360 / n) * i),
    [metrics, n]
  );

  // Concentric grid rings (20%, 40%, 60%, 80%, 100%)
  const rings = [0.2, 0.4, 0.6, 0.8, 1.0];

  const gridPolygons = useMemo(() =>
    rings.map(r =>
      angles.map(a => {
        const { x, y } = polarToXY(a, maxR * r, cx, cy);
        return `${x},${y}`;
      }).join(" ")
    ), [angles, cx, cy, maxR]);

  // Spoke lines from center to edge
  const spokes = useMemo(() =>
    angles.map(a => polarToXY(a, maxR, cx, cy)),
    [angles, cx, cy, maxR]
  );

  // Data polygon
  const dataPoints = useMemo(() =>
    metrics.map((m, i) => {
      const r = maxR * (Math.max(0, Math.min(100, m.value)) / 100);
      return polarToXY(angles[i], r, cx, cy);
    }), [metrics, angles, cx, cy, maxR]);

  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + " Z";

  // Label positions (outside the ring)
  const labelPoints = useMemo(() =>
    angles.map((a, i) => {
      const pos = polarToXY(a, maxR * 1.28, cx, cy);
      return { ...pos, label: metrics[i].label, value: metrics[i].value };
    }), [angles, cx, cy, maxR, metrics]);

  const avg = Math.round(metrics.reduce((s, m) => s + m.value, 0) / metrics.length);

  return (
    <div className="flex flex-col items-center">
      {label && <p className="text-white/60 text-xs mb-2 uppercase tracking-wider">{label}</p>}
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Grid rings */}
        {gridPolygons.map((pts, i) => (
          <polygon
            key={i}
            points={pts}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={1}
          />
        ))}

        {/* Ring labels (%) */}
        {rings.map((r, i) => {
          const { x, y } = polarToXY(0, maxR * r, cx, cy);
          return (
            <text key={i} x={x + 3} y={y - 2} fill="rgba(255,255,255,0.2)" fontSize={7}>
              {Math.round(r * 100)}
            </text>
          );
        })}

        {/* Spoke lines */}
        {spokes.map((pt, i) => (
          <line key={i} x1={cx} y1={cy} x2={pt.x} y2={pt.y} stroke="rgba(255,255,255,0.1)" strokeWidth={1} />
        ))}

        {/* Data fill */}
        <motion.path
          d={dataPath}
          fill={`${color}25`}
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
          initial={level !== "off" ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />

        {/* Data dots */}
        {dataPoints.map((pt, i) => (
          <motion.circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r={4}
            fill={metrics[i].color || color}
            stroke="rgba(0,0,0,0.3)"
            strokeWidth={1.5}
            initial={level !== "off" ? { scale: 0 } : false}
            animate={{ scale: 1 }}
            transition={{ delay: 0.6 + i * 0.07, type: "spring", stiffness: 400 }}
          />
        ))}

        {/* Center score */}
        <text x={cx} y={cy - 6} textAnchor="middle" fill="white" fontSize={18} fontWeight="bold">
          {avg}
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize={8}>
          avg score
        </text>

        {/* Labels */}
        {labelPoints.map((lp, i) => {
          const isLeft = lp.x < cx - 4;
          const isRight = lp.x > cx + 4;
          const anchor = isLeft ? "end" : isRight ? "start" : "middle";
          return (
            <g key={i}>
              <text
                x={lp.x}
                y={lp.y - 4}
                textAnchor={anchor}
                fill="rgba(255,255,255,0.7)"
                fontSize={9}
                fontWeight="600"
              >
                {lp.label}
              </text>
              <text
                x={lp.x}
                y={lp.y + 8}
                textAnchor={anchor}
                fill={metrics[i].color || color}
                fontSize={9}
                fontWeight="700"
              >
                {lp.value}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
