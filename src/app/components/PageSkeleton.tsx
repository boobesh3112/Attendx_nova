/**
 * PageSkeleton — shown inside the layout while a lazy page chunk is fetching.
 * Keeps the nav bar visible; only the content area shows the skeleton.
 */
import { motion } from "motion/react";

function Shimmer({ className = "" }: { className?: string }) {
  return (
    <motion.div
      className={`rounded-xl bg-white/8 relative overflow-hidden ${className}`}
      style={{ background: "rgba(255,255,255,0.06)" }}
    >
      <motion.div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 50%, transparent 100%)",
          backgroundSize: "200% 100%",
        }}
        animate={{ backgroundPosition: ["-200% 0", "200% 0"] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
      />
    </motion.div>
  );
}

export function PageSkeleton() {
  return (
    <motion.div
      className="p-4 space-y-5 pb-24"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {/* Header row */}
      <div className="flex justify-between items-center">
        <Shimmer className="h-8 w-36" />
        <Shimmer className="h-8 w-8 rounded-full" />
      </div>

      {/* Hero card */}
      <Shimmer className="h-36 w-full" />

      {/* Stat row */}
      <div className="grid grid-cols-3 gap-3">
        <Shimmer className="h-24" />
        <Shimmer className="h-24" />
        <Shimmer className="h-24" />
      </div>

      {/* Content card */}
      <Shimmer className="h-40 w-full" />

      {/* List rows */}
      {[...Array(4)].map((_, i) => (
        <Shimmer key={i} className="h-14 w-full" style={{ opacity: 1 - i * 0.15 } as React.CSSProperties} />
      ))}
    </motion.div>
  );
}
