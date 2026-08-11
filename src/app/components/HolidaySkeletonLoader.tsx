import React from "react";
import { motion } from "motion/react";

export function HolidaySkeletonLoader() {
  return (
    <div className="w-full space-y-6 animate-pulse">
      {/* Banner Skeleton */}
      <div className="h-12 rounded-2xl bg-white/5 border border-white/10 p-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-24 h-5 rounded-full bg-white/10" />
          <div className="w-48 h-4 rounded bg-white/5" />
        </div>
        <div className="w-28 h-4 rounded bg-white/5" />
      </div>

      {/* Spotlight Widget Skeleton */}
      <div className="rounded-2xl p-5 bg-white/5 border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10" />
          <div className="space-y-2">
            <div className="w-32 h-4 rounded-full bg-white/10" />
            <div className="w-48 h-6 rounded bg-white/10" />
            <div className="w-64 h-3 rounded bg-white/5" />
          </div>
        </div>
        <div className="w-32 h-10 rounded-2xl bg-white/10 self-end md:self-center" />
      </div>

      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl p-4 bg-white/5 border border-white/10 space-y-2">
            <div className="w-20 h-3 rounded bg-white/10" />
            <div className="w-12 h-7 rounded bg-white/15" />
            <div className="w-28 h-3 rounded bg-white/5" />
          </div>
        ))}
      </div>

      {/* Filter Bar Skeleton */}
      <div className="rounded-2xl p-3 bg-white/5 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="w-24 h-7 rounded-xl bg-white/10" />
          ))}
        </div>
        <div className="w-32 h-8 rounded-xl bg-white/10" />
      </div>

      {/* Holiday Cards Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-2xl p-4 bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10" />
                <div className="space-y-1">
                  <div className="w-32 h-4 rounded bg-white/15" />
                  <div className="w-24 h-3 rounded bg-white/10 font-mono" />
                </div>
              </div>
            </div>
            <div className="w-full h-8 rounded-xl bg-white/5" />
            <div className="flex items-center justify-between pt-2 border-t border-white/5">
              <div className="w-20 h-3 rounded bg-white/10" />
              <div className="w-16 h-4 rounded-full bg-white/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default HolidaySkeletonLoader;
