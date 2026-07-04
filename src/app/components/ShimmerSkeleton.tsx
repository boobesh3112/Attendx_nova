/**
 * ShimmerSkeleton — animated placeholder matching real content shape.
 * Shimmer sweeps left-to-right continuously.
 * Smooth crossfade to real content when data arrives.
 */

import { motion } from "motion/react";
import { effectiveAnimLevel } from "../utils/animationMode";

interface SkeletonProps {
  className?: string;
  rounded?: string;
  height?: string | number;
  width?: string | number;
}

export function Skeleton({ className = "", rounded = "rounded-xl", height, width }: SkeletonProps) {
  const level = effectiveAnimLevel();

  return (
    <div
      className={`relative overflow-hidden bg-white/8 ${rounded} ${className}`}
      style={{
        height,
        width,
        background: "rgba(255,255,255,0.06)",
      }}
    >
      {level !== "off" && (
        <motion.div
          className="absolute inset-0"
          animate={{ x: ["-100%", "200%"] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear", repeatDelay: 0.3 }}
          style={{
            background:
              "linear-gradient(90deg,transparent 0%,rgba(255,255,255,0.1) 50%,transparent 100%)",
            width: "50%",
          }}
        />
      )}
    </div>
  );
}

/** Pre-built student card skeleton */
export function StudentCardSkeleton() {
  return (
    <div className="glass-strong rounded-2xl p-4 flex items-center gap-4">
      <Skeleton className="w-12 h-12 flex-shrink-0" rounded="rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="h-5 w-10" rounded="rounded-lg" />
    </div>
  );
}

/** Pre-built stat card skeleton */
export function StatCardSkeleton({ delay = 0 }: { delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay }}
      className="glass-strong rounded-2xl p-4 space-y-3"
    >
      <Skeleton className="h-5 w-5" rounded="rounded-full" />
      <Skeleton className="h-3 w-16" />
      <Skeleton className="h-7 w-12" />
    </motion.div>
  );
}
