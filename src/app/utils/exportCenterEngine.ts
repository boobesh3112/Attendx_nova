import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as htmlToImage from "html-to-image";
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isWithinInterval, parseISO } from "date-fns";
import { toast } from "sonner";
import { sounds } from "./sounds";
import { haptics } from "./haptics";
import confetti from "canvas-confetti";

export type ExportDurationType =
  | "today"
  | "yesterday"
  | "single_date"
  | "this_week"
  | "last_7_days"
  | "this_month"
  | "last_30_days"
  | "this_semester"
  | "custom"
  | "all_time";

export type ExportFormatType = "image" | "csv" | "pdf" | "excel" | "markdown" | "json" | "txt";

export type FilterStatusType = "all" | "present" | "absent" | "onduty" | "defaulters" | "high_achievers";

export interface ExportEngineOptions {
  duration: ExportDurationType;
  singleDate?: string; // YYYY-MM-DD
  startDate?: string;  // YYYY-MM-DD
  endDate?: string;    // YYYY-MM-DD
  selectedClass?: string;
  statusFilter: FilterStatusType;
  anonymizeNames?: boolean;
  imageTheme?: "glass" | "dark" | "editorial" | "neon";
  imageScale?: number; // 1, 2, 3
  includeCharts?: boolean;
  includeSignatures?: boolean;
  customNotes?: string;
  reportTitle?: string;
}

export interface ProcessedExportData {
  title: string;
  notes: string;
  dateLabel: string;
  dateRange: { start: string; end: string };
  datesList: string[];
  students: any[];
  filteredStudents: any[];
  attendanceRecords: Record<string, any>;
  stats: {
    totalStudents: number;
    totalActiveDays: number;
    totalMarkedSessions: number;
    totalPresent: number;
    totalAbsent: number;
    totalOnDuty: number;
    overallPercentage: number;
    bestDay: { date: string; percentage: number; present: number } | null;
    worstDay: { date: string; percentage: number; present: number } | null;
    defaultersCount: number;
    highAchieversCount: number;
  };
  studentStats: Array<{
    id: string;
    rollNo: string;
    name: string;
    displayName: string;
    department?: string;
    className?: string;
    phone?: string;
    presentDays: number;
    absentDays: number;
    onDutyDays: number;
    totalRecorded: number;
    percentage: number;
    statusTier: "Excellent" | "Good" | "Average" | "Defaulter";
    dailyStatus: Record<string, string>;
  }>;
  dailyTimeline: Array<{
    date: string;
    formattedDate: string;
    dayName: string;
    present: number;
    absent: number;
    onDuty: number;
    total: number;
    percentage: number;
  }>;
  metadata: {
    className: string;
    department: string;
    semester: string;
    section: string;
    collegeName: string;
    tutorName: string;
    tutorEmail: string;
    senderName: string;
    generatedAt: string;
  };
}

/**
 * Extract system metadata from localStorage
 */
export function getExportMetadata() {
  let setupData: any = {};
  let user: any = {};
  try {
    setupData = JSON.parse(localStorage.getItem("setupData") || "{}");
  } catch {}
  try {
    user = JSON.parse(localStorage.getItem("user") || "{}");
  } catch {}

  const className =
    setupData.className ||
    [
      setupData.department,
      setupData.semester ? `Sem ${setupData.semester}` : "",
      setupData.section ? `Sec ${setupData.section}` : "",
    ]
      .filter(Boolean)
      .join(" - ") ||
    "AttendX Class";

  return {
    className,
    department: setupData.department || "Computer Science & Engineering",
    semester: setupData.semester ? `Semester ${setupData.semester}` : "Semester 1",
    section: setupData.section || "A",
    collegeName: setupData.collegeName || "AttendX Nova Institute of Technology",
    tutorName: setupData.tutorName || user.name || "Faculty Incharge",
    tutorEmail: setupData.tutorEmail || user.email || "faculty@attendx.edu",
    senderName: user.name || setupData.name || "Class Representative",
    generatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
  };
}

/**
 * Core Data Processing Engine
 */
export function processExportData(
  allStudents: any[],
  attendanceData: Record<string, any>,
  options: ExportEngineOptions
): ProcessedExportData {
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  let dates: string[] = [];
  let dateLabel = "Selected Duration";

  const allRecordedDates = Object.keys(attendanceData).sort();

  switch (options.duration) {
    case "today":
      dates = [todayStr];
      dateLabel = `Today (${format(today, "dd MMM yyyy")})`;
      break;

    case "yesterday": {
      const yesterday = subDays(today, 1);
      const yesterdayStr = format(yesterday, "yyyy-MM-dd");
      dates = [yesterdayStr];
      dateLabel = `Yesterday (${format(yesterday, "dd MMM yyyy")})`;
      break;
    }

    case "single_date": {
      const target = options.singleDate || todayStr;
      dates = [target];
      try {
        dateLabel = format(parseISO(target), "EEEE, dd MMMM yyyy");
      } catch {
        dateLabel = target;
      }
      break;
    }

    case "this_week": {
      const start = startOfWeek(today, { weekStartsOn: 1 });
      const end = endOfWeek(today, { weekStartsOn: 1 });
      dates = eachDayOfInterval({ start, end }).map((d) => format(d, "yyyy-MM-dd"));
      dateLabel = `This Week (${format(start, "dd MMM")} - ${format(end, "dd MMM yyyy")})`;
      break;
    }

    case "last_7_days": {
      const start = subDays(today, 6);
      dates = eachDayOfInterval({ start, end: today }).map((d) => format(d, "yyyy-MM-dd"));
      dateLabel = `Last 7 Days (${format(start, "dd MMM")} - ${format(today, "dd MMM yyyy")})`;
      break;
    }

    case "this_month": {
      const start = startOfMonth(today);
      const end = endOfMonth(today);
      dates = eachDayOfInterval({ start, end }).map((d) => format(d, "yyyy-MM-dd"));
      dateLabel = `This Month (${format(today, "MMMM yyyy")})`;
      break;
    }

    case "last_30_days": {
      const start = subDays(today, 29);
      dates = eachDayOfInterval({ start, end: today }).map((d) => format(d, "yyyy-MM-dd"));
      dateLabel = `Last 30 Days (${format(start, "dd MMM")} - ${format(today, "dd MMM yyyy")})`;
      break;
    }

    case "this_semester": {
      // Typically current semester range ~ past 90 days or all semester records
      const start = subDays(today, 120);
      dates = eachDayOfInterval({ start, end: today }).map((d) => format(d, "yyyy-MM-dd"));
      dateLabel = `Current Academic Semester (${format(start, "MMM yyyy")} - ${format(today, "MMM yyyy")})`;
      break;
    }

    case "custom": {
      const startStr = options.startDate || subDays(today, 7).toISOString().slice(0, 10);
      const endStr = options.endDate || todayStr;
      try {
        const start = parseISO(startStr);
        const end = parseISO(endStr);
        if (start <= end) {
          dates = eachDayOfInterval({ start, end }).map((d) => format(d, "yyyy-MM-dd"));
          dateLabel = `Custom Period (${format(start, "dd MMM yyyy")} to ${format(end, "dd MMM yyyy")})`;
        } else {
          dates = [todayStr];
          dateLabel = `Invalid Date Range`;
        }
      } catch {
        dates = [todayStr];
      }
      break;
    }

    case "all_time":
    default:
      if (allRecordedDates.length > 0) {
        dates = allRecordedDates;
        const first = allRecordedDates[0];
        const last = allRecordedDates[allRecordedDates.length - 1];
        dateLabel = `All Time (${format(parseISO(first), "dd MMM yyyy")} - ${format(parseISO(last), "dd MMM yyyy")})`;
      } else {
        dates = [todayStr];
        dateLabel = `All Time (No previous records)`;
      }
      break;
  }

  // Filter students by class if specified
  let targetStudents = [...allStudents];
  if (options.selectedClass && options.selectedClass !== "all") {
    targetStudents = targetStudents.filter(
      (s) =>
        s.className === options.selectedClass ||
        s.class === options.selectedClass ||
        s.department === options.selectedClass
    );
  }

  // Calculate per-student stats across selected dates
  const studentStats = targetStudents.map((s, index) => {
    let presentDays = 0;
    let absentDays = 0;
    let onDutyDays = 0;
    let totalRecorded = 0;
    const dailyStatus: Record<string, string> = {};

    dates.forEach((dateStr) => {
      const dayData = attendanceData[dateStr];
      if (dayData && Array.isArray(dayData.records)) {
        const rec = dayData.records.find((r: any) => r.id === s.id || r.studentId === s.id);
        if (rec) {
          totalRecorded++;
          dailyStatus[dateStr] = rec.status;
          if (rec.status === "present") presentDays++;
          else if (rec.status === "absent") absentDays++;
          else if (rec.status === "onduty") onDutyDays++;
        } else {
          dailyStatus[dateStr] = "unmarked";
        }
      } else {
        dailyStatus[dateStr] = "no_session";
      }
    });

    const activeTotal = presentDays + absentDays + onDutyDays;
    const percentage = activeTotal > 0 ? Math.round(((presentDays + onDutyDays) / activeTotal) * 100) : 100;

    let statusTier: "Excellent" | "Good" | "Average" | "Defaulter" = "Good";
    if (percentage >= 90) statusTier = "Excellent";
    else if (percentage >= 75) statusTier = "Good";
    else if (percentage >= 60) statusTier = "Average";
    else statusTier = "Defaulter";

    const displayName = options.anonymizeNames ? `Student #${index + 1}` : s.name;

    return {
      id: s.id,
      rollNo: s.rollNo || `S${String(index + 1).padStart(3, "0")}`,
      name: s.name,
      displayName,
      department: s.department,
      className: s.className || s.class,
      phone: s.phone,
      presentDays,
      absentDays,
      onDutyDays,
      totalRecorded,
      percentage,
      statusTier,
      dailyStatus,
    };
  });

  // Filter students based on statusFilter
  let filteredStudents = [...studentStats];
  if (options.statusFilter === "defaulters") {
    filteredStudents = filteredStudents.filter((s) => s.percentage < 75);
  } else if (options.statusFilter === "high_achievers") {
    filteredStudents = filteredStudents.filter((s) => s.percentage >= 90);
  } else if (options.statusFilter === "present" && dates.length === 1) {
    filteredStudents = filteredStudents.filter((s) => s.dailyStatus[dates[0]] === "present");
  } else if (options.statusFilter === "absent" && dates.length === 1) {
    filteredStudents = filteredStudents.filter((s) => s.dailyStatus[dates[0]] === "absent");
  } else if (options.statusFilter === "onduty" && dates.length === 1) {
    filteredStudents = filteredStudents.filter((s) => s.dailyStatus[dates[0]] === "onduty");
  }

  // Daily timeline breakdown
  let totalPresent = 0;
  let totalAbsent = 0;
  let totalOnDuty = 0;
  let totalActiveDays = 0;
  const dailyTimeline: ProcessedExportData["dailyTimeline"] = [];

  dates.forEach((dateStr) => {
    const dayData = attendanceData[dateStr];
    let dayP = 0;
    let dayA = 0;
    let dayOD = 0;

    if (dayData && Array.isArray(dayData.records) && dayData.records.length > 0) {
      totalActiveDays++;
      dayData.records.forEach((r: any) => {
        if (targetStudents.some((ts) => ts.id === r.id || ts.id === r.studentId)) {
          if (r.status === "present") {
            dayP++;
            totalPresent++;
          } else if (r.status === "absent") {
            dayA++;
            totalAbsent++;
          } else if (r.status === "onduty") {
            dayOD++;
            totalOnDuty++;
          }
        }
      });
    }

    const dayTotal = dayP + dayA + dayOD;
    const dayPct = dayTotal > 0 ? Math.round(((dayP + dayOD) / dayTotal) * 100) : 0;

    let dayDateObj = new Date();
    try {
      dayDateObj = parseISO(dateStr);
    } catch {}

    dailyTimeline.push({
      date: dateStr,
      formattedDate: format(dayDateObj, "dd MMM yyyy"),
      dayName: format(dayDateObj, "EEE"),
      present: dayP,
      absent: dayA,
      onDuty: dayOD,
      total: dayTotal,
      percentage: dayPct,
    });
  });

  const totalMarkedSessions = totalPresent + totalAbsent + totalOnDuty;
  const overallPercentage =
    totalMarkedSessions > 0 ? Math.round(((totalPresent + totalOnDuty) / totalMarkedSessions) * 100) : 0;

  // Best and worst day calculations
  const activeDaysWithData = dailyTimeline.filter((d) => d.total > 0);
  let bestDay: ProcessedExportData["stats"]["bestDay"] = null;
  let worstDay: ProcessedExportData["stats"]["worstDay"] = null;

  if (activeDaysWithData.length > 0) {
    const sortedByPct = [...activeDaysWithData].sort((a, b) => b.percentage - a.percentage);
    bestDay = {
      date: sortedByPct[0].formattedDate,
      percentage: sortedByPct[0].percentage,
      present: sortedByPct[0].present,
    };
    worstDay = {
      date: sortedByPct[sortedByPct.length - 1].formattedDate,
      percentage: sortedByPct[sortedByPct.length - 1].percentage,
      present: sortedByPct[sortedByPct.length - 1].present,
    };
  }

  const defaultersCount = studentStats.filter((s) => s.percentage < 75).length;
  const highAchieversCount = studentStats.filter((s) => s.percentage >= 90).length;

  const metadata = getExportMetadata();
  const title = options.reportTitle || `${metadata.className} Attendance Analytics Report`;
  const notes = options.customNotes || "";

  return {
    title,
    notes,
    dateLabel,
    dateRange: {
      start: dates[0] || todayStr,
      end: dates[dates.length - 1] || todayStr,
    },
    datesList: dates,
    students: allStudents,
    filteredStudents,
    attendanceRecords: attendanceData,
    stats: {
      totalStudents: targetStudents.length,
      totalActiveDays,
      totalMarkedSessions,
      totalPresent,
      totalAbsent,
      totalOnDuty,
      overallPercentage,
      bestDay,
      worstDay,
      defaultersCount,
      highAchieversCount,
    },
    studentStats,
    dailyTimeline,
    metadata,
  };
}

/**
 * Trigger file download helper
 */
function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Trigger celebratory audio & haptic feedback
 */
function triggerSuccessFeedback(formatName: string) {
  try {
    sounds.playSuccess();
    haptics.success();
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.8 },
      colors: ["#a855f7", "#ec4899", "#3b82f6", "#10b981"],
    });
  } catch {}
  toast.success(`Successfully exported ${formatName}!`);
}

/**
 * 1. EXPORT AS CSV (.csv)
 */
export function exportDataAsCSV(data: ProcessedExportData) {
  try {
    const rows: string[][] = [];

    // Header metadata
    rows.push([`"${data.title}"`]);
    rows.push([`"Institution"`, `"${data.metadata.collegeName}"`]);
    rows.push([`"Class / Department"`, `"${data.metadata.className}"`, `"${data.metadata.department}"`]);
    rows.push([`"Period / Duration"`, `"${data.dateLabel}"`]);
    rows.push([`"Generated On"`, `"${data.metadata.generatedAt}"`]);
    rows.push([`"Incharge / Representative"`, `"${data.metadata.tutorName}"`]);
    if (data.notes) rows.push([`"Notes / Remarks"`, `"${data.notes.replace(/"/g, '""')}"`]);
    rows.push([]);

    // Summary KPIs
    rows.push([`"--- SUMMARY METRICS ---"`]);
    rows.push([`"Total Students Enrolled"`, String(data.stats.totalStudents)]);
    rows.push([`"Total Active Days Recorded"`, String(data.stats.totalActiveDays)]);
    rows.push([`"Overall Attendance Rate"`, `${data.stats.overallPercentage}%`]);
    rows.push([`"Total Present Instances"`, String(data.stats.totalPresent)]);
    rows.push([`"Total Absent Instances"`, String(data.stats.totalAbsent)]);
    rows.push([`"Total On-Duty Instances"`, String(data.stats.totalOnDuty)]);
    rows.push([`"Defaulters (<75%)"`, String(data.stats.defaultersCount)]);
    rows.push([`"High Achievers (>=90%)"`, String(data.stats.highAchieversCount)]);
    rows.push([]);

    // Student Detailed Table
    const tableHeader = [
      `"S.No"`,
      `"Roll No"`,
      `"Student Name"`,
      `"Present Days"`,
      `"Absent Days"`,
      `"On-Duty Days"`,
      `"Total Sessions"`,
      `"Attendance %"`,
      `"Status Tier"`,
    ];

    // Append dates if short duration (<= 31 days)
    const isMatrix = data.datesList.length <= 31;
    if (isMatrix) {
      data.datesList.forEach((d) => tableHeader.push(`"${d}"`));
    }
    rows.push(tableHeader);

    data.filteredStudents.forEach((st, idx) => {
      const row = [
        String(idx + 1),
        `"${st.rollNo}"`,
        `"${st.displayName}"`,
        String(st.presentDays),
        String(st.absentDays),
        String(st.onDutyDays),
        String(st.totalRecorded),
        `${st.percentage}%`,
        `"${st.statusTier}"`,
      ];

      if (isMatrix) {
        data.datesList.forEach((d) => {
          const status = st.dailyStatus[d] || "-";
          const statusSymbol =
            status === "present" ? "P" : status === "absent" ? "A" : status === "onduty" ? "OD" : "-";
          row.push(`"${statusSymbol}"`);
        });
      }

      rows.push(row);
    });

    const csvContent = "\uFEFF" + rows.map((r) => r.join(",")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const filename = `AttendX-Report-${data.dateRange.start}-to-${data.dateRange.end}.csv`;
    downloadFile(blob, filename);
    triggerSuccessFeedback("CSV File");
    return true;
  } catch (err: any) {
    toast.error("Failed to generate CSV: " + (err?.message || "Unknown error"));
    return false;
  }
}

/**
 * 2. EXPORT AS EXCEL (.xlsx with Multi-Sheet Breakdown)
 */
export function exportDataAsExcel(data: ProcessedExportData) {
  try {
    const wb = XLSX.utils.book_new();

    // Sheet 1: Executive Summary
    const summaryData: any[][] = [
      ["ATTENDX NOVA - ATTENDANCE ANALYTICS REPORT"],
      [""],
      ["Report Title", data.title],
      ["Institution", data.metadata.collegeName],
      ["Class / Section", data.metadata.className],
      ["Department", data.metadata.department],
      ["Duration / Scope", data.dateLabel],
      ["Start Date", data.dateRange.start],
      ["End Date", data.dateRange.end],
      ["Faculty / Rep", data.metadata.tutorName],
      ["Generated At", data.metadata.generatedAt],
      ["Notes", data.notes || "None"],
      [""],
      ["--- KEY PERFORMANCE INDICATORS ---", ""],
      ["Total Students Enrolled", data.stats.totalStudents],
      ["Total Recorded Sessions", data.stats.totalMarkedSessions],
      ["Active Academic Days", data.stats.totalActiveDays],
      ["Overall Attendance Percentage", `${data.stats.overallPercentage}%`],
      ["Total Present Marks", data.stats.totalPresent],
      ["Total Absent Marks", data.stats.totalAbsent],
      ["Total On-Duty Marks", data.stats.totalOnDuty],
      ["High Achievers (>=90%)", data.stats.highAchieversCount],
      ["Defaulters Count (<75%)", data.stats.defaultersCount],
      ["Best Performing Day", data.stats.bestDay ? `${data.stats.bestDay.date} (${data.stats.bestDay.percentage}%)` : "N/A"],
      ["Worst Performing Day", data.stats.worstDay ? `${data.stats.worstDay.date} (${data.stats.worstDay.percentage}%)` : "N/A"],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Executive Summary");

    // Sheet 2: Student Master List
    const studentHeaders = [
      "S.No",
      "Roll No",
      "Student Name",
      "Department",
      "Present Days",
      "Absent Days",
      "On-Duty Days",
      "Total Marked",
      "Attendance %",
      "Standing Tier",
    ];
    const studentRows = data.studentStats.map((s, i) => [
      i + 1,
      s.rollNo,
      s.displayName,
      s.department || data.metadata.department,
      s.presentDays,
      s.absentDays,
      s.onDutyDays,
      s.totalRecorded,
      `${s.percentage}%`,
      s.statusTier,
    ]);
    const wsStudents = XLSX.utils.aoa_to_sheet([studentHeaders, ...studentRows]);
    XLSX.utils.book_append_sheet(wb, wsStudents, "Student Roster");

    // Sheet 3: Daily Attendance Matrix
    if (data.datesList.length > 0) {
      const matrixHeaders = ["Roll No", "Student Name", ...data.datesList, "Present Total", "Percentage"];
      const matrixRows = data.filteredStudents.map((s) => {
        const row: any[] = [s.rollNo, s.displayName];
        data.datesList.forEach((d) => {
          const status = s.dailyStatus[d];
          row.push(status === "present" ? "P" : status === "absent" ? "A" : status === "onduty" ? "OD" : "-");
        });
        row.push(s.presentDays);
        row.push(`${s.percentage}%`);
        return row;
      });
      const wsMatrix = XLSX.utils.aoa_to_sheet([matrixHeaders, ...matrixRows]);
      XLSX.utils.book_append_sheet(wb, wsMatrix, "Daily Attendance Matrix");
    }

    // Sheet 4: Defaulters Watchlist (<75%)
    const defaulters = data.studentStats.filter((s) => s.percentage < 75);
    const defaulterHeaders = ["Roll No", "Student Name", "Current Attendance %", "Deficit to Reach 75%", "Action Required"];
    const defaulterRows = defaulters.map((s) => {
      const requiredDays = Math.max(1, Math.ceil((0.75 * s.totalRecorded - s.presentDays) / (1 - 0.75)));
      return [s.rollNo, s.displayName, `${s.percentage}%`, `${requiredDays} consecutive days present`, "Send parent alert"];
    });
    const wsDefaulters = XLSX.utils.aoa_to_sheet([defaulterHeaders, ...defaulterRows]);
    XLSX.utils.book_append_sheet(wb, wsDefaulters, "Defaulters (<75%)");

    // Generate and download
    const filename = `AttendX-Analytics-Workbook-${data.dateRange.start}-to-${data.dateRange.end}.xlsx`;
    XLSX.writeFile(wb, filename);
    triggerSuccessFeedback("Excel Workbook (.xlsx)");
    return true;
  } catch (err: any) {
    toast.error("Failed to generate Excel file: " + (err?.message || "Unknown error"));
    return false;
  }
}

/**
 * 3. EXPORT AS PDF (.pdf)
 */
export function exportDataAsPDF(data: ProcessedExportData, orientation: "portrait" | "landscape" = "portrait") {
  try {
    const doc = new jsPDF({
      orientation,
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const isDarkTheme = false;

    // Header Branding Banner
    doc.setFillColor(79, 70, 229); // Indigo 600
    doc.rect(0, 0, pageWidth, 28, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(data.metadata.collegeName.toUpperCase(), 14, 11);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`${data.title} | ${data.dateLabel}`, 14, 18);
    doc.text(`Generated: ${data.metadata.generatedAt}`, pageWidth - 14, 18, { align: "right" });

    // Metadata Grid
    doc.setTextColor(50, 50, 50);
    doc.setFontSize(9);
    let startY = 36;

    doc.setFont("helvetica", "bold");
    doc.text(`Class:`, 14, startY);
    doc.setFont("helvetica", "normal");
    doc.text(`${data.metadata.className}`, 30, startY);

    doc.setFont("helvetica", "bold");
    doc.text(`Faculty / Rep:`, 95, startY);
    doc.setFont("helvetica", "normal");
    doc.text(`${data.metadata.tutorName}`, 125, startY);

    doc.setFont("helvetica", "bold");
    doc.text(`Department:`, 14, startY + 6);
    doc.setFont("helvetica", "normal");
    doc.text(`${data.metadata.department}`, 38, startY + 6);

    // KPI Stat Boxes
    startY += 14;
    const boxWidth = (pageWidth - 28 - 15) / 4;
    const boxHeight = 16;
    const kpis = [
      { label: "Overall Attendance", val: `${data.stats.overallPercentage}%`, color: [16, 185, 129] },
      { label: "Total Students", val: `${data.stats.totalStudents}`, color: [59, 130, 246] },
      { label: "Present Marks", val: `${data.stats.totalPresent}`, color: [99, 102, 241] },
      { label: "Defaulters (<75%)", val: `${data.stats.defaultersCount}`, color: [239, 68, 68] },
    ];

    kpis.forEach((kpi, idx) => {
      const bx = 14 + idx * (boxWidth + 5);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(bx, startY, boxWidth, boxHeight, 2, 2, "FD");

      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "bold");
      doc.text(kpi.label.toUpperCase(), bx + 3, startY + 5);

      doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(kpi.val, bx + 3, startY + 12);
    });

    startY += boxHeight + 8;

    // Student Attendance Table
    const tableColumns = [
      { header: "#", dataKey: "index" },
      { header: "Roll No", dataKey: "rollNo" },
      { header: "Student Name", dataKey: "name" },
      { header: "Present", dataKey: "present" },
      { header: "Absent", dataKey: "absent" },
      { header: "OnDuty", dataKey: "onduty" },
      { header: "Total", dataKey: "total" },
      { header: "Rate %", dataKey: "rate" },
      { header: "Status", dataKey: "status" },
    ];

    const tableRows = data.filteredStudents.map((s, i) => ({
      index: i + 1,
      rollNo: s.rollNo,
      name: s.displayName,
      present: s.presentDays,
      absent: s.absentDays,
      onduty: s.onDutyDays,
      total: s.totalRecorded,
      rate: `${s.percentage}%`,
      status: s.statusTier,
    }));

    autoTable(doc, {
      startY,
      head: [tableColumns.map((c) => c.header)],
      body: tableRows.map((r) => [r.index, r.rollNo, r.name, r.present, r.absent, r.onduty, r.total, r.rate, r.status]),
      theme: "striped",
      headStyles: {
        fillColor: [79, 70, 229],
        textColor: 255,
        fontSize: 8.5,
        fontStyle: "bold",
        halign: "left",
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [30, 41, 59],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 10 },
        1: { halign: "left", cellWidth: 26 },
        3: { halign: "center" },
        4: { halign: "center" },
        5: { halign: "center" },
        6: { halign: "center" },
        7: { halign: "center", fontStyle: "bold" },
        8: { halign: "center" },
      },
      didParseCell: (hookData) => {
        if (hookData.section === "body" && hookData.column.index === 7) {
          const raw = String(hookData.cell.raw);
          const num = parseInt(raw, 10);
          if (!isNaN(num)) {
            if (num < 75) hookData.cell.styles.textColor = [220, 38, 38];
            else if (num >= 90) hookData.cell.styles.textColor = [16, 185, 129];
          }
        }
      },
    });

    // Signature Footer on final page
    const finalY = (doc as any).lastAutoTable?.finalY || 200;
    const pageHeight = doc.internal.pageSize.getHeight();
    const sigY = Math.min(pageHeight - 24, Math.max(finalY + 18, pageHeight - 30));

    doc.setDrawColor(180, 180, 180);
    doc.line(18, sigY, 70, sigY);
    doc.line(pageWidth - 70, sigY, pageWidth - 18, sigY);

    doc.setTextColor(100, 100, 100);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Class Representative / Incharge", 18, sigY + 5);
    doc.text("Head of Department / Principal", pageWidth - 70, sigY + 5);

    // Page Numbers
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(7.5);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `AttendX Nova Verified Attendance Report • Page ${i} of ${pageCount}`,
        pageWidth / 2,
        pageHeight - 6,
        { align: "center" }
      );
    }

    const filename = `AttendX-Official-Report-${data.dateRange.start}-to-${data.dateRange.end}.pdf`;
    doc.save(filename);
    triggerSuccessFeedback("PDF Document");
    return true;
  } catch (err: any) {
    toast.error("Failed to generate PDF: " + (err?.message || "Unknown error"));
    return false;
  }
}

/**
 * 4. EXPORT AS MARKDOWN (.md)
 */
export function exportDataAsMarkdown(data: ProcessedExportData) {
  try {
    let md = "";
    md += `# 📊 ${data.title}\n\n`;
    md += `> **Institution:** ${data.metadata.collegeName}\n`;
    md += `> **Class / Department:** ${data.metadata.className} (${data.metadata.department})\n`;
    md += `> **Duration:** ${data.dateLabel} (${data.dateRange.start} → ${data.dateRange.end})\n`;
    md += `> **Faculty Incharge:** ${data.metadata.tutorName} (${data.metadata.tutorEmail})\n`;
    md += `> **Report Generated:** ${data.metadata.generatedAt}\n\n`;

    if (data.notes) {
      md += `### 📝 Notes & Remarks\n${data.notes}\n\n`;
    }

    md += `## 📈 Executive Summary KPIs\n\n`;
    md += `| Metric | Value | Status |\n`;
    md += `| :--- | :--- | :--- |\n`;
    md += `| **Overall Attendance Rate** | **${data.stats.overallPercentage}%** | ${data.stats.overallPercentage >= 75 ? "🟢 Satisfactory" : "🔴 Critical Action"} |\n`;
    md += `| **Total Enrolled Students** | ${data.stats.totalStudents} | 👥 Total Cohort |\n`;
    md += `| **Active Academic Days** | ${data.stats.totalActiveDays} Days | 📅 Session Count |\n`;
    md += `| **Present Instances** | ${data.stats.totalPresent} | ✅ Total Present |\n`;
    md += `| **Absent Instances** | ${data.stats.totalAbsent} | ❌ Total Absent |\n`;
    md += `| **On-Duty Instances** | ${data.stats.totalOnDuty} | 🎖️ Authorized Leave |\n`;
    md += `| **Defaulters (<75%)** | ${data.stats.defaultersCount} Students | ⚠️ Need Parent Notice |\n`;
    md += `| **High Achievers (>=90%)** | ${data.stats.highAchieversCount} Students | ⭐ Honors List |\n\n`;

    if (data.stats.bestDay && data.stats.worstDay) {
      md += `### 🏆 Peak & Low Performance Days\n`;
      md += `- **Best Attendance Day:** ${data.stats.bestDay.date} (${data.stats.bestDay.percentage}% - ${data.stats.bestDay.present} students present)\n`;
      md += `- **Worst Attendance Day:** ${data.stats.worstDay.date} (${data.stats.worstDay.percentage}% - ${data.stats.worstDay.present} students present)\n\n`;
    }

    md += `## 👥 Detailed Student Attendance Breakdown\n\n`;
    md += `| # | Roll No | Student Name | Present | Absent | On-Duty | Total | % Rate | Tier |\n`;
    md += `| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :--- |\n`;

    data.filteredStudents.forEach((s, idx) => {
      const badge =
        s.percentage >= 90 ? "🟢 Star" : s.percentage >= 75 ? "🔵 Good" : s.percentage >= 60 ? "🟡 Warning" : "🔴 Defaulter";
      md += `| ${idx + 1} | \`${s.rollNo}\` | **${s.displayName}** | ${s.presentDays} | ${s.absentDays} | ${s.onDutyDays} | ${s.totalRecorded} | **${s.percentage}%** | ${badge} |\n`;
    });

    md += `\n---\n*Report generated automatically by AttendX Nova Management System.*\n`;

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const filename = `AttendX-Report-${data.dateRange.start}-to-${data.dateRange.end}.md`;
    downloadFile(blob, filename);
    triggerSuccessFeedback("Markdown Report (.md)");
    return true;
  } catch (err: any) {
    toast.error("Failed to generate Markdown: " + (err?.message || "Unknown error"));
    return false;
  }
}

/**
 * 5. EXPORT AS JSON (.json)
 */
export function exportDataAsJSON(data: ProcessedExportData) {
  try {
    const payload = {
      app: "AttendX Nova Attendance System",
      schemaVersion: "2.0",
      exportMetadata: data.metadata,
      reportConfig: {
        title: data.title,
        notes: data.notes,
        dateLabel: data.dateLabel,
        dateRange: data.dateRange,
        datesIncluded: data.datesList,
      },
      summaryStatistics: data.stats,
      dailyTimeline: data.dailyTimeline,
      studentsAnalytics: data.filteredStudents.map((s) => ({
        id: s.id,
        rollNo: s.rollNo,
        name: s.displayName,
        department: s.department,
        className: s.className,
        stats: {
          presentDays: s.presentDays,
          absentDays: s.absentDays,
          onDutyDays: s.onDutyDays,
          totalRecorded: s.totalRecorded,
          percentage: s.percentage,
          statusTier: s.statusTier,
        },
        dailyRecord: s.dailyStatus,
      })),
      defaultersList: data.studentStats
        .filter((s) => s.percentage < 75)
        .map((s) => ({
          rollNo: s.rollNo,
          name: s.displayName,
          percentage: s.percentage,
          shortfall: 75 - s.percentage,
        })),
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: "application/json;charset=utf-8;" });
    const filename = `AttendX-Data-Dump-${data.dateRange.start}-to-${data.dateRange.end}.json`;
    downloadFile(blob, filename);
    triggerSuccessFeedback("JSON Data File");
    return true;
  } catch (err: any) {
    toast.error("Failed to generate JSON: " + (err?.message || "Unknown error"));
    return false;
  }
}

/**
 * 6. EXPORT AS PLAIN TEXT (.txt ASCII Report)
 */
export function exportDataAsTXT(data: ProcessedExportData) {
  try {
    const W = 68;
    const divider = "═".repeat(W);
    const thinDivider = "─".repeat(W);

    let txt = "";
    txt += `${divider}\n`;
    txt += `  ${data.metadata.collegeName.toUpperCase()}\n`;
    txt += `  ${data.title.toUpperCase()}\n`;
    txt += `${divider}\n\n`;

    txt += `Scope / Period : ${data.dateLabel}\n`;
    txt += `Class / Section: ${data.metadata.className} (${data.metadata.department})\n`;
    txt += `Incharge       : ${data.metadata.tutorName} <${data.metadata.tutorEmail}>\n`;
    txt += `Generated On   : ${data.metadata.generatedAt}\n`;
    if (data.notes) txt += `Remarks        : ${data.notes}\n`;
    txt += `\n${thinDivider}\n`;
    txt += `  EXECUTIVE METRICS SUMMARY\n`;
    txt += `${thinDivider}\n`;
    txt += `• Overall Attendance Rate : ${data.stats.overallPercentage}%\n`;
    txt += `• Total Enrolled Students : ${data.stats.totalStudents}\n`;
    txt += `• Active Session Days     : ${data.stats.totalActiveDays} Days\n`;
    txt += `• Present Marks           : ${data.stats.totalPresent}\n`;
    txt += `• Absent Marks            : ${data.stats.totalAbsent}\n`;
    txt += `• On-Duty Marks           : ${data.stats.totalOnDuty}\n`;
    txt += `• Defaulters (<75%)       : ${data.stats.defaultersCount} Students\n`;
    txt += `• High Achievers (>=90%)  : ${data.stats.highAchieversCount} Students\n`;

    if (data.stats.bestDay) {
      txt += `• Best Performing Day     : ${data.stats.bestDay.date} (${data.stats.bestDay.percentage}%)\n`;
    }
    if (data.stats.worstDay) {
      txt += `• Worst Performing Day    : ${data.stats.worstDay.date} (${data.stats.worstDay.percentage}%)\n`;
    }

    txt += `\n${thinDivider}\n`;
    txt += `  STUDENT ATTENDANCE ROSTER\n`;
    txt += `${thinDivider}\n`;
    txt += `  #   ROLL NO      STUDENT NAME            P   A  OD  TOT   RATE%\n`;
    txt += `${thinDivider}\n`;

    data.filteredStudents.forEach((s, idx) => {
      const num = String(idx + 1).padStart(3, " ");
      const roll = (s.rollNo || "").padEnd(12, " ").slice(0, 12);
      const name = (s.displayName || "").padEnd(22, " ").slice(0, 22);
      const p = String(s.presentDays).padStart(3, " ");
      const a = String(s.absentDays).padStart(3, " ");
      const od = String(s.onDutyDays).padStart(3, " ");
      const tot = String(s.totalRecorded).padStart(4, " ");
      const pct = `${String(s.percentage).padStart(3, " ")}%`;
      const flag = s.percentage < 75 ? " [DEF]" : "";

      txt += ` ${num}  ${roll} ${name} ${p} ${a} ${od} ${tot}  ${pct}${flag}\n`;
    });

    txt += `${divider}\n`;
    txt += `  End of Official Report • Generated via AttendX Nova System\n`;
    txt += `${divider}\n`;

    const blob = new Blob([txt], { type: "text/plain;charset=utf-8;" });
    const filename = `AttendX-Report-${data.dateRange.start}-to-${data.dateRange.end}.txt`;
    downloadFile(blob, filename);
    triggerSuccessFeedback("Text Report (.txt)");
    return true;
  } catch (err: any) {
    toast.error("Failed to generate Text report: " + (err?.message || "Unknown error"));
    return false;
  }
}

/**
 * 7. EXPORT AS HIGH-RESOLUTION IMAGE (PNG)
 * Uses html-to-image with pixelRatio scaling for crisp HD/4K infographics,
 * completely supporting modern CSS color spaces (oklab, oklch) and SVG/ForeignObject rendering.
 */
export async function exportElementAsImage(
  element: HTMLElement,
  filename: string = "AttendX-Analytics-Report.png",
  scale: number = 2
): Promise<boolean> {
  try {
    toast.loading("Rendering high-resolution analytics infographic...", { id: "img-export" });

    // Wait 120ms for SVG and fonts layout stabilization
    await new Promise((r) => setTimeout(r, 120));

    const pixelRatio = scale || 2;
    const blob = await htmlToImage.toBlob(element, {
      pixelRatio: pixelRatio,
      cacheBust: true,
      quality: 1.0,
      filter: (node) => {
        // Exclude interactive overlay buttons if any
        if (node instanceof HTMLElement && node.getAttribute("data-no-export") === "true") {
          return false;
        }
        return true;
      },
    });

    toast.dismiss("img-export");

    if (!blob) {
      toast.error("Failed to create image blob");
      return false;
    }

    downloadFile(blob, filename);
    triggerSuccessFeedback(`High-Res Image (${scale}x Quality)`);
    return true;
  } catch (err: any) {
    toast.dismiss("img-export");
    console.error("Image Export Error:", err);
    toast.error("Failed to render image: " + (err?.message || "Please check card elements."));
    return false;
  }
}

/**
 * Copy Rendered Image to Clipboard
 */
export async function copyElementImageToClipboard(element: HTMLElement, scale: number = 2): Promise<boolean> {
  try {
    toast.loading("Rendering image to clipboard...", { id: "clip-export" });
    
    // Wait 100ms for layout stabilization
    await new Promise((r) => setTimeout(r, 100));

    const pixelRatio = scale || 2;
    const blob = await htmlToImage.toBlob(element, {
      pixelRatio: pixelRatio,
      cacheBust: true,
      quality: 1.0,
    });
    
    toast.dismiss("clip-export");

    if (!blob) {
      toast.error("Failed to generate clipboard blob");
      return false;
    }

    try {
      // @ts-ignore
      const item = new ClipboardItem({ "image/png": blob });
      await navigator.clipboard.write([item]);
      sounds.playSuccess();
      haptics.success();
      toast.success("High-res infographic copied to clipboard!");
      return true;
    } catch (clipErr) {
      // Fallback to downloading if clipboard API is blocked in iframe/context
      downloadFile(blob, "AttendX-Analytics-Copied.png");
      toast.info("Clipboard direct write unavailable; saved image file instead!");
      return true;
    }
  } catch (err: any) {
    toast.dismiss("clip-export");
    console.error("Clipboard Image Error:", err);
    toast.error("Failed to copy image: " + (err?.message || "Unknown error"));
    return false;
  }
}
