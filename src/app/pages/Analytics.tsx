  import { useState, useEffect, useMemo, useRef } from "react";
  import { motion } from "motion/react";
  import { useNavigate } from "react-router";
  import { BarChart3, Download, Share2, Calendar as CalendarIcon, TrendingUp, TrendingDown, X, Sun, CloudRain, Trophy, FileSpreadsheet, FileText, Sparkles, ArrowRight, Layers, Image as ImageIcon, FileCode, Code2 } from "lucide-react";
  import { AnimatedIcon } from "../components/AnimatedIcon";
  import { DonutChart } from "../components/DonutChart";
  import { facultyStorage } from "../utils/facultyStorage";
  import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area, ReferenceLine } from "recharts";
  import { storage } from "../utils/storage";
  import { sounds } from "../utils/sounds";
  import { haptics } from "../utils/haptics";
  import { getTopStudents } from "../utils/badge";
  import { BadgeLeaderboardSection } from "../components/AttendanceBadge";
  import { RadarChart } from "../components/RadarChart";
  import { YearSelector } from "../components/YearSelector";
  import { toast } from "sonner";
  import jsPDF from "jspdf";
  import autoTable from "jspdf-autotable";
  import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";

  type FilterType = "today" | "yesterday" | "week" | "month" | "all";

  // ─── Count-up animation ─────────────────────────────────────────────────────
  // Animates a number from its previous displayed value to a new target using
  // requestAnimationFrame with a cubic ease-out curve.
  function useCountUp(target: number, duration = 1000) {
    const [val, setVal] = useState(target);
    const fromRef = useRef(target);
    const firstRun = useRef(true);

    useEffect(() => {
      // Skip animating on initial mount so cards don't count up from 0 on first paint.
      if (firstRun.current) {
        firstRun.current = false;
        fromRef.current = target;
        setVal(target);
        return;
      }

      const from = fromRef.current;
      let startTime: number | null = null;
      let raf: number;

      const step = (t: number) => {
        if (startTime === null) startTime = t;
        const p = Math.min(1, (t - startTime) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        setVal(from + (target - from) * eased);
        if (p < 1) {
          raf = requestAnimationFrame(step);
        } else {
          fromRef.current = target;
        }
      };

      raf = requestAnimationFrame(step);
      return () => cancelAnimationFrame(raf);
    }, [target, duration]);

    return val;
  }

  // Renders a number that smoothly counts up/down whenever `value` changes
  // (e.g. switching the filter tab). Handles an optional suffix like "%".
  function AnimatedNumber({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
    const v = useCountUp(value);
    return <>{v.toFixed(decimals)}{suffix}</>;
  }

  export function Analytics() {
    const navigate = useNavigate();
    const [filter, setFilter] = useState<FilterType>("week");
    const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
    const [students, setStudents] = useState<any[]>([]);
    const [attendanceData, setAttendanceData] = useState<any>({});
    const [showManualCopy, setShowManualCopy] = useState<string | null>(null);

    useEffect(() => {
      const loadedStudents = storage.getStudents();
      setStudents(loadedStudents);

      const allAttendance = storage.getAttendance();
      setAttendanceData(allAttendance);
    }, []);

    const getFilteredDates = () => {
      const today = new Date();
      let dates: Date[] = [];

      switch (filter) {
        case "today":
          dates = [today];
          break;
        case "yesterday":
          dates = [subDays(today, 1)];
          break;
        case "week":
          dates = eachDayOfInterval({
            start: startOfWeek(today),
            end: endOfWeek(today)
          });
          break;
        case "month":
          dates = eachDayOfInterval({
            start: startOfMonth(today),
            end: endOfMonth(today)
          });
          break;
        case "all":
          dates = Object.keys(attendanceData).map(dateStr => new Date(dateStr));
          break;
      }

      return dates.map(d => format(d, "yyyy-MM-dd"));
    };

    const calculateStats = () => {
      const filteredDates = getFilteredDates();
      let totalPresent = 0;
      let totalAbsent = 0;
      let totalOnDuty = 0;
      let totalDays = 0;

      filteredDates.forEach(date => {
        const dayData = attendanceData[date];
        if (dayData && Array.isArray(dayData.records) && dayData.records.length > 0) {
          totalDays++;
          dayData.records.forEach((record: any) => {
            if (record.status === "present") totalPresent++;
            else if (record.status === "absent") totalAbsent++;
            else if (record.status === "onduty") totalOnDuty++;
          });
        }
      });

      const totalMarked = totalPresent + totalAbsent + totalOnDuty;
      const avgAttendance = totalMarked > 0 ? Math.round((totalPresent / totalMarked) * 100) : 0;

      return {
        totalPresent,
        totalAbsent,
        totalOnDuty,
        totalDays,
        avgAttendance
      };
    };

    const getChartData = () => {
      const filteredDates = getFilteredDates();
      const seen = new Set<string>();
      const uniqueData: any[] = [];
      let counter = 0;

      filteredDates.forEach((dateStr) => {
        // Skip duplicates
        if (seen.has(dateStr)) return;
        seen.add(dateStr);

        const dayData = attendanceData[dateStr];
        let present = 0;
        let absent = 0;

        if (dayData && Array.isArray(dayData.records)) {
          dayData.records.forEach((record: any) => {
            if (record.status === "present") present++;
            else if (record.status === "absent") absent++;
          });
        }

        // Use a strictly incrementing counter for guaranteed uniqueness
        const uniqueId = `chart-${filter}-${counter}`;
        counter++;

        uniqueData.push({
          name: uniqueId, // Recharts uses 'name' for internal keys
          id: uniqueId,
          date: dateStr,
          displayDate: format(new Date(dateStr), "MMM dd"),
          present,
          absent,
          percentage: present + absent > 0 ? Math.round((present / (present + absent)) * 100) : 0
        });
      });

      return uniqueData;
    };

    const getStudentStats = () => {
      const studentStats: any = {};

      students.forEach(student => {
        studentStats[student.id] = {
          name: student.name,
          rollNo: student.rollNo,
          present: 0,
          absent: 0,
          total: 0
        };
      });

      Object.values(attendanceData).forEach((dayData: any) => {
        if (Array.isArray(dayData?.records)) {
          dayData.records.forEach((record: any) => {
            if (studentStats[record.studentId]) {
              studentStats[record.studentId].total++;
              if (record.status === "present") {
                studentStats[record.studentId].present++;
              } else if (record.status === "absent") {
                studentStats[record.studentId].absent++;
              }
            }
          });
        }
      });

      return Object.values(studentStats)
        .map((stat: any) => ({
          ...stat,
          percentage: stat.total > 0 ? Math.round((stat.present / stat.total) * 100) : 0
        }))
        .sort((a: any, b: any) => b.percentage - a.percentage);
    };

    const stats = useMemo(() => calculateStats(), [filter, attendanceData, students]);

    const chartData = useMemo(() => getChartData(), [filter, attendanceData]);

    const studentStats = useMemo(() => getStudentStats(), [attendanceData, students]);

    const topPerformers = useMemo(() => studentStats.slice(0, 5), [studentStats]);

    const lowAttendance = useMemo(
      () => studentStats.filter((s: any) => s.percentage < 75 && s.total > 0),
      [studentStats]
    );

    // Best & Worst attendance day of week
    const bestWorstDay = useMemo(() => {
      const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const dayTotals: Record<number, { sum: number; count: number }> = {};
      Object.entries(attendanceData).forEach(([dateStr, dayData]: [string, any]) => {
        if (!dayData?.records?.length || students.length === 0) return;
        const [y, m, d] = dateStr.split("-").map(Number);
        const weekday = new Date(y, m - 1, d).getDay();
        const present = dayData.records.filter((r: any) => r.status === "present" || r.status === "onduty").length;
        const pct = Math.round((present / students.length) * 100);
        if (!dayTotals[weekday]) dayTotals[weekday] = { sum: 0, count: 0 };
        dayTotals[weekday].sum += pct;
        dayTotals[weekday].count++;
      });
      const avgs = Object.entries(dayTotals)
        .filter(([, v]) => v.count > 0)
        .map(([day, v]) => ({ day: Number(day), name: DAY_NAMES[Number(day)], avg: Math.round(v.sum / v.count), count: v.count }));
      if (avgs.length < 2) return null;
      const sorted = [...avgs].sort((a, b) => b.avg - a.avg);
      return { best: sorted[0], worst: sorted[sorted.length - 1] };
    }, [attendanceData, students]);

    // Badge champions leaderboard
    const badgeLeaderboard = useMemo(
      () => getTopStudents(students, attendanceData).slice(0, 10),
      [students, attendanceData]
    );

    // Radar chart metrics — computed from real stats
    const radarMetrics = useMemo(() => {
      const s = stats;
      const attendance = s.avgAttendance || 0;
      const consistency = s.attendanceDays > 0
        ? Math.round((1 - (s.daysBelow75 || 0) / Math.max(1, s.attendanceDays)) * 100)
        : 0;
      const topPerf = topPerformers.length > 0
        ? Math.round(topPerformers.reduce((sum, p: any) => sum + (p.percentage || 0), 0) / topPerformers.length)
        : 0;
      const lowPct = students.length > 0
        ? Math.round((1 - (lowAttendance.length / students.length)) * 100)
        : 100;
      return [
        { label: "Attendance", value: attendance },
        { label: "Consistency", value: consistency },
        { label: "Top Performers", value: topPerf },
        { label: "Class Health", value: lowPct },
        { label: "Tracking", value: s.attendanceDays > 0 ? Math.min(100, s.attendanceDays * 3) : 0 },
        { label: "Engagement", value: Math.min(100, Math.round((students.length / Math.max(1, students.length)) * attendance)) },
      ];
    }, [stats, topPerformers, lowAttendance, students]);

    // Past 30 Days Monthly Attendance Trend
    const monthly30DaysData = useMemo(() => {
      const today = new Date();
      const past30Days = eachDayOfInterval({
        start: subDays(today, 29),
        end: today,
      });

      let markedDaysCount = 0;
      let totalPctSum = 0;
      let highestPercentage = 0;
      let lowestPercentage = 100;
      let totalSessions = 0;

      const data = past30Days.map((dateObj, idx) => {
        const dateStr = format(dateObj, "yyyy-MM-dd");
        const displayDate = format(dateObj, "dd MMM");
        const shortDay = format(dateObj, "EEE");
        const fullDisplay = format(dateObj, "EEEE, MMMM d, yyyy");
        const dayData = attendanceData[dateStr];

        let present = 0;
        let absent = 0;
        let onduty = 0;
        let total = 0;

        if (dayData && Array.isArray(dayData.records) && dayData.records.length > 0) {
          totalSessions++;
          dayData.records.forEach((r: any) => {
            total++;
            if (r.status === "present") present++;
            else if (r.status === "absent") absent++;
            else if (r.status === "onduty") onduty++;
          });
        }

        const percentage = total > 0 ? Math.round(((present + onduty) / total) * 100) : 0;
        const hasData = total > 0;

        if (hasData) {
          markedDaysCount++;
          totalPctSum += percentage;
          if (percentage > highestPercentage) highestPercentage = percentage;
          if (percentage < lowestPercentage) lowestPercentage = percentage;
        }

        return {
          id: `m30-${dateStr}-${idx}`,
          name: `m30-${idx}`,
          dateStr,
          displayDate,
          shortDay,
          fullDisplay,
          percentage,
          present,
          absent,
          onduty,
          total,
          hasData,
        };
      });

      const avgPct = markedDaysCount > 0 ? Math.round(totalPctSum / markedDaysCount) : 0;
      if (markedDaysCount === 0) lowestPercentage = 0;

      return {
        trendData: data,
        avgPct,
        highestPercentage,
        lowestPercentage,
        markedDaysCount,
        totalSessions,
      };
    }, [attendanceData]);

    const generatePDF = () => {
      const doc = new jsPDF();
      const setupData = JSON.parse(localStorage.getItem("setupData") || "{}");

      // Header
      doc.setFontSize(18);
      doc.text("Attendance Report", 14, 20);

      doc.setFontSize(10);
      doc.text(`${setupData.collegeName || ""}`, 14, 28);
      doc.text(`${setupData.department} - ${setupData.branch}`, 14, 34);
      doc.text(`Semester ${setupData.semester} | ${setupData.year} Year | Section ${setupData.section}`, 14, 40);
      doc.text(`Generated: ${format(new Date(), "PPP")}`, 14, 46);

      // Summary Stats
      doc.setFontSize(14);
      doc.text("Summary Statistics", 14, 58);

      autoTable(doc, {
        startY: 62,
        head: [['Metric', 'Value']],
        body: [
          ['Total Days', stats.totalDays.toString()],
          ['Average Attendance', `${stats.avgAttendance}%`],
          ['Total Present', stats.totalPresent.toString()],
          ['Total Absent', stats.totalAbsent.toString()],
          ['Total On Duty', stats.totalOnDuty.toString()],
        ],
      });

      // Student-wise Report
      doc.setFontSize(14);
      doc.text("Student-wise Attendance", 14, (doc as any).lastAutoTable.finalY + 10);

      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 14,
        head: [['Roll No', 'Name', 'Present', 'Total', 'Percentage']],
        body: studentStats.map((s: any) => [
          s.rollNo,
          s.name,
          s.present.toString(),
          s.total.toString(),
          `${s.percentage}%`
        ]),
      });

      // Save
      doc.save(`Attendance_Report_${format(new Date(), "yyyy-MM-dd")}.pdf`);
      haptics.success();
      sounds.playSuccess();
      toast.success("PDF report generated!");
    };

    const generateCSV = () => {
      const setupData = JSON.parse(localStorage.getItem("setupData") || "{}");
      const csvRows: string[] = [];

      csvRows.push('"ATTENDX NOVA - ATTENDANCE ANALYTICS REPORT"');
      csvRows.push(`"Date Generated","${format(new Date(), "PPP")}"`);
      if (setupData.collegeName) csvRows.push(`"Institution","${setupData.collegeName}"`);
      csvRows.push(`"Department & Branch","${setupData.department || ""} - ${setupData.branch || ""}"`);
      csvRows.push(`"Semester & Section","Sem ${setupData.semester || ""} | Sec ${setupData.section || ""}"`);
      csvRows.push("");

      csvRows.push('"SUMMARY STATISTICS"');
      csvRows.push('"Metric","Value"');
      csvRows.push(`"Total Days","${stats.totalDays}"`);
      csvRows.push(`"Average Attendance","${stats.avgAttendance}%"`);
      csvRows.push(`"Total Present","${stats.totalPresent}"`);
      csvRows.push(`"Total Absent","${stats.totalAbsent}"`);
      csvRows.push(`"Total On Duty","${stats.totalOnDuty}"`);
      csvRows.push("");

      csvRows.push('"STUDENT ATTENDANCE BREAKDOWN"');
      csvRows.push('"Roll No","Name","Present Days","Total Days","Percentage"');
      studentStats.forEach((s: any) => {
        csvRows.push(`"${s.rollNo}","${(s.name || "").replace(/"/g, '""')}","${s.present}","${s.total}","${s.percentage}%"`);
      });

      const csvContent = "\uFEFF" + csvRows.join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const fileName = `Attendance_Report_${format(new Date(), "yyyy-MM-dd")}.csv`;

      const a = document.createElement("a");
      a.href = url;
      a.setAttribute("download", fileName);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 300);

      haptics.success();
      sounds.playSuccess();
      toast.success("CSV report generated!");
    };

    const handleShare = async () => {
      sounds.playClick();
      haptics.light();

      const shareText = `📊 Attendance Report\n\nAverage Attendance: ${stats.avgAttendance}%\nTotal Days: ${stats.totalDays}\nTotal Students: ${students.length}\nPresent Today: ${stats.presentToday}\nAbsent Today: ${stats.absentToday}`;

      try {
        // Check if Web Share API is available and can share
        if (navigator.share && navigator.canShare && navigator.canShare({ text: shareText })) {
          await navigator.share({
            title: "Attendance Report",
            text: shareText,
          });
          sounds.playSuccess();
          haptics.success();
          toast.success("Report shared successfully!");
        } else {
          // Fallback to clipboard
          try {
            await navigator.clipboard.writeText(shareText);
            sounds.playSuccess();
            haptics.light();
            toast.success("Report copied to clipboard!");
          } catch (clipboardError) {
            // Clipboard blocked by permissions policy - fallback to manual copy modal
            console.log("Clipboard API unavailable, showing manual copy modal");
            // Last resort: show manual copy modal
            setShowManualCopy(shareText);
            sounds.playClick();
            haptics.light();
          }
        }
      } catch (error: any) {
        // If share is cancelled, don't show error
        if (error.name === 'AbortError') {
          return;
        }

        // Fallback to clipboard
        try {
          await navigator.clipboard.writeText(shareText);
          sounds.playSuccess();
          haptics.light();
          toast.success("Report copied to clipboard!");
        } catch (clipboardError) {
          console.error("Clipboard failed:", clipboardError);
          // Last resort: show manual copy modal
          setShowManualCopy(shareText);
          sounds.playClick();
          haptics.light();
        }
      }
    };

    const COLORS = ['#10b981', '#ef4444', '#3b82f6', '#f59e0b'];

    // Generate heatmap data for monthly view
    const getHeatmapData = () => {
      const today = new Date();
      const startDate = startOfMonth(today);
      const endDate = endOfMonth(today);
      const days = eachDayOfInterval({ start: startDate, end: endDate });

      return days.map(day => {
        const dateStr = format(day, "yyyy-MM-dd");
        const dayData = attendanceData[dateStr];

        let present = 0;
        let total = 0;

        if (dayData && dayData.records) {
          dayData.records.forEach((record: any) => {
            total++;
            if (record.status === "present") present++;
          });
        }

        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

        return {
          id: dateStr, // Unique identifier for React keys
          date: format(day, "d"),
          fullDate: format(day, "MMM d, yyyy"),
          day: format(day, "EEE"),
          percentage,
          present,
          absent: total - present,
          total,
          intensity: percentage >= 90 ? "high" : percentage >= 75 ? "medium" : percentage >= 50 ? "low" : "none"
        };
      });
    };

    const heatmapData = useMemo(() => getHeatmapData(), [attendanceData]);

    return (
      <div className="min-h-screen p-4 space-y-6 pb-24">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
            <div>
              <h1 className="text-2xl font-bold text-white">Analytics</h1>
              <p className="text-white/70">Attendance insights & academic year trends</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <YearSelector
                selectedYear={selectedYear}
                onYearChange={(y) => {
                  setSelectedYear(y);
                  sounds.playClick();
                  toast.info(`Updated analytics scope to Academic Year ${y}`);
                }}
                variant="compact"
              />
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  sounds.playClick();
                  haptics.light();
                  navigate("/app/analytics/calendar");
                }}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-purple-500/20"
                title="Attendance Calendar View"
              >
                <AnimatedIcon icon={CalendarIcon} size={16} anim="pulse" />
                <span>View Calendar</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  sounds.playClick();
                  haptics.medium();
                  navigate("/app/analytics/export");
                }}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-pink-500/20"
                title="Open Export Center"
              >
                <Sparkles size={15} className="text-yellow-300" />
                <span>Export Center</span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleShare}
                className="glass p-3 rounded-xl text-white"
              >
                <AnimatedIcon icon={Share2} size={20} anim="float" />
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Filter Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex gap-2 overflow-x-auto pb-2"
        >
          {(["today", "yesterday", "week", "month", "all"] as FilterType[]).map((f) => (
            <motion.button
              key={f}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setFilter(f);
                sounds.playClick();
                haptics.light();
              }}
              className={`px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
                filter === f ? "bg-white text-purple-600" : "glass text-white"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </motion.button>
          ))}
        </motion.div>

        {/* Summary Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          <StatCard
            label="Avg Attendance"
            value={`${stats.avgAttendance}%`}
            color={stats.avgAttendance >= 75 ? "text-green-400" : "text-red-400"}
            icon={stats.avgAttendance >= 75 ? TrendingUp : TrendingDown}
          />
          <StatCard
            label="Total Days"
            value={stats.totalDays}
            color="text-blue-400"
            icon={CalendarIcon}
          />
          <StatCard
            label="Present"
            value={stats.totalPresent}
            color="text-green-400"
            icon={BarChart3}
          />
          <StatCard
            label="Absent"
            value={stats.totalAbsent}
            color="text-red-400"
            icon={BarChart3}
          />
        </motion.div>

        {/* Attendance Heatmap */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ delay: 0.15 }}
          className="glass-strong rounded-2xl p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Monthly Attendance Heatmap</h3>
          <div className="grid grid-cols-7 gap-2">
            {heatmapData.map((day, index) => (
              <HeatmapCell key={day.id} data={day} index={index} />
            ))}
          </div>
          <div className="flex items-center justify-center gap-4 mt-6 text-xs text-white/60">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500" />
              <span>High (90%+)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-orange-500" />
              <span>Medium (75-89%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-500" />
              <span>Low (&lt;75%)</span>
            </div>
          </div>
        </motion.div>

        {/* Monthly Attendance Overview (Past 30 Days) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ delay: 0.15 }}
          className="glass-strong rounded-2xl p-6 space-y-4 border border-white/10"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-300 border border-purple-500/30">
                <BarChart3 size={22} />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  Monthly Attendance Overview
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold">
                    Past 30 Days
                  </span>
                </h3>
                <p className="text-xs text-white/60">Attendance percentage trends over the past 30 days</p>
              </div>
            </div>

            {/* Quick Metrics Chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-1.5">
                <span className="text-white/60">30D Avg:</span>
                <span className={`font-bold ${monthly30DaysData.avgPct >= 75 ? "text-emerald-400" : "text-amber-400"}`}>
                  {monthly30DaysData.avgPct}%
                </span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-1.5">
                <span className="text-white/60">Peak:</span>
                <span className="font-bold text-indigo-400">{monthly30DaysData.highestPercentage}%</span>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-1.5">
                <span className="text-white/60">Active Days:</span>
                <span className="font-bold text-purple-300">{monthly30DaysData.markedDaysCount} / 30</span>
              </div>
            </div>
          </div>

          {/* Recharts Line Graph for 30-day Trend */}
          <div className="w-full h-72 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly30DaysData.trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="monthlyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis
                  dataKey="displayDate"
                  stroke="rgba(255,255,255,0.5)"
                  tick={{ fontSize: 11 }}
                  interval={3}
                />
                <YAxis
                  stroke="rgba(255,255,255,0.5)"
                  domain={[0, 100]}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900/95 border border-purple-500/30 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-1.5 min-w-[170px]">
                          <p className="font-bold text-white border-b border-white/10 pb-1">{data.fullDisplay}</p>
                          {data.hasData ? (
                            <>
                              <div className="flex justify-between items-center">
                                <span className="text-white/70">Attendance Rate:</span>
                                <span className={`font-bold ${data.percentage >= 75 ? "text-emerald-400" : "text-rose-400"}`}>
                                  {data.percentage}%
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-[11px] text-white/60">
                                <span>Present / On Duty:</span>
                                <span className="text-emerald-300 font-semibold">{data.present + data.onduty}</span>
                              </div>
                              <div className="flex justify-between items-center text-[11px] text-white/60">
                                <span>Absent:</span>
                                <span className="text-rose-300 font-semibold">{data.absent}</span>
                              </div>
                              <div className="flex justify-between items-center text-[11px] text-white/60">
                                <span>Total Students:</span>
                                <span className="text-white font-semibold">{data.total}</span>
                              </div>
                            </>
                          ) : (
                            <p className="text-amber-400/80 italic text-[11px]">No attendance logged on this date</p>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={75}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{ value: "75% Target", fill: "#f87171", fontSize: 10, position: "insideBottomRight" }}
                />
                <Area
                  type="monotone"
                  dataKey="percentage"
                  stroke="#a78bfa"
                  strokeWidth={3}
                  fill="url(#monthlyAreaGrad)"
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    if (!payload.hasData) return <circle key={payload.id} cx={cx} cy={cy} r={2} fill="rgba(255,255,255,0.2)" />;
                    return (
                      <circle
                        key={payload.id}
                        cx={cx}
                        cy={cy}
                        r={4}
                        fill={payload.percentage >= 75 ? "#10b981" : "#ef4444"}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    );
                  }}
                  activeDot={{ r: 6, stroke: "#ffffff", strokeWidth: 2 }}
                  isAnimationActive
                  animationDuration={1200}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center justify-between text-[11px] text-white/50 pt-2 border-t border-white/5 gap-2">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> ≥75% Target
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> &lt;75% Low
              </span>
            </div>
            <span className="flex items-center gap-1">
              <span className="w-3 border-t border-dashed border-rose-500 inline-block" /> 75% Academic Requirement
            </span>
          </div>
        </motion.div>

        {/* Attendance Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ delay: 0.15 }}
          className="glass-strong rounded-2xl p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chartData} key={`line-chart-${filter}`}>
              <defs>
                <linearGradient id="lineGlowGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid key="grid-line" strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis
                key="xaxis-line"
                dataKey="name"
                stroke="rgba(255,255,255,0.5)"
                tickFormatter={(value) => {
                  const item = chartData.find(d => d.name === value);
                  return item?.displayDate || "";
                }}
              />
              <YAxis key="yaxis-line" stroke="rgba(255,255,255,0.5)" />
              <Tooltip
                key="tooltip-line"
                contentStyle={{
                  backgroundColor: "rgba(0,0,0,0.8)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: "8px",
                  color: "white",
                }}
                labelFormatter={(value) => {
                  const item = chartData.find(d => d.name === value);
                  if (!item) return value;
                  try {
                    return format(new Date(item.date), "PPP");
                  } catch {
                    return value;
                  }
                }}
              />
              <Line
                key="line-percentage"
                type="monotone"
                dataKey="percentage"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ fill: "#10b981", r: 5 }}
                activeDot={{ r: 7, style: { filter: "drop-shadow(0 0 6px #10b981)" } }}
                isAnimationActive
                animationDuration={1200}
                animationEasing="ease-out"
              />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Daily Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          transition={{ delay: 0.15 }}
          className="glass-strong rounded-2xl p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Daily Breakdown</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData} key={`bar-chart-${filter}`}>
              <CartesianGrid key="grid-bar" strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis
                key="xaxis-bar"
                dataKey="name"
                stroke="rgba(255,255,255,0.5)"
                tickFormatter={(value) => {
                  const item = chartData.find(d => d.name === value);
                  return item?.displayDate || "";
                }}
              />
              <YAxis key="yaxis-bar" stroke="rgba(255,255,255,0.5)" />
              <Tooltip
                key="tooltip-bar"
                contentStyle={{
                  backgroundColor: "rgba(0,0,0,0.8)",
                  border: "1px solid rgba(255,255,255,0.2)",
                  borderRadius: "8px",
                  color: "white",
                }}
                labelFormatter={(value) => {
                  const item = chartData.find(d => d.name === value);
                  if (!item) return value;
                  try {
                    return format(new Date(item.date), "PPP");
                  } catch {
                    return value;
                  }
                }}
              />
              <Bar
                key="bar-present"
                dataKey="present"
                fill="#10b981"
                radius={[8, 8, 0, 0]}
                isAnimationActive
                animationDuration={900}
                animationEasing="ease-out"
              />
              <Bar
                key="bar-absent"
                dataKey="absent"
                fill="#ef4444"
                radius={[8, 8, 0, 0]}
                isAnimationActive
                animationBegin={150}
                animationDuration={900}
                animationEasing="ease-out"
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Top Performers */}
        {topPerformers.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            transition={{ delay: 0.15 }}
            className="glass-strong rounded-2xl p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Top Performers</h3>
            <div className="space-y-3">
              {topPerformers.map((student: any, index: number) => (
                <motion.div
                  key={`top-${student.rollNo}-${index}`}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.08 * index }}
                  className="flex items-center justify-between p-3 bg-white/5 rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-white font-medium">{student.name}</p>
                      <p className="text-white/60 text-sm">{student.rollNo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-bold tabular-nums"><AnimatedNumber value={student.percentage} suffix="%" /></p>
                    <p className="text-white/60 text-xs">{student.present}/{student.total}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Low Attendance Alert */}
        {lowAttendance.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            transition={{ delay: 0.15 }}
            className="glass-strong rounded-2xl p-6 border-2 border-red-500/30"
          >
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Low Attendance Alert
            </h3>
            <div className="space-y-3">
              {lowAttendance.map((student: any, index: number) => (
                <motion.div
                  key={`low-${student.rollNo}-${index}`}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.08 * index }}
                  className="flex items-center justify-between p-3 bg-red-500/10 rounded-xl"
                >
                  <div>
                    <p className="text-white font-medium">{student.name}</p>
                    <p className="text-white/60 text-sm">{student.rollNo}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-red-400 font-bold tabular-nums"><AnimatedNumber value={student.percentage} suffix="%" /></p>
                    <p className="text-white/60 text-xs">{student.present}/{student.total}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Best & Worst Attendance Day */}
        {bestWorstDay && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            transition={{ delay: 0.15 }}
            className="glass-strong rounded-2xl p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 size={18} className="text-purple-400" />
              <h3 className="text-lg font-semibold text-white">Best &amp; Worst Day</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {/* Best */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="rounded-2xl p-4 relative overflow-hidden"
                style={{ background: "linear-gradient(135deg, rgba(74,222,128,0.15), rgba(74,222,128,0.05))", border: "1px solid rgba(74,222,128,0.3)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Sun size={16} className="text-green-400" />
                  <p className="text-green-400 text-xs font-semibold uppercase tracking-wide">Best Day</p>
                </div>
                <p className="text-white text-xl font-bold">{bestWorstDay.best.name}</p>
                <p className="text-green-400 text-2xl font-black mt-1 tabular-nums"><AnimatedNumber value={bestWorstDay.best.avg} suffix="%" /></p>
                <p className="text-white/40 text-xs mt-1">{bestWorstDay.best.count} session{bestWorstDay.best.count !== 1 ? "s" : ""} avg</p>
                <TrendingUp size={32} className="absolute bottom-3 right-3 text-green-400/20" />
              </motion.div>
              {/* Worst */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15 }}
                className="rounded-2xl p-4 relative overflow-hidden"
                style={{ background: "linear-gradient(135deg, rgba(248,113,113,0.15), rgba(248,113,113,0.05))", border: "1px solid rgba(248,113,113,0.3)" }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <CloudRain size={16} className="text-red-400" />
                  <p className="text-red-400 text-xs font-semibold uppercase tracking-wide">Worst Day</p>
                </div>
                <p className="text-white text-xl font-bold">{bestWorstDay.worst.name}</p>
                <p className="text-red-400 text-2xl font-black mt-1 tabular-nums"><AnimatedNumber value={bestWorstDay.worst.avg} suffix="%" /></p>
                <p className="text-white/40 text-xs mt-1">{bestWorstDay.worst.count} session{bestWorstDay.worst.count !== 1 ? "s" : ""} avg</p>
                <TrendingDown size={32} className="absolute bottom-3 right-3 text-red-400/20" />
              </motion.div>
            </div>
          </motion.div>
        )}

        {/* Class Performance Radar Chart */}
        {stats.attendanceDays > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            className="glass-strong rounded-2xl p-5"
          >
            <h3 className="text-lg font-semibold text-white mb-4">Class Performance Radar</h3>
            <div className="flex justify-center">
              <RadarChart metrics={radarMetrics} size={260} color="#a78bfa" />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {radarMetrics.map(m => (
                <div key={m.label} className="flex items-center justify-between px-3 py-1.5 glass rounded-xl">
                  <span className="text-white/50 text-xs">{m.label}</span>
                  <span className="text-purple-300 text-xs font-bold tabular-nums"><AnimatedNumber value={m.value} suffix="%" /></span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Attendance Champions Leaderboard */}
        <BadgeLeaderboardSection entries={badgeLeaderboard} />

        {/* Manual Copy Modal - Fallback when Share and Clipboard APIs fail */}
        {showManualCopy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowManualCopy(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-strong rounded-3xl p-6 max-w-md w-full"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold text-lg">Copy Report</h3>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowManualCopy(null)}
                  className="text-white/60 hover:text-white"
                >
                  <X size={24} />
                </motion.button>
              </div>

              <p className="text-white/60 text-sm mb-4">
                Select and copy the text below:
              </p>

              <div className="bg-black/30 rounded-xl p-4 mb-4 border border-white/10">
                <pre className="text-white text-sm whitespace-pre-wrap select-all font-mono">
                  {showManualCopy}
                </pre>
              </div>

              <p className="text-white/40 text-xs text-center">
                Tap and hold to select, then copy
              </p>
            </motion.div>
          </motion.div>
        )}

        {/* Faculty-wise Attendance */}
        <FacultyDonutSection />

        {/* ── GOTO EXPORT CENTER BOTTOM SECTION ───────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-20px" }}
          className="relative overflow-hidden rounded-3xl p-6 sm:p-7 border border-purple-500/30 shadow-2xl shadow-purple-950/60 bg-gradient-to-br from-purple-950/70 via-indigo-950/60 to-slate-950/80 backdrop-blur-xl"
        >
          {/* Ambient decorative glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-10 w-48 h-48 bg-purple-500/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold border border-purple-500/30">
                <Sparkles size={13} className="text-yellow-300 animate-spin" style={{ animationDuration: "6s" }} />
                <span>Multi-Format Analytics & Report Engine</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Export Attendance Data & Visual Infographics
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                Generate high-quality formatted 1-day visual graphics, Excel workbooks, verified PDF documents, CSV spreadsheets, Markdown tables, JSON payloads, and plain text with customizable durations, filters, and themes.
              </p>

              {/* Format badges */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                {[
                  { label: "PNG Image (1-Day/Multi-Day)", icon: ImageIcon },
                  { label: "Excel (.xlsx)", icon: FileSpreadsheet },
                  { label: "PDF (.pdf)", icon: FileText },
                  { label: "CSV (.csv)", icon: Layers },
                  { label: "Markdown (.md)", icon: FileCode },
                  { label: "JSON (.json)", icon: Code2 },
                ].map((fmt) => {
                  const Icon = fmt.icon;
                  return (
                    <span
                      key={fmt.label}
                      className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px] font-medium flex items-center gap-1 border border-white/10"
                    >
                      <Icon size={12} className="text-purple-300" />
                      <span>{fmt.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Prominent Action Button named "goto export center" */}
            <div className="shrink-0">
              <motion.button
                whileHover={{ scale: 1.04, boxShadow: "0 0 25px rgba(168, 85, 247, 0.5)" }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  sounds.playClick();
                  haptics.medium();
                  navigate("/app/analytics/export");
                }}
                className="w-full md:w-auto px-6 py-4 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-pink-600 hover:from-purple-500 hover:via-indigo-500 hover:to-pink-500 text-white font-black text-sm sm:text-base flex items-center justify-center gap-3 shadow-xl shadow-purple-950/80 border border-purple-300/40 transition-all cursor-pointer group"
                id="btn-goto-export-center"
              >
                <div className="p-1.5 rounded-xl bg-white/20 text-white">
                  <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
                </div>
                <span className="tracking-wide uppercase">goto export center</span>
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform text-pink-200" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // ─── Faculty donut ────────────────────────────────────────────────────────────

  const FACULTY_PALETTE = [
    ["#a78bfa", "#f472b6"],
    ["#38bdf8", "#818cf8"],
    ["#4ade80", "#06b6d4"],
    ["#fbbf24", "#f59e0b"],
    ["#f87171", "#fb923c"],
    ["#c084fc", "#e879f9"],
  ];

  function FacultyDonutSection() {
    const allFaculty = facultyStorage.getActive();
    if (allFaculty.length < 2) return null;

    const attendanceData = storage.getAttendance();
    const students       = storage.getStudents();

    const slices = allFaculty.map((f, i) => {
      // Count students in faculty's assigned classes
      const assignedStudents = students.filter((s: any) =>
        f.assignedClasses.some(c => String(s.className ?? "").includes(c) || String(s.class ?? "").includes(c))
      );
      const count = assignedStudents.length || 1;
      const [c1, c2] = FACULTY_PALETTE[i % FACULTY_PALETTE.length];
      return { label: f.name, value: count, color: c1, gradient: [c1, c2] as [string, string] };
    }).filter(s => s.value > 0);

    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-20px" }}
        transition={{ delay: 0.15 }}
        className="glass-strong rounded-2xl p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Faculty Distribution</h3>
        <DonutChart
          slices={slices}
          centerLabel="Faculty"
          centerValue={slices.length}
          centerUnit=""
          size={180}
          thickness={24}
          delay={150}
        />
      </motion.div>
    );
  }

  function StatCard({ label, value, color, icon: Icon }: any) {
    // value can arrive as a number (e.g. 12) or a string with a suffix (e.g. "82%").
    // Extract the numeric part so it can be animated, and preserve any trailing suffix.
    const raw = typeof value === "number" ? String(value) : value;
    const match = typeof raw === "string" ? raw.match(/^-?\d+(\.\d+)?/) : null;
    const numeric = match ? parseFloat(match[0]) : null;
    const suffix = match && typeof raw === "string" ? raw.slice(match[0].length) : "";

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        whileHover={{ scale: 1.03 }}
        className="glass-strong rounded-2xl p-4"
      >
        <AnimatedIcon icon={Icon} size={20} iconCls={`${color} mb-2`} anim="breathe" />
        <p className="text-white/60 text-xs mb-1">{label}</p>
        <p className={`text-2xl font-bold ${color} tabular-nums`}>
          {numeric !== null ? <AnimatedNumber value={numeric} suffix={suffix} /> : value}
        </p>
      </motion.div>
    );
  }

  function HeatmapCell({ data, index }: { data: any; index: number }) {
    const [showTooltip, setShowTooltip] = useState(false);

    const getColor = () => {
      if (data.total === 0) return "bg-white/10";
      if (data.intensity === "high") return "bg-green-500";
      if (data.intensity === "medium") return "bg-orange-500";
      if (data.intensity === "low") return "bg-red-500";
      return "bg-white/10";
    };

    return (
      <div className="relative">
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: index * 0.01 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            setShowTooltip(!showTooltip);
            haptics.light();
            sounds.playClick();
          }}
          className={`aspect-square rounded-lg ${getColor()} cursor-pointer transition-all relative overflow-hidden group`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs text-white font-medium">{data.date}</span>
          </div>
        </motion.div>

        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 whitespace-nowrap"
          >
            <div className="glass-strong rounded-xl p-3 border border-white/20 shadow-xl">
              <p className="text-white font-semibold text-sm mb-1">{data.fullDate}</p>
              <p className="text-white/60 text-xs mb-2">{data.day}</p>
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">Attendance:</span>
                  <span className={`font-semibold ${
                    data.percentage >= 75 ? "text-green-400" : "text-red-400"
                  }`}>{data.percentage}%</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">Present:</span>
                  <span className="text-white">{data.present}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">Absent:</span>
                  <span className="text-white">{data.absent}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">Total:</span>
                  <span className="text-white">{data.total}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    );
  }
