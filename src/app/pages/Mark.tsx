import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle, XCircle, Briefcase, Coffee, MoreHorizontal, Save, Lock, Unlock, MessageCircle, AlertCircle, BookOpen, Clock, User } from "lucide-react";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { toast } from "sonner";
import { storage } from "../utils/storage";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";
import { timetableEngine } from "../utils/timetable";
import { format } from "date-fns";
import { pushNotifications } from "../utils/pushNotifications";
import { SuccessCheckmark } from "../components/SuccessCheckmark";

type AttendanceStatus = "present" | "absent" | "onduty" | "leave" | "other";

interface StudentAttendance {
  studentId: string;
  status: AttendanceStatus;
}

export function Mark() {
  const [students, setStudents] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<{ [key: string]: AttendanceStatus }>({});
  const [isLocked, setIsLocked] = useState(false);
  const [showSaveSuccess, setShowSaveSuccess] = useState(false);
  const today = useMemo(() => format(new Date(), "yyyy-MM-dd"), []);

  useEffect(() => {
    // Load students
    const loadedStudents = storage.getStudents();
    setStudents(loadedStudents);

    // Load today's attendance if exists
    const todayAttendance = storage.getAttendance(today);
    if (todayAttendance.records) {
      const attendanceMap: { [key: string]: AttendanceStatus } = {};
      todayAttendance.records.forEach((record: StudentAttendance) => {
        attendanceMap[record.studentId] = record.status;
      });
      setAttendance(attendanceMap);
      setIsLocked(todayAttendance.locked || false);
    }
  }, [today]);

  // Check if it's break time (computed value, no state updates)
  const isBreakTime = useMemo(() => {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentTime = hours * 60 + minutes;

    // Break times: 10:20-10:40, 14:55-15:10
    const breakTimes = [
      { start: 10 * 60 + 20, end: 10 * 60 + 40 },
      { start: 14 * 60 + 55, end: 15 * 60 + 10 }
    ];

    return breakTimes.some(({ start, end }) => currentTime >= start && currentTime <= end);
  }, []);

  const shouldShowWhatsAppReminder = Object.keys(attendance).length > 0;

  const handleMarkAll = (status: AttendanceStatus) => {
    if (isLocked) {
      toast.error("Attendance is locked. Unlock to edit.");
      haptics.error();
      sounds.playError();
      return;
    }

    const newAttendance: { [key: string]: AttendanceStatus } = {};
    students.forEach(student => {
      newAttendance[student.id] = status;
    });
    setAttendance(newAttendance);
    haptics.success();
    sounds.playSuccess();
    toast.success(`Marked all as ${status}`);
  };

  const handleMarkStudent = (studentId: string, status: AttendanceStatus) => {
    if (isLocked) {
      toast.error("Attendance is locked. Unlock to edit.");
      haptics.error();
      sounds.playError();
      return;
    }

    setAttendance(prev => ({
      ...prev,
      [studentId]: status
    }));
    haptics.light();
    sounds.playClick();
  };

  const handleSaveAttendance = () => {
    if (Object.keys(attendance).length === 0) {
      toast.error("Please mark attendance for at least one student");
      haptics.error();
      sounds.playError();
      return;
    }

    const records: StudentAttendance[] = Object.entries(attendance).map(([studentId, status]) => ({
      studentId,
      status
    }));

    storage.saveAttendance(today, { records });
    setIsLocked(true);
    haptics.success();
    sounds.playSuccess();
    toast.success("Attendance saved and locked successfully!");
    setShowSaveSuccess(true);

    // Push notification: daily summary
    const presentCount = records.filter(r => r.status === "present" || r.status === "onduty").length;
    pushNotifications.notifyDailySummary(presentCount, records.length);

    // Low attendance warning — check per student if below 75%
    const allAttendance = storage.getAttendance();
    const students = storage.getStudents();
    students.forEach((student: { id: string; name: string }) => {
      let total = 0, present = 0;
      Object.values(allAttendance).forEach((day: any) => {
        if (day?.records) {
          const rec = day.records.find((r: any) => r.studentId === student.id);
          if (rec) {
            total++;
            if (rec.status === "present" || rec.status === "onduty") present++;
          }
        }
      });
      if (total >= 5) {
        const pct = Math.round((present / total) * 100);
        if (pct < 75) {
          pushNotifications.notifyLowAttendance(student.name, pct);
        }
      }
    });
  };

  const handleUnlock = () => {
    // In a real app, this would require fingerprint verification
    toast.info("Biometric authentication not available on web. Unlocking...");
    storage.unlockAttendance(today);
    setIsLocked(false);
    haptics.medium();
    sounds.playClick();
    toast.success("Attendance unlocked for editing");
  };

  const getAttendanceStats = () => {
    const total = students.length;
    const marked = Object.keys(attendance).length;
    const present = Object.values(attendance).filter(s => s === "present").length;
    const absent = Object.values(attendance).filter(s => s === "absent").length;
    const onduty = Object.values(attendance).filter(s => s === "onduty").length;
    const leave = Object.values(attendance).filter(s => s === "leave").length;
    const other = Object.values(attendance).filter(s => s === "other").length;

    return { total, marked, present, absent, onduty, leave, other };
  };

  const stats = getAttendanceStats();

  const generateWhatsAppMessage = () => {
    const now = new Date();
    const hours = now.getHours();
    let greeting = "Good Morning";
    if (hours >= 12 && hours < 17) greeting = "Good Afternoon";
    else if (hours >= 17) greeting = "Good Evening";

    const absentStudents = students.filter(s => attendance[s.id] === "absent");
    const onDutyStudents = students.filter(s => attendance[s.id] === "onduty");

    // Determine which period(s)
    const minutes = hours * 60 + now.getMinutes();
    let periodText = "Today's";

    if (minutes >= 8 * 60 + 40 && minutes < 10 * 60 + 20) {
      periodText = "(1st and 2nd hour)";
    } else if (minutes >= 10 * 60 + 40 && minutes < 12 * 60 + 20) {
      periodText = "(3rd and 4th hour)";
    }

    let message = `${greeting} Sir/Ma'am,\n\n${periodText} absentees:\n\n`;

    if (absentStudents.length > 0) {
      absentStudents.forEach((student, index) => {
        message += `${index + 1}. ${student.name} (${student.rollNo})\n`;
      });
    } else {
      message += "None\n";
    }

    if (onDutyStudents.length > 0) {
      message += `\nOn Duty:\n\n`;
      onDutyStudents.forEach((student, index) => {
        message += `${index + 1}. ${student.name} (${student.rollNo})\n`;
      });
    }

    message += `\nThank You`;

    return encodeURIComponent(message);
  };

  const handleWhatsApp = (business = false) => {
    const setupData = JSON.parse(localStorage.getItem("setupData") || "{}");
    const tutorPhone = setupData.tutorPhone?.replace(/\D/g, "") || "";

    if (!tutorPhone) {
      toast.error("Tutor phone number not set");
      return;
    }

    const message = generateWhatsAppMessage();
    const url = business
      ? `https://api.whatsapp.com/send?phone=${tutorPhone}&text=${message}`
      : `https://wa.me/${tutorPhone}?text=${message}`;

    window.open(url, "_blank");
    haptics.medium();
    sounds.playNotification();
  };

  if (students.length === 0) {
    return (
      <div className="min-h-screen p-4 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-2xl font-bold text-white mb-2">Mark Attendance</h1>
          <p className="text-white/70">Track student attendance for today</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong rounded-2xl p-6 text-center"
        >
          <AnimatedIcon icon={AlertCircle} size={64} iconCls="text-yellow-400 mx-auto mb-4" anim="shake" />
          <h2 className="text-xl font-semibold text-white mb-2">No Students Added</h2>
          <p className="text-white/70">
            Please add students from the Students page to start marking attendance.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 space-y-6 pb-32">
      {/* Save success checkmark */}
      <SuccessCheckmark
        show={showSaveSuccess}
        onDone={() => setShowSaveSuccess(false)}
        message="Attendance Saved!"
      />

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold text-white">Mark Attendance</h1>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={isLocked ? handleUnlock : handleSaveAttendance}
            className={`glass px-4 py-2 rounded-xl flex items-center gap-2 ${
              isLocked ? "text-yellow-400" : "text-green-400"
            }`}
          >
            {isLocked
              ? <AnimatedIcon icon={Lock} size={18} anim="scan" />
              : <AnimatedIcon icon={Save} size={18} anim="bounce" />}
            <span className="text-sm font-medium">{isLocked ? "Unlock" : "Save"}</span>
          </motion.button>
        </div>
        <p className="text-white/70">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
      </motion.div>

      {/* Current Period Info */}
      {timetableEngine.getCurrentPeriod() && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong rounded-2xl p-4"
          style={{
            borderLeft: `4px solid ${timetableEngine.getCurrentPeriod()?.color || "#8b5cf6"}`
          }}
        >
          <div className="flex items-center gap-2 mb-3">
            <AnimatedIcon icon={BookOpen} size={20} iconCls="text-purple-400" anim="float" />
            <h3 className="text-sm font-semibold text-white">CURRENT PERIOD</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-white/60 text-xs mb-1">Subject</p>
              <p className="text-white font-semibold">{timetableEngine.getCurrentPeriod()?.subjectName}</p>
              <p className="text-white/60 text-xs">{timetableEngine.getCurrentPeriod()?.subjectCode}</p>
            </div>
            <div>
              <p className="text-white/60 text-xs mb-1">Faculty</p>
              <p className="text-white font-semibold">
                {timetableEngine.getCurrentPeriod()?.facultyName} {timetableEngine.getCurrentPeriod()?.facultyGender}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-white/10">
            <div className="flex items-center gap-2 text-white/70 text-xs">
              <Clock size={14} />
              <span>
                {timetableEngine.getCurrentPeriod()?.startTime} - {timetableEngine.getCurrentPeriod()?.endTime}
              </span>
            </div>
            <div className="flex items-center gap-2 text-white/70 text-xs">
              <span>{timetableEngine.getCurrentPeriod()?.periodNumber}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-4"
      >
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-white text-2xl font-bold">{stats.present}</p>
            <p className="text-green-400 text-xs">Present</p>
          </div>
          <div>
            <p className="text-white text-2xl font-bold">{stats.absent}</p>
            <p className="text-red-400 text-xs">Absent</p>
          </div>
          <div>
            <p className="text-white text-2xl font-bold">{stats.onduty}</p>
            <p className="text-blue-400 text-xs">On Duty</p>
          </div>
          <div>
            <p className="text-white text-2xl font-bold">{stats.marked}/{stats.total}</p>
            <p className="text-white/70 text-xs">Marked</p>
          </div>
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 gap-3"
      >
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleMarkAll("present")}
          disabled={isLocked}
          className="py-4 bg-green-500 hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-semibold flex items-center justify-center gap-2 ripple shadow-lg"
        >
          <AnimatedIcon icon={CheckCircle} size={20} anim="pulse" />
          All Present
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => handleMarkAll("absent")}
          disabled={isLocked}
          className="py-4 bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl font-semibold flex items-center justify-center gap-2 ripple shadow-lg"
        >
          <AnimatedIcon icon={XCircle} size={20} anim="shake" />
          All Absent
        </motion.button>
      </motion.div>

      {/* Students List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-3"
      >
        <h2 className="text-lg font-semibold text-white">Students</h2>

        {students.map((student, index) => (
          <StudentAttendanceCard
            key={student.id}
            student={student}
            status={attendance[student.id]}
            onMarkAttendance={(status) => handleMarkStudent(student.id, status)}
            isLocked={isLocked}
            index={index}
          />
        ))}
      </motion.div>

      {/* Send Report Floating Button */}
      <AnimatePresence>
        {shouldShowWhatsAppReminder && (
          <motion.div
            initial={{ scale: 0, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0, opacity: 0, y: 20 }}
            className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2"
          >
            {isBreakTime && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-orange-500/90 backdrop-blur-sm text-white text-xs font-medium px-3 py-1.5 rounded-full shadow-lg"
              >
                ☕ Break time — Send report!
              </motion.div>
            )}
            <SendReportMenu
              onWhatsApp={() => handleWhatsApp(false)}
              onWhatsAppBusiness={() => handleWhatsApp(true)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SendReportMenu({ onWhatsApp, onWhatsAppBusiness }: { onWhatsApp: () => void; onWhatsAppBusiness: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            className="flex flex-col items-end gap-2"
          >
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => { onWhatsApp(); setOpen(false); }}
              className="flex items-center gap-2 bg-green-500 text-white px-4 py-2.5 rounded-2xl shadow-xl font-medium text-sm"
            >
              <AnimatedIcon icon={MessageCircle} size={16} anim="signal" />
              WhatsApp
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => { onWhatsAppBusiness(); setOpen(false); }}
              className="flex items-center gap-2 bg-green-700 text-white px-4 py-2.5 rounded-2xl shadow-xl font-medium text-sm"
            >
              <AnimatedIcon icon={MessageCircle} size={16} anim="signal" />
              WA Business
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen(!open)}
        className="w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 text-white rounded-full shadow-2xl shadow-green-500/50 flex items-center justify-center relative"
      >
        <motion.div
          animate={{ rotate: open ? 45 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <AnimatedIcon icon={MessageCircle} size={24} anim={open ? "none" : "signal"} />
        </motion.div>
        {!open && (
          <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-green-400/40"
          />
        )}
      </motion.button>
    </div>
  );
}

function StudentAttendanceCard({
  student,
  status,
  onMarkAttendance,
  isLocked,
  index,
}: {
  student: any;
  status: AttendanceStatus;
  onMarkAttendance: (status: AttendanceStatus) => void;
  isLocked: boolean;
  index: number;
}) {
  const [dragX, setDragX]     = useState(0);
  const [flash, setFlash]     = useState<"present" | "absent" | null>(null);

  const statusButtons: { status: AttendanceStatus; label: string; color: string; icon: any }[] = [
    { status: "present", label: "P", color: "bg-green-500", icon: CheckCircle },
    { status: "absent",  label: "A", color: "bg-red-500",   icon: XCircle     },
    { status: "onduty",  label: "OD", color: "bg-blue-500", icon: Briefcase   },
    { status: "leave",   label: "L", color: "bg-yellow-500", icon: Coffee     },
    { status: "other",   label: "O", color: "bg-gray-500",  icon: MoreHorizontal },
  ];

  const mark = useCallback((s: AttendanceStatus) => {
    if (isLocked) return;
    onMarkAttendance(s);
    setFlash(s === "present" ? "present" : s === "absent" ? "absent" : null);
    setTimeout(() => setFlash(null), 500);
    haptics.light();
  }, [isLocked, onMarkAttendance]);

  const handleDragEnd = useCallback((_: unknown, info: any) => {
    const vel = info.velocity.x;
    const off = info.offset.x;
    if ((off > 80 || vel > 500) && !isLocked) {
      mark("present");
    } else if ((off < -80 || vel < -500) && !isLocked) {
      mark("absent");
    }
    setDragX(0);
  }, [isLocked, mark]);

  const swipeColor = dragX > 30
    ? "rgba(34,197,94,0.25)"
    : dragX < -30
    ? "rgba(239,68,68,0.25)"
    : "transparent";

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.045, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="relative"
    >
      {/* Swipe hint labels */}
      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-0">
        <motion.span animate={{ opacity: dragX > 40 ? 1 : 0 }} className="text-green-400 text-xs font-bold">✓ Present</motion.span>
      </div>
      <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none z-0">
        <motion.span animate={{ opacity: dragX < -40 ? 1 : 0 }} className="text-red-400 text-xs font-bold">✗ Absent</motion.span>
      </div>

      <motion.div
        drag={isLocked ? false : "x"}
        dragConstraints={{ left: -120, right: 120 }}
        dragElastic={0.2}
        onDrag={(_, info) => setDragX(info.offset.x)}
        onDragEnd={handleDragEnd}
        animate={{ x: 0 }}
        whileTap={!isLocked ? { scale: 0.99 } : {}}
        className="glass-strong rounded-2xl p-4 relative overflow-hidden cursor-grab active:cursor-grabbing z-10"
        style={{
          background: flash === "present"
            ? "rgba(34,197,94,0.15)"
            : flash === "absent"
            ? "rgba(239,68,68,0.15)"
            : undefined,
          transition: flash ? "background 0.3s" : undefined,
        }}
      >
        {/* Swipe color overlay */}
        <motion.div
          className="absolute inset-0 pointer-events-none rounded-2xl"
          animate={{ background: swipeColor }}
          transition={{ duration: 0.1 }}
        />

        <div className="flex items-center gap-3 mb-3 relative z-10">
          <motion.div
            className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-bold"
            whileHover={{ scale: 1.08, rotate: 3 }}
          >
            {student.name?.charAt(0) || "?"}
          </motion.div>
          <div className="flex-1">
            <h3 className="text-white font-semibold">{student.name}</h3>
            <p className="text-white/60 text-sm">Roll No: {student.rollNo}</p>
          </div>
          {/* Swipe hint icon */}
          {!isLocked && (
            <span className="text-white/20 text-xs">⟵ swipe ⟶</span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2 relative z-10">
          {statusButtons.map(({ status: btnStatus, label, color, icon: Icon }) => (
            <motion.button
              key={btnStatus}
              whileHover={{ scale: isLocked ? 1 : 1.06 }}
              whileTap={{ scale: isLocked ? 1 : 0.9 }}
              onClick={() => mark(btnStatus)}
              disabled={isLocked}
              className={`py-3 rounded-xl font-bold text-white transition-all ${
                status === btnStatus ? color : "bg-white/10"
              } ${isLocked ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <div className="flex flex-col items-center gap-1">
                <AnimatedIcon icon={Icon} size={16} anim={status === btnStatus ? "pulse" : "breathe"} active={status === btnStatus} />
                <span className="text-xs">{label}</span>
              </div>
            </motion.button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
