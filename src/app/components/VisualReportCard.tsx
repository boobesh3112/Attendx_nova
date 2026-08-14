import React, { forwardRef } from "react";
import { format } from "date-fns";
import { CheckCircle2, XCircle, Award, AlertTriangle, Users, Calendar, ShieldCheck, Sparkles, TrendingUp, Clock, GraduationCap, Building2 } from "lucide-react";
import { ProcessedExportData } from "../utils/exportCenterEngine";
import { QRCodeSVG } from "qrcode.react";

export interface VisualReportCardProps {
  data: ProcessedExportData;
  theme?: "glass" | "dark" | "editorial" | "neon";
  includeCharts?: boolean;
  includeSignatures?: boolean;
  compact?: boolean;
}

export const VisualReportCard = forwardRef<HTMLDivElement, VisualReportCardProps>(
  ({ data, theme = "glass", includeCharts = true, includeSignatures = true, compact = false }, ref) => {
    const { stats, metadata, dateLabel, filteredStudents, title, notes } = data;

    // Theme CSS classes
    const themeStyles = {
      glass: {
        wrapper: "bg-slate-950/95 text-white border border-purple-500/30 shadow-2xl shadow-purple-950/50 backdrop-blur-xl",
        headerGradient: "bg-gradient-to-r from-purple-900/90 via-indigo-900/90 to-slate-900/90 border-b border-purple-500/30",
        statCard: "bg-white/[0.06] border border-white/10 backdrop-blur-md",
        tableHeader: "bg-purple-950/60 text-purple-200 border-b border-purple-500/20",
        tableRowEven: "bg-white/[0.02]",
        tableRowOdd: "bg-transparent",
        accent: "text-purple-400",
        badgeP: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30",
        badgeA: "bg-rose-500/20 text-rose-300 border border-rose-500/30",
        badgeOD: "bg-amber-500/20 text-amber-300 border border-amber-500/30",
      },
      dark: {
        wrapper: "bg-zinc-950 text-zinc-100 border border-zinc-800 shadow-2xl shadow-black",
        headerGradient: "bg-gradient-to-r from-zinc-900 via-zinc-800 to-zinc-900 border-b border-zinc-800",
        statCard: "bg-zinc-900/80 border border-zinc-800",
        tableHeader: "bg-zinc-900 text-zinc-300 border-b border-zinc-800",
        tableRowEven: "bg-zinc-900/30",
        tableRowOdd: "bg-transparent",
        accent: "text-emerald-400",
        badgeP: "bg-emerald-950/60 text-emerald-400 border border-emerald-800/60",
        badgeA: "bg-rose-950/60 text-rose-400 border border-rose-800/60",
        badgeOD: "bg-amber-950/60 text-amber-400 border border-amber-800/60",
      },
      editorial: {
        wrapper: "bg-white text-slate-900 border border-slate-200 shadow-xl",
        headerGradient: "bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white",
        statCard: "bg-slate-50 border border-slate-200",
        tableHeader: "bg-slate-100 text-slate-700 border-b border-slate-200",
        tableRowEven: "bg-slate-50/60",
        tableRowOdd: "bg-white",
        accent: "text-indigo-600",
        badgeP: "bg-emerald-50 text-emerald-700 border border-emerald-200",
        badgeA: "bg-rose-50 text-rose-700 border border-rose-200",
        badgeOD: "bg-amber-50 text-amber-700 border border-amber-200",
      },
      neon: {
        wrapper: "bg-slate-950 text-white border-2 border-fuchsia-500/50 shadow-2xl shadow-fuchsia-900/40",
        headerGradient: "bg-gradient-to-r from-fuchsia-900/80 via-purple-900/80 to-cyan-900/80 border-b border-cyan-500/30",
        statCard: "bg-slate-900/90 border border-fuchsia-500/20",
        tableHeader: "bg-purple-950/80 text-cyan-300 border-b border-cyan-500/30",
        tableRowEven: "bg-fuchsia-950/10",
        tableRowOdd: "bg-transparent",
        accent: "text-cyan-400",
        badgeP: "bg-cyan-950/80 text-cyan-300 border border-cyan-400/40 shadow-[0_0_8px_rgba(6,182,212,0.3)]",
        badgeA: "bg-rose-950/80 text-rose-300 border border-rose-400/40 shadow-[0_0_8px_rgba(244,63,94,0.3)]",
        badgeOD: "bg-amber-950/80 text-amber-300 border border-amber-400/40",
      },
    }[theme];

    // Compute status circle circumference
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (stats.overallPercentage / 100) * circumference;

    return (
      <div
        ref={ref}
        data-export-card="true"
        className={`w-full rounded-3xl overflow-hidden font-sans select-none transition-all duration-200 ${themeStyles.wrapper}`}
        style={{ minWidth: "640px", maxWidth: "920px", margin: "0 auto" }}
      >
        {/* ── HEADER BANNER ────────────────────────────────────────── */}
        <div className={`p-6 sm:p-7 relative overflow-hidden ${themeStyles.headerGradient}`}>
          {/* Subtle Ambient Orbs */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-purple-950/60 shrink-0 border border-white/20">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 border border-white/15">
                    Official Attendance Record
                  </span>
                  <span className="flex items-center gap-1 text-[11px] text-emerald-300 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified System Export
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1">
                  {metadata.collegeName}
                </h1>
                <p className="text-xs sm:text-sm text-white/80 font-medium flex items-center gap-2 mt-0.5">
                  <span>{title}</span>
                  <span>•</span>
                  <span className="text-purple-300">{metadata.department}</span>
                </p>
              </div>
            </div>

            {/* Date Badge & QR Code */}
            <div className="flex items-center gap-3 shrink-0 self-start sm:self-center bg-black/20 p-2.5 rounded-2xl border border-white/10">
              <div className="text-right">
                <div className="flex items-center gap-1 justify-end text-xs text-white/70 font-semibold">
                  <Calendar className="w-3.5 h-3.5 text-purple-300" />
                  <span>{dateLabel}</span>
                </div>
                <div className="text-[10px] text-white/50 mt-0.5 flex items-center gap-1 justify-end">
                  <Clock className="w-3 h-3" />
                  <span>{metadata.generatedAt}</span>
                </div>
              </div>
              <div className="bg-white p-1 rounded-xl shadow">
                <QRCodeSVG
                  value={`attendx://verify?class=${encodeURIComponent(metadata.className)}&date=${encodeURIComponent(data.dateRange.start)}&rate=${stats.overallPercentage}`}
                  size={36}
                  level="L"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── KPI HIGHLIGHTS & DIAL SECTION ──────────────────────── */}
        <div className="p-6 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            {/* Left Big Circular Gauge Card */}
            <div className={`sm:col-span-5 p-5 rounded-2xl flex items-center gap-5 relative overflow-hidden ${themeStyles.statCard}`}>
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    className="stroke-white/10"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    stroke={stats.overallPercentage >= 75 ? "#10b981" : "#f43f5e"}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black tracking-tight">{stats.overallPercentage}%</span>
                  <span className="text-[9px] uppercase font-bold tracking-wider text-white/50">Overall</span>
                </div>
              </div>

              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white/70">
                    Session Status
                  </span>
                </div>
                <div className="text-base font-bold text-white flex items-center gap-1.5">
                  {stats.overallPercentage >= 75 ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> High Attendance
                    </span>
                  ) : (
                    <span className="text-rose-400 flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4" /> Needs Followup
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-white/60 leading-tight">
                  Class: <strong className="text-white/90">{metadata.className}</strong>
                </p>
                <p className="text-[11px] text-white/60 leading-tight">
                  Tutor: <strong className="text-white/90">{metadata.tutorName}</strong>
                </p>
              </div>
            </div>

            {/* Right Mini Stat Boxes */}
            <div className="sm:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Total Students */}
              <div className={`p-3.5 rounded-2xl flex flex-col justify-between ${themeStyles.statCard}`}>
                <div className="flex items-center justify-between text-white/60">
                  <span className="text-[10px] font-bold uppercase tracking-wide">Students</span>
                  <Users className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <div className="mt-2">
                  <span className="text-xl sm:text-2xl font-black text-white">{stats.totalStudents}</span>
                  <p className="text-[9px] text-white/40 mt-0.5">Enrolled</p>
                </div>
              </div>

              {/* Present */}
              <div className={`p-3.5 rounded-2xl flex flex-col justify-between ${themeStyles.statCard}`}>
                <div className="flex items-center justify-between text-white/60">
                  <span className="text-[10px] font-bold uppercase tracking-wide">Present</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="mt-2">
                  <span className="text-xl sm:text-2xl font-black text-emerald-400">{stats.totalPresent}</span>
                  <p className="text-[9px] text-emerald-500/70 mt-0.5">Present</p>
                </div>
              </div>

              {/* Absent */}
              <div className={`p-3.5 rounded-2xl flex flex-col justify-between ${themeStyles.statCard}`}>
                <div className="flex items-center justify-between text-white/60">
                  <span className="text-[10px] font-bold uppercase tracking-wide">Absent</span>
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div className="mt-2">
                  <span className="text-xl sm:text-2xl font-black text-rose-400">{stats.totalAbsent}</span>
                  <p className="text-[9px] text-rose-500/70 mt-0.5">Absent</p>
                </div>
              </div>

              {/* Defaulters / On-Duty */}
              <div className={`p-3.5 rounded-2xl flex flex-col justify-between ${themeStyles.statCard}`}>
                <div className="flex items-center justify-between text-white/60">
                  <span className="text-[10px] font-bold uppercase tracking-wide">Defaulters</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <div className="mt-2">
                  <span className="text-xl sm:text-2xl font-black text-amber-400">{stats.defaultersCount}</span>
                  <p className="text-[9px] text-amber-500/70 mt-0.5">&lt; 75% rate</p>
                </div>
              </div>
            </div>
          </div>

          {/* Optional Visual Bar & Breakdown */}
          {includeCharts && (
            <div className={`p-4 rounded-2xl ${themeStyles.statCard}`}>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-white/80 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
                  Attendance Composition Breakdown
                </span>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" /> Present ({stats.totalPresent})
                  </span>
                  <span className="flex items-center gap-1 text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-400" /> Absent ({stats.totalAbsent})
                  </span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <span className="w-2 h-2 rounded-full bg-amber-400" /> On-Duty ({stats.totalOnDuty})
                  </span>
                </div>
              </div>

              {/* Segmented Progress Bar */}
              <div className="h-3 rounded-full bg-white/10 overflow-hidden flex gap-0.5">
                {stats.totalMarkedSessions > 0 ? (
                  <>
                    <div
                      style={{ width: `${(stats.totalPresent / stats.totalMarkedSessions) * 100}%` }}
                      className="bg-emerald-500 h-full transition-all"
                    />
                    <div
                      style={{ width: `${(stats.totalOnDuty / stats.totalMarkedSessions) * 100}%` }}
                      className="bg-amber-500 h-full transition-all"
                    />
                    <div
                      style={{ width: `${(stats.totalAbsent / stats.totalMarkedSessions) * 100}%` }}
                      className="bg-rose-500 h-full transition-all"
                    />
                  </>
                ) : (
                  <div className="bg-white/20 w-full h-full" />
                )}
              </div>
            </div>
          )}

          {/* Notes if present */}
          {notes && (
            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-200">
              <strong className="text-purple-300">Remark / Circular: </strong>
              {notes}
            </div>
          )}

          {/* ── STUDENT ATTENDANCE ROSTER TABLE ────────────────────── */}
          <div className="rounded-2xl overflow-hidden border border-white/10 shadow-sm">
            <div className="p-3 bg-white/[0.04] border-b border-white/10 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white/80 flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-purple-400" />
                Student Roll-Call Register ({filteredStudents.length} Records)
              </h3>
              <span className="text-[10px] text-white/50">
                Scope: {data.datesList.length === 1 ? "Single Day Session" : `${data.datesList.length} Days Aggregated`}
              </span>
            </div>

            <div className="overflow-x-auto max-h-[440px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className={themeStyles.tableHeader}>
                    <th className="py-2.5 px-3 font-bold w-12 text-center">#</th>
                    <th className="py-2.5 px-3 font-bold w-28">Roll No</th>
                    <th className="py-2.5 px-3 font-bold">Student Name</th>
                    {data.datesList.length === 1 ? (
                      <th className="py-2.5 px-3 font-bold text-center w-28">Status</th>
                    ) : (
                      <>
                        <th className="py-2.5 px-2 font-bold text-center w-16">P</th>
                        <th className="py-2.5 px-2 font-bold text-center w-16">A</th>
                        <th className="py-2.5 px-2 font-bold text-center w-16">OD</th>
                        <th className="py-2.5 px-2 font-bold text-center w-20">Rate</th>
                      </>
                    )}
                    <th className="py-2.5 px-3 font-bold text-center w-28">Tier</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStudents.map((st, idx) => {
                    const isSingleDay = data.datesList.length === 1;
                    const singleStatus = isSingleDay ? st.dailyStatus[data.datesList[0]] : null;

                    return (
                      <tr
                        key={st.id || idx}
                        className={idx % 2 === 0 ? themeStyles.tableRowEven : themeStyles.tableRowOdd}
                      >
                        <td className="py-2 px-3 text-center text-white/40 font-mono text-[11px]">{idx + 1}</td>
                        <td className="py-2 px-3 font-mono font-medium text-white/90">{st.rollNo}</td>
                        <td className="py-2 px-3 font-medium text-white">
                          <div className="flex items-center gap-2">
                            <span>{st.displayName}</span>
                            {st.percentage >= 95 && <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          </div>
                        </td>

                        {isSingleDay ? (
                          <td className="py-2 px-3 text-center">
                            {singleStatus === "present" && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${themeStyles.badgeP}`}>
                                <CheckCircle2 className="w-3 h-3" /> Present
                              </span>
                            )}
                            {singleStatus === "absent" && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${themeStyles.badgeA}`}>
                                <XCircle className="w-3 h-3" /> Absent
                              </span>
                            )}
                            {singleStatus === "onduty" && (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${themeStyles.badgeOD}`}>
                                <Award className="w-3 h-3" /> On-Duty
                              </span>
                            )}
                            {(!singleStatus || singleStatus === "unmarked" || singleStatus === "no_session") && (
                              <span className="text-white/30 text-[11px]">—</span>
                            )}
                          </td>
                        ) : (
                          <>
                            <td className="py-2 px-2 text-center font-mono text-emerald-400 font-semibold">{st.presentDays}</td>
                            <td className="py-2 px-2 text-center font-mono text-rose-400 font-semibold">{st.absentDays}</td>
                            <td className="py-2 px-2 text-center font-mono text-amber-400 font-semibold">{st.onDutyDays}</td>
                            <td className="py-2 px-2 text-center font-mono font-bold text-white">{st.percentage}%</td>
                          </>
                        )}

                        <td className="py-2 px-3 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              st.percentage >= 90
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                : st.percentage >= 75
                                ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                                : st.percentage >= 60
                                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                                : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            }`}
                          >
                            {st.statusTier}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── SIGNATURES & OFFICIAL SEAL FOOTER ─────────────────── */}
          {includeSignatures && (
            <div className="pt-4 border-t border-white/10 flex items-end justify-between gap-6 text-xs text-white/60">
              <div className="space-y-1">
                <div className="w-36 border-b border-white/30 mb-1" />
                <p className="font-semibold text-white/80">{metadata.senderName}</p>
                <p className="text-[10px] text-white/40">Class Representative</p>
              </div>

              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" /> Official Seal • AttendX
                </div>
                <p className="text-[9px] text-white/40">Auto-Generated Digital Report</p>
              </div>

              <div className="space-y-1 text-right">
                <div className="w-36 border-b border-white/30 mb-1 ml-auto" />
                <p className="font-semibold text-white/80">{metadata.tutorName}</p>
                <p className="text-[10px] text-white/40">Faculty Incharge / HOD</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
);
