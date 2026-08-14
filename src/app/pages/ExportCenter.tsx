import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router";
import {
  ArrowLeft,
  Download,
  Copy,
  Image as ImageIcon,
  FileSpreadsheet,
  FileText,
  Code2,
  FileCode,
  File,
  Check,
  Calendar,
  Filter,
  Eye,
  Sparkles,
  Share2,
  Settings2,
  Maximize2,
  Minimize2,
  Layers,
  ChevronRight,
  Info,
  Building2,
  Users,
  ShieldCheck,
  RefreshCw,
  Sliders,
  Send,
  Printer,
  Table,
} from "lucide-react";
import { storage } from "../utils/storage";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { toast } from "sonner";
import { format, subDays, parseISO } from "date-fns";
import {
  ExportDurationType,
  ExportFormatType,
  FilterStatusType,
  ExportEngineOptions,
  processExportData,
  exportDataAsCSV,
  exportDataAsExcel,
  exportDataAsPDF,
  exportDataAsMarkdown,
  exportDataAsJSON,
  exportDataAsTXT,
  exportElementAsImage,
  copyElementImageToClipboard,
  getExportMetadata,
} from "../utils/exportCenterEngine";
import { VisualReportCard } from "../components/VisualReportCard";

export function ExportCenter() {
  const navigate = useNavigate();
  const reportCardRef = useRef<HTMLDivElement>(null);

  // Raw data from storage
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<Record<string, any>>({});
  const [availableClasses, setAvailableClasses] = useState<string[]>([]);

  // Configuration state
  const [duration, setDuration] = useState<ExportDurationType>("today");
  const [singleDate, setSingleDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 7), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<FilterStatusType>("all");
  const [anonymizeNames, setAnonymizeNames] = useState<boolean>(false);
  const [imageTheme, setImageTheme] = useState<"glass" | "dark" | "editorial" | "neon">("glass");
  const [imageScale, setImageScale] = useState<number>(2);
  const [pdfOrientation, setPdfOrientation] = useState<"portrait" | "landscape">("portrait");
  const [includeCharts, setIncludeCharts] = useState<boolean>(true);
  const [includeSignatures, setIncludeSignatures] = useState<boolean>(true);
  const [customNotes, setCustomNotes] = useState<string>("");
  const [reportTitle, setReportTitle] = useState<string>("");

  // UI tabs & states
  const [selectedFormat, setSelectedFormat] = useState<ExportFormatType>("image");
  const [previewMode, setPreviewMode] = useState<"visual" | "raw">("visual");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);

  // Load students & attendance on mount
  useEffect(() => {
    const loadedStudents = storage.getStudents() || [];
    setStudents(loadedStudents);

    const loadedAttendance = storage.getAttendance() || {};
    setAttendanceData(loadedAttendance);

    // Extract unique classes
    const classes = new Set<string>();
    loadedStudents.forEach((s: any) => {
      if (s.className) classes.add(s.className);
      if (s.class) classes.add(s.class);
      if (s.department) classes.add(s.department);
    });
    setAvailableClasses(Array.from(classes));

    const meta = getExportMetadata();
    setReportTitle(`${meta.className} Attendance Analytics Report`);
  }, []);

  // Process data based on active configuration
  const processedData = useMemo(() => {
    const options: ExportEngineOptions = {
      duration,
      singleDate,
      startDate,
      endDate,
      selectedClass,
      statusFilter,
      anonymizeNames,
      imageTheme,
      imageScale,
      includeCharts,
      includeSignatures,
      customNotes,
      reportTitle,
    };
    return processExportData(students, attendanceData, options);
  }, [
    students,
    attendanceData,
    duration,
    singleDate,
    startDate,
    endDate,
    selectedClass,
    statusFilter,
    anonymizeNames,
    imageTheme,
    imageScale,
    includeCharts,
    includeSignatures,
    customNotes,
    reportTitle,
  ]);

  // Main Export Dispatcher
  const handleExport = async (formatType: ExportFormatType = selectedFormat) => {
    try {
      setIsExporting(true);
      sounds.playClick();
      haptics.medium();

      switch (formatType) {
        case "image":
          if (reportCardRef.current) {
            const filename = `AttendX-Analytics-${processedData.dateRange.start}.png`;
            await exportElementAsImage(reportCardRef.current, filename, imageScale);
          } else {
            toast.error("Visual report preview is still loading...");
          }
          break;

        case "csv":
          exportDataAsCSV(processedData);
          break;

        case "excel":
          exportDataAsExcel(processedData);
          break;

        case "pdf":
          exportDataAsPDF(processedData, pdfOrientation);
          break;

        case "markdown":
          exportDataAsMarkdown(processedData);
          break;

        case "json":
          exportDataAsJSON(processedData);
          break;

        case "txt":
          exportDataAsTXT(processedData);
          break;
      }
    } catch (err: any) {
      toast.error("Export error: " + (err?.message || "Please retry."));
    } finally {
      setIsExporting(false);
    }
  };

  // Copy to clipboard handler
  const handleCopyClipboard = async (formatType: ExportFormatType) => {
    sounds.playClick();
    haptics.light();

    if (formatType === "image") {
      if (reportCardRef.current) {
        await copyElementImageToClipboard(reportCardRef.current, imageScale);
        setCopiedFormat("image");
        setTimeout(() => setCopiedFormat(null), 2500);
      }
      return;
    }

    let textContent = "";
    if (formatType === "markdown") {
      // Generate markdown string
      let md = `# 📊 ${processedData.title}\n\n`;
      md += `> **Period:** ${processedData.dateLabel}\n`;
      md += `> **Overall Attendance:** ${processedData.stats.overallPercentage}%\n\n`;
      md += `| # | Roll No | Student Name | Present | Absent | Rate |\n| :-: | :--- | :--- | :-: | :-: | :---: |\n`;
      processedData.filteredStudents.forEach((s, idx) => {
        md += `| ${idx + 1} | \`${s.rollNo}\` | **${s.displayName}** | ${s.presentDays} | ${s.absentDays} | **${s.percentage}%** |\n`;
      });
      textContent = md;
    } else if (formatType === "json") {
      textContent = JSON.stringify(
        {
          metadata: processedData.metadata,
          stats: processedData.stats,
          students: processedData.filteredStudents,
        },
        null,
        2
      );
    } else if (formatType === "txt") {
      textContent = `${processedData.title}\nPeriod: ${processedData.dateLabel}\nOverall: ${processedData.stats.overallPercentage}%\n\n` +
        processedData.filteredStudents.map((s) => `${s.rollNo} ${s.displayName} - ${s.percentage}%`).join("\n");
    }

    if (textContent) {
      await navigator.clipboard.writeText(textContent);
      toast.success(`Copied ${formatType.toUpperCase()} to clipboard!`);
      setCopiedFormat(formatType);
      setTimeout(() => setCopiedFormat(null), 2500);
    }
  };

  // Export all formats bundle
  const handleExportAll = async () => {
    sounds.playClick();
    haptics.medium();
    toast.loading("Generating multi-format export package...", { id: "bundle" });
    try {
      exportDataAsCSV(processedData);
      await new Promise((r) => setTimeout(r, 400));
      exportDataAsExcel(processedData);
      await new Promise((r) => setTimeout(r, 400));
      exportDataAsPDF(processedData, pdfOrientation);
      await new Promise((r) => setTimeout(r, 400));
      exportDataAsMarkdown(processedData);
      await new Promise((r) => setTimeout(r, 400));
      exportDataAsJSON(processedData);
      await new Promise((r) => setTimeout(r, 400));
      exportDataAsTXT(processedData);
      if (reportCardRef.current) {
        await new Promise((r) => setTimeout(r, 400));
        await exportElementAsImage(reportCardRef.current, `AttendX-FullReport-${processedData.dateRange.start}.png`, imageScale);
      }
      toast.dismiss("bundle");
      toast.success("All 7 formats generated and downloaded successfully!");
    } catch (err: any) {
      toast.dismiss("bundle");
      toast.error("Package export failed: " + err.message);
    }
  };

  // Format definitions list
  const formatCards = [
    {
      id: "image" as ExportFormatType,
      name: "High-Res Image",
      ext: ".png",
      icon: ImageIcon,
      gradient: "from-purple-500 to-pink-500",
      description: "1-Day / Multi-day visual infographic with circular gauges, KPI metrics & roll call",
      badge: "Visual / 4K",
      features: ["Custom themes", "1x/2x/3x scale", "Shareable snapshot"],
    },
    {
      id: "excel" as ExportFormatType,
      name: "Excel Workbook",
      ext: ".xlsx",
      icon: FileSpreadsheet,
      gradient: "from-emerald-500 to-teal-500",
      description: "Multi-tab spreadsheet: Summary, Student Roster, Daily Matrix & Defaulters list",
      badge: "Multi-Tab",
      features: ["Formula ready", "Daily Matrix grid", "Automated sheets"],
    },
    {
      id: "pdf" as ExportFormatType,
      name: "PDF Document",
      ext: ".pdf",
      icon: FileText,
      gradient: "from-indigo-500 to-blue-500",
      description: "Official institutional report with branded banner, tables, and signature blocks",
      badge: "Official",
      features: ["Print-ready", "Portrait/Landscape", "Signatures included"],
    },
    {
      id: "csv" as ExportFormatType,
      name: "CSV Spreadsheet",
      ext: ".csv",
      icon: Table,
      gradient: "from-amber-500 to-orange-500",
      description: "Universal UTF-8 formatted CSV, perfect for Excel, Google Sheets, or ERP import",
      badge: "Universal",
      features: ["UTF-8 BOM", "Row-by-row matrix", "ERP compatible"],
    },
    {
      id: "markdown" as ExportFormatType,
      name: "Markdown",
      ext: ".md",
      icon: FileCode,
      gradient: "from-cyan-500 to-blue-500",
      description: "GitHub-flavored markdown tables with status badges for Notion, Obsidian & Docs",
      badge: "Documentation",
      features: ["GitHub Tables", "Emoji badges", "Instant copy"],
    },
    {
      id: "json" as ExportFormatType,
      name: "JSON Payload",
      ext: ".json",
      icon: Code2,
      gradient: "from-rose-500 to-orange-500",
      description: "Complete structured JSON dataset with metadata, records, timeline & calculations",
      badge: "Developer",
      features: ["Schema compliant", "Full timestamps", "API ready"],
    },
    {
      id: "txt" as ExportFormatType,
      name: "Plain Text / ASCII",
      ext: ".txt",
      icon: File,
      gradient: "from-slate-500 to-zinc-500",
      description: "Framed ASCII Unicode table, ideal for SMS alerts, WhatsApp broadcasts & prints",
      badge: "Broadcast",
      features: ["Boxed dividers", "WhatsApp ready", "Monospace format"],
    },
  ];

  return (
    <div className="min-h-screen text-slate-100 pb-28 pt-2 px-3 sm:px-6 max-w-7xl mx-auto">
      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              sounds.playClick();
              navigate("/app/analytics");
            }}
            className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-white transition-colors flex items-center justify-center shrink-0"
            title="Back to Analytics"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
                Export Center
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-purple-400" />
                7 Formats Supported
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Generate, preview, customize, and export attendance records & infographics in any format.
            </p>
          </div>
        </div>

        {/* Action Shortcuts */}
        <div className="flex items-center gap-2 flex-wrap">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExportAll}
            className="px-3.5 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-lg shadow-purple-950/40"
          >
            <Layers className="w-4 h-4 text-purple-300" />
            <span>Export All Formats</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleExport()}
            disabled={isExporting}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-xl shadow-purple-950/60 border border-purple-400/30 transition-all disabled:opacity-50"
          >
            {isExporting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Download {selectedFormat.toUpperCase()}</span>
          </motion.button>
        </div>
      </div>

      {/* ── TOP STATS BAR ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="glass-strong rounded-2xl p-3.5 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Enrolled Students</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-xl font-bold text-white mt-1">{processedData.stats.totalStudents}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{processedData.metadata.className}</p>
        </div>

        <div className="glass-strong rounded-2xl p-3.5 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Overall Attendance</span>
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-bold text-emerald-400 mt-1">{processedData.stats.overallPercentage}%</p>
          <p className="text-[10px] text-slate-500 mt-0.5">{processedData.stats.totalActiveDays} Recorded Days</p>
        </div>

        <div className="glass-strong rounded-2xl p-3.5 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Present / Absent</span>
            <Building2 className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-xl font-bold text-white mt-1">
            <span className="text-emerald-400">{processedData.stats.totalPresent}</span>
            <span className="text-slate-500 text-sm mx-1.5">/</span>
            <span className="text-rose-400">{processedData.stats.totalAbsent}</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">Sessions marked</p>
        </div>

        <div className="glass-strong rounded-2xl p-3.5 border border-white/10">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Defaulters Watchlist</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl font-bold text-amber-400 mt-1">{processedData.stats.defaultersCount}</p>
          <p className="text-[10px] text-slate-500 mt-0.5">&lt; 75% attendance</p>
        </div>
      </div>

      {/* ── MAIN WORKSPACE GRID ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── LEFT COLUMN: CONTROLS & FORMAT SELECTION (5 cols) ───────── */}
        <div className="lg:col-span-5 space-y-6">
          {/* Format Selector Grid */}
          <div className="glass-strong rounded-3xl p-5 border border-white/10 shadow-xl">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                Select Export Format
              </h2>
              <span className="text-[11px] text-purple-300 font-mono">
                {selectedFormat.toUpperCase()} active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {formatCards.map((fmt) => {
                const isSelected = selectedFormat === fmt.id;
                const Icon = fmt.icon;

                return (
                  <motion.div
                    key={fmt.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSelectedFormat(fmt.id);
                      sounds.playClick();
                      haptics.light();
                    }}
                    className={`p-3 rounded-2xl cursor-pointer transition-all relative overflow-hidden border ${
                      isSelected
                        ? "bg-purple-900/40 border-purple-400/60 shadow-lg shadow-purple-950/50"
                        : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10"
                    }`}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="activeFormatPill"
                        className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 rounded-2xl pointer-events-none"
                      />
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <div className={`p-2 rounded-xl bg-gradient-to-tr ${fmt.gradient} text-white shadow-md`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                        {fmt.ext}
                      </span>
                    </div>

                    <h3 className="text-xs font-bold text-white mt-2.5">{fmt.name}</h3>
                    <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                      {fmt.description}
                    </p>

                    {isSelected && (
                      <div className="mt-2.5 pt-2 border-t border-purple-500/20 flex items-center justify-between text-[10px]">
                        <span className="text-purple-300 font-semibold flex items-center gap-1">
                          <Check className="w-3 h-3 text-emerald-400" /> Selected
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyClipboard(fmt.id);
                          }}
                          className="text-slate-300 hover:text-white flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10"
                          title="Copy format content"
                        >
                          {copiedFormat === fmt.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copy</span>
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Duration & Date Range Settings */}
          <div className="glass-strong rounded-3xl p-5 border border-white/10 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                Duration & Timeline
              </h2>
              <span className="text-[11px] text-emerald-400 font-medium">{processedData.dateLabel}</span>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "today" as ExportDurationType, label: "Today (1D)" },
                { id: "yesterday" as ExportDurationType, label: "Yesterday" },
                { id: "single_date" as ExportDurationType, label: "Specific Date" },
                { id: "this_week" as ExportDurationType, label: "This Week" },
                { id: "last_7_days" as ExportDurationType, label: "Last 7 Days" },
                { id: "this_month" as ExportDurationType, label: "This Month" },
                { id: "last_30_days" as ExportDurationType, label: "Last 30 Days" },
                { id: "this_semester" as ExportDurationType, label: "Semester" },
                { id: "custom" as ExportDurationType, label: "Custom Range" },
              ].map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setDuration(d.id);
                    sounds.playClick();
                    haptics.light();
                  }}
                  className={`py-2 px-2 text-xs font-semibold rounded-xl transition-all text-center border ${
                    duration === d.id
                      ? "bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-950/40"
                      : "bg-white/[0.04] text-slate-300 hover:text-white hover:bg-white/[0.08] border-white/10"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* Specific Date Picker (when single_date is selected) */}
            {duration === "single_date" && (
              <div className="p-3 rounded-2xl bg-purple-950/30 border border-purple-500/30 space-y-1.5 animate-fadeIn">
                <label className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Pick Target Session Date:
                </label>
                <input
                  type="date"
                  value={singleDate}
                  onChange={(e) => setSingleDate(e.target.value)}
                  className="w-full bg-slate-900 text-white text-xs font-mono px-3 py-2 rounded-xl border border-white/20 focus:outline-none focus:border-purple-400"
                />
              </div>
            )}

            {/* Custom Range Pickers */}
            {duration === "custom" && (
              <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-purple-950/30 border border-purple-500/30 animate-fadeIn">
                <div>
                  <label className="text-[11px] font-semibold text-purple-300 block mb-1">From Date:</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-900 text-white text-xs font-mono px-2.5 py-1.5 rounded-xl border border-white/20"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-purple-300 block mb-1">To Date:</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-900 text-white text-xs font-mono px-2.5 py-1.5 rounded-xl border border-white/20"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Filters & Customization Settings */}
          <div className="glass-strong rounded-3xl p-5 border border-white/10 shadow-xl space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              Customization & Filters
            </h2>

            {/* Class / Batch Selector */}
            {availableClasses.length > 0 && (
              <div>
                <label className="text-xs text-slate-400 block mb-1">Target Class / Section:</label>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-white/15 focus:outline-none focus:border-purple-400"
                >
                  <option value="all">All Classes / Cohort</option>
                  {availableClasses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Status Filter */}
            <div>
              <label className="text-xs text-slate-400 block mb-1">Student Scope Filter:</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as FilterStatusType)}
                className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-white/15 focus:outline-none focus:border-purple-400"
              >
                <option value="all">All Students ({students.length})</option>
                <option value="defaulters">Defaulters Only (&lt; 75% Attendance)</option>
                <option value="high_achievers">High Achievers Only (&gt;= 90%)</option>
                {duration === "today" || duration === "yesterday" || duration === "single_date" ? (
                  <>
                    <option value="present">Present Students Only</option>
                    <option value="absent">Absent Students Only</option>
                    <option value="onduty">On-Duty Students Only</option>
                  </>
                ) : null}
              </select>
            </div>

            {/* Format Specific Options */}
            {selectedFormat === "image" && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Visual Theme:</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: "glass", label: "Glass" },
                      { id: "dark", label: "Obsidian" },
                      { id: "editorial", label: "Editorial" },
                      { id: "neon", label: "Neon" },
                    ].map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setImageTheme(t.id as any)}
                        className={`py-1.5 text-xs rounded-xl font-medium border ${
                          imageTheme === t.id
                            ? "bg-purple-600 text-white border-purple-400 shadow-sm"
                            : "bg-white/5 text-slate-300 border-white/10"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Image Quality / Resolution:</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { scale: 1, label: "1x Standard" },
                      { scale: 2, label: "2x Retina HD" },
                      { scale: 3, label: "3x 4K Ultra" },
                    ].map((res) => (
                      <button
                        key={res.scale}
                        onClick={() => setImageScale(res.scale)}
                        className={`py-1.5 text-xs rounded-xl font-medium border ${
                          imageScale === res.scale
                            ? "bg-purple-600 text-white border-purple-400 shadow-sm"
                            : "bg-white/5 text-slate-300 border-white/10"
                        }`}
                      >
                        {res.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedFormat === "pdf" && (
              <div className="pt-2 border-t border-white/10">
                <label className="text-xs text-slate-400 block mb-1.5">PDF Page Orientation:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPdfOrientation("portrait")}
                    className={`py-2 text-xs rounded-xl font-medium border ${
                      pdfOrientation === "portrait"
                        ? "bg-purple-600 text-white border-purple-400"
                        : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    Portrait (Vertical)
                  </button>
                  <button
                    onClick={() => setPdfOrientation("landscape")}
                    className={`py-2 text-xs rounded-xl font-medium border ${
                      pdfOrientation === "landscape"
                        ? "bg-purple-600 text-white border-purple-400"
                        : "bg-white/5 text-slate-300 border-white/10"
                    }`}
                  >
                    Landscape (Wide)
                  </button>
                </div>
              </div>
            )}

            {/* General Toggles */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer p-1.5 rounded-lg hover:bg-white/5">
                <span>Anonymize Student Names (Audit Safe)</span>
                <input
                  type="checkbox"
                  checked={anonymizeNames}
                  onChange={(e) => setAnonymizeNames(e.target.checked)}
                  className="rounded accent-purple-600 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer p-1.5 rounded-lg hover:bg-white/5">
                <span>Include Visual Breakdown Bars</span>
                <input
                  type="checkbox"
                  checked={includeCharts}
                  onChange={(e) => setIncludeCharts(e.target.checked)}
                  className="rounded accent-purple-600 w-4 h-4 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer p-1.5 rounded-lg hover:bg-white/5">
                <span>Include Digital Signatures & Seal</span>
                <input
                  type="checkbox"
                  checked={includeSignatures}
                  onChange={(e) => setIncludeSignatures(e.target.checked)}
                  className="rounded accent-purple-600 w-4 h-4 cursor-pointer"
                />
              </label>
            </div>

            {/* Custom Notes Input */}
            <div className="pt-2 border-t border-white/10">
              <label className="text-xs text-slate-400 block mb-1">
                Attach Custom Remarks / Circular Note:
              </label>
              <textarea
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="e.g., Attendance marked during period 1. Special approval by HOD."
                rows={2}
                className="w-full bg-slate-900 text-white text-xs px-3 py-2 rounded-xl border border-white/15 focus:outline-none focus:border-purple-400 resize-none"
              />
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN: LIVE PREVIEW CANVAS (7 cols) ───────────────── */}
        <div className="lg:col-span-7 space-y-4">
          <div className="glass-strong rounded-3xl p-5 border border-white/10 shadow-2xl">
            {/* Preview Toolbar */}
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-white">Live Export Preview</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                  {selectedFormat === "image" ? "High-Res Render" : `${selectedFormat.toUpperCase()} Preview`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {selectedFormat === "image" && (
                  <button
                    onClick={() => handleCopyClipboard("image")}
                    className="px-2.5 py-1 text-xs rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center gap-1 transition-colors"
                  >
                    {copiedFormat === "image" ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Copy Image</span>
                  </button>
                )}

                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 transition-colors"
                  title="Toggle Fullscreen"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Preview Body */}
            <div className="overflow-x-auto p-1 bg-black/40 rounded-2xl border border-white/5">
              {selectedFormat === "image" ? (
                <div className="flex justify-center p-2">
                  <VisualReportCard
                    ref={reportCardRef}
                    data={processedData}
                    theme={imageTheme}
                    includeCharts={includeCharts}
                    includeSignatures={includeSignatures}
                  />
                </div>
              ) : selectedFormat === "markdown" ? (
                <div className="p-4 font-mono text-xs text-slate-300 whitespace-pre-wrap max-h-[500px] overflow-y-auto">
                  <div className="flex justify-between items-center pb-2 mb-2 border-b border-white/10">
                    <span className="text-[11px] text-purple-300">GitHub Flavored Markdown</span>
                    <button
                      onClick={() => handleCopyClipboard("markdown")}
                      className="text-xs text-emerald-400 flex items-center gap-1 hover:underline"
                    >
                      <Copy className="w-3 h-3" /> Copy Markdown
                    </button>
                  </div>
                  {`# 📊 ${processedData.title}\n\n` +
                    `> **Institution:** ${processedData.metadata.collegeName}\n` +
                    `> **Scope:** ${processedData.dateLabel}\n` +
                    `> **Overall Attendance:** ${processedData.stats.overallPercentage}%\n\n` +
                    `| # | Roll No | Student Name | Present | Absent | Rate |\n| :-: | :--- | :--- | :-: | :-: | :---: |\n` +
                    processedData.filteredStudents
                      .slice(0, 15)
                      .map(
                        (s, i) =>
                          `| ${i + 1} | \`${s.rollNo}\` | ${s.displayName} | ${s.presentDays} | ${s.absentDays} | **${s.percentage}%** |`
                      )
                      .join("\n") +
                    (processedData.filteredStudents.length > 15
                      ? `\n| ... | ... | *+${processedData.filteredStudents.length - 15} more rows* | ... | ... | ... |`
                      : "")}
                </div>
              ) : selectedFormat === "json" ? (
                <div className="p-4 font-mono text-xs text-purple-200 whitespace-pre max-h-[500px] overflow-y-auto">
                  <div className="flex justify-between items-center pb-2 mb-2 border-b border-white/10 font-sans">
                    <span className="text-[11px] text-purple-300">Formatted JSON Schema v2.0</span>
                    <button
                      onClick={() => handleCopyClipboard("json")}
                      className="text-xs text-emerald-400 flex items-center gap-1 hover:underline"
                    >
                      <Copy className="w-3 h-3" /> Copy JSON
                    </button>
                  </div>
                  {JSON.stringify(
                    {
                      app: "AttendX Nova",
                      generatedAt: processedData.metadata.generatedAt,
                      scope: processedData.dateLabel,
                      summary: processedData.stats,
                      sampleStudents: processedData.filteredStudents.slice(0, 5),
                    },
                    null,
                    2
                  )}
                </div>
              ) : (
                /* CSV / Excel / TXT / PDF visual summary view */
                <div className="p-4 space-y-3">
                  <div className="p-3.5 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-white">{processedData.title}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {processedData.metadata.collegeName} • {processedData.dateLabel}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-purple-600/30 text-purple-300 text-xs font-bold border border-purple-500/30">
                      {selectedFormat.toUpperCase()} Ready
                    </span>
                  </div>

                  {/* Render Table Preview */}
                  <div className="rounded-xl overflow-hidden border border-white/10">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-white/10 text-slate-300 font-bold">
                        <tr>
                          <th className="p-2 w-10 text-center">#</th>
                          <th className="p-2">Roll No</th>
                          <th className="p-2">Student Name</th>
                          <th className="p-2 text-center">Present</th>
                          <th className="p-2 text-center">Absent</th>
                          <th className="p-2 text-center">Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {processedData.filteredStudents.slice(0, 10).map((s, idx) => (
                          <tr key={s.id || idx} className="hover:bg-white/[0.02]">
                            <td className="p-2 text-center text-slate-500">{idx + 1}</td>
                            <td className="p-2 font-mono text-purple-300">{s.rollNo}</td>
                            <td className="p-2 text-white">{s.displayName}</td>
                            <td className="p-2 text-center text-emerald-400 font-mono">{s.presentDays}</td>
                            <td className="p-2 text-center text-rose-400 font-mono">{s.absentDays}</td>
                            <td className="p-2 text-center font-bold text-white font-mono">{s.percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {processedData.filteredStudents.length > 10 && (
                    <p className="text-center text-xs text-slate-500">
                      + {processedData.filteredStudents.length - 10} more students included in the final export
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Export Trigger for Preview Panel */}
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between flex-wrap gap-2">
              <div className="text-xs text-slate-400">
                <span>Output File: </span>
                <strong className="text-white font-mono">
                  AttendX-Report-{processedData.dateRange.start}.{selectedFormat === "image" ? "png" : selectedFormat}
                </strong>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleExport()}
                disabled={isExporting}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-xl shadow-purple-950/60 border border-purple-400/30 transition-all"
              >
                {isExporting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Export & Download {selectedFormat.toUpperCase()}</span>
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* ── FULLSCREEN PREVIEW MODAL ───────────────────────────────────── */}
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md p-4 sm:p-8 flex flex-col items-center justify-center"
            onClick={() => setIsFullscreen(false)}
          >
            <div
              className="relative max-w-5xl w-full max-h-[90vh] overflow-y-auto p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-3">
                <span className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  High-Resolution Preview Snapshot
                </span>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                >
                  Close (ESC)
                </button>
              </div>

              <div className="flex justify-center">
                <VisualReportCard
                  data={processedData}
                  theme={imageTheme}
                  includeCharts={includeCharts}
                  includeSignatures={includeSignatures}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
