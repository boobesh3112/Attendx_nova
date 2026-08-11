import { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "motion/react";
import { Clock, User, BookOpen, MapPin, Coffee, CheckCircle, Phone, CalendarX, Sparkles, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router";
import { AnimatedIcon } from "./AnimatedIcon";
import { timetableEngine, Period } from "../utils/timetable";
import { tts } from "../utils/tts";
import { facultyStorage, type Faculty } from "../utils/facultyStorage";
import { useHolidays, holidayService } from "../utils/holidays";

/** Resolve a Period's facultyName to a Faculty record if one exists */
function resolveFaculty(period: Period | null): Faculty | null {
  if (!period?.facultyName) return null;
  return facultyStorage.resolveByName(period.facultyName) ?? null;
}

export function CurrentClassCard() {
  const navigate = useNavigate();
  const { holidays } = useHolidays();
  const todayHoliday = useMemo(() => holidayService.isHolidayDate(new Date(), holidays), [holidays]);

  const [currentPeriod, setCurrentPeriod] = useState<Period | null>(null);
  const [nextPeriod, setNextPeriod] = useState<Period | null>(null);
  const [remainingTime, setRemainingTime] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [nextTime, setNextTime] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"in-class" | "break" | "lunch" | "ended" | "not-started">("not-started");
  const previousStatusRef = useRef<string | null>(null);

  // Resolved faculty records (updated whenever periods update)
  const [currentFaculty, setCurrentFaculty] = useState<Faculty | null>(null);
  const [nextFaculty, setNextFaculty] = useState<Faculty | null>(null);

  useEffect(() => {
    const updateClass = () => {
      const current = timetableEngine.getCurrentPeriod();
      const next = timetableEngine.getNextPeriod();
      const classStatus = timetableEngine.getClassStatus();

      // Trigger TTS alerts on status change
      if (previousStatusRef.current !== null && previousStatusRef.current !== classStatus) {
        if (classStatus === "in-class" && current) {
          tts.classStarted(current.subjectName, `${current.facultyName} ${current.facultyGender}`);
        } else if (classStatus === "break") {
          tts.breakStarted();
        } else if (classStatus === "lunch") {
          tts.lunchStarted();
        } else if (classStatus === "ended") {
          tts.collegeEnded();
        }
      }

      previousStatusRef.current = classStatus;
      setCurrentPeriod(current);
      setNextPeriod(next);
      setStatus(classStatus);
      setCurrentFaculty(resolveFaculty(current));
      setNextFaculty(resolveFaculty(next));

      if (current) {
        const remaining = timetableEngine.getRemainingTime(current);
        setRemainingTime(remaining);
        setProgress(timetableEngine.getPeriodProgress(current));
      }

      if (next && !current) {
        const timeUntil = timetableEngine.getTimeUntilNext(next);
        setNextTime(timeUntil);
      }
    };

    updateClass();
    const interval = setInterval(updateClass, 1000);

    return () => clearInterval(interval);
  }, []);

  if (todayHoliday) {
    const isTn = todayHoliday.state === "TN";
    const isCustom = todayHoliday.isCustom;
    const isSunday = todayHoliday.type === "WEEKLY_OFF";
    const color = todayHoliday.color || "#ec4899";

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-3xl p-6 relative overflow-hidden shadow-2xl border border-white/20"
        style={{
          borderLeft: `6px solid ${color}`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-pink-900/15 to-amber-900/10 pointer-events-none" />
        <div
          className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-3xl pointer-events-none"
          style={{ background: `${color}30` }}
        />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl shadow-inner" style={{ backgroundColor: `${color}25` }}>
                <CalendarX size={22} style={{ color }} />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">Today's Schedule</span>
                <h3 className="text-base font-extrabold text-white leading-tight">Holiday — Classes Suspended</h3>
              </div>
            </div>

            <span
              className="px-3 py-1 rounded-full text-[11px] font-bold border shadow-sm"
              style={{ backgroundColor: `${color}30`, color: "#ffffff", borderColor: `${color}50` }}
            >
              {isSunday ? "Sunday Off" : isTn ? "TN State Holiday" : isCustom ? "College Declared" : "National Holiday"}
            </span>
          </div>

          <div className="mb-5 glass p-4 rounded-2xl border border-white/10 shadow-inner">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-white tracking-tight">{todayHoliday.name}</h2>
                {todayHoliday.localName && todayHoliday.localName !== todayHoliday.name && (
                  <p className="text-purple-200/80 text-xs font-medium mt-0.5">{todayHoliday.localName}</p>
                )}
              </div>
              <span className="text-3xl flex-shrink-0">🏖️</span>
            </div>

            {todayHoliday.note && (
              <p className="text-white/70 text-xs mt-2 pt-2 border-t border-white/10 leading-relaxed">
                {todayHoliday.note}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-white/70">
              <Sparkles size={14} className="text-amber-300 animate-pulse" />
              <span>Classes resume on next working day</span>
            </div>

            <button
              type="button"
              onClick={() => navigate("/app/holidays")}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-all border border-white/15 hover:scale-105"
            >
              <span>View Calendar</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (status === "ended") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-8 text-center relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-emerald-500/20" />
        <div className="relative z-10">
          <AnimatedIcon icon={CheckCircle} size={80} iconCls="text-green-400 mx-auto mb-4" anim="pulse" />
          <h2 className="text-2xl font-bold text-white mb-2">Classes Ended</h2>
          <p className="text-white/70">All classes completed for today</p>
        </div>
      </motion.div>
    );
  }

  if (status === "not-started" && nextPeriod) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-6 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-cyan-500/20" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <AnimatedIcon icon={Clock} size={24} iconCls="text-blue-400" anim="breathe" />
            <h3 className="text-lg font-semibold text-white">First Class Today</h3>
          </div>

          <div className="mb-4">
            <h2 className="text-2xl font-bold text-white mb-1">{nextPeriod.subjectName}</h2>
            <p className="text-white/60">{nextPeriod.subjectCode}</p>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-center gap-2 text-white/70">
              <User size={16} />
              <span>{nextPeriod.facultyName} {nextPeriod.facultyGender}</span>
            </div>
            <div className="flex items-center gap-2 text-white/70">
              <Clock size={16} />
              <span>{nextPeriod.startTime} - {nextPeriod.endTime}</span>
            </div>
          </div>

          <div className="glass p-4 rounded-xl">
            <p className="text-white/60 text-sm mb-1">Starts in</p>
            <p className="text-2xl font-bold text-blue-400">
              {String(nextTime.hours).padStart(2, "0")}:
              {String(nextTime.minutes).padStart(2, "0")}:
              {String(nextTime.seconds).padStart(2, "0")}
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  if (status === "break" || status === "lunch") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-strong rounded-2xl p-8 text-center relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 to-amber-500/20" />
        <div className="relative z-10">
          <AnimatedIcon icon={Coffee} size={80} iconCls="text-orange-400 mx-auto mb-4" anim="float" />
          <h2 className="text-2xl font-bold text-white mb-2">
            {status === "lunch" ? "Lunch Break" : "Break Time"}
          </h2>
          {currentPeriod && (
            <div className="glass p-4 rounded-xl mt-4 inline-block">
              <p className="text-white/60 text-sm mb-1">Ends in</p>
              <p className="text-2xl font-bold text-orange-400">
                {String(remainingTime.hours).padStart(2, "0")}:
                {String(remainingTime.minutes).padStart(2, "0")}:
                {String(remainingTime.seconds).padStart(2, "0")}
              </p>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  if (!currentPeriod) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-strong rounded-2xl p-6 relative overflow-hidden"
      style={{
        borderLeft: `4px solid ${currentPeriod.color || "#8b5cf6"}`
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <AnimatedIcon icon={BookOpen} size={24} iconCls="text-purple-400" anim="float" />
            <h3 className="text-lg font-semibold text-white">CURRENT CLASS</h3>
          </div>
          <div className="px-3 py-1 bg-white/10 rounded-full">
            <span className="text-white/70 text-sm font-medium">{currentPeriod.periodNumber}</span>
          </div>
        </div>

        <div className="mb-4">
          <h2 className="text-3xl font-bold text-white mb-2">{currentPeriod.subjectName}</h2>
          <p className="text-white/60 text-lg">{currentPeriod.subjectCode}</p>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center gap-3 text-white/80">
            {currentFaculty?.profilePhoto ? (
              <img src={currentFaculty.profilePhoto} alt={currentFaculty.name}
                className="w-10 h-10 rounded-full object-cover ring-2 ring-purple-400/40 flex-shrink-0" />
            ) : (
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                <AnimatedIcon icon={User} size={20} iconCls="text-white" anim="breathe" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white/60">Handled by</p>
              <p className="font-semibold truncate">
                {currentFaculty
                  ? `${currentFaculty.title} ${currentFaculty.name}`
                  : `${currentPeriod.facultyName} ${currentPeriod.facultyGender}`}
              </p>
              {currentFaculty?.phone && (
                <a href={`tel:${currentFaculty.phone}`}
                  className="flex items-center gap-1 text-purple-400/80 text-xs mt-0.5 hover:text-purple-300"
                  onClick={(e) => e.stopPropagation()}>
                  <Phone size={10} /> {currentFaculty.phone}
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-white/80">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
              <AnimatedIcon icon={Clock} size={20} iconCls="text-white" anim="breathe" />
            </div>
            <div>
              <p className="text-sm text-white/60">Timing</p>
              <p className="font-semibold">{currentPeriod.startTime} - {currentPeriod.endTime}</p>
            </div>
          </div>

          {currentPeriod.classroom && (
            <div className="flex items-center gap-3 text-white/80">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                <AnimatedIcon icon={MapPin} size={20} iconCls="text-white" anim="bounce" />
              </div>
              <div>
                <p className="text-sm text-white/60">Classroom</p>
                <p className="font-semibold">{currentPeriod.classroom}</p>
              </div>
            </div>
          )}
        </div>

        <div className="glass p-4 rounded-xl mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-white/60 text-sm">Remaining Time</p>
            <p className="text-white/60 text-sm">{Math.round(progress)}%</p>
          </div>
          <p className="text-4xl font-bold text-white mb-3">
            {String(remainingTime.hours).padStart(2, "0")}:
            {String(remainingTime.minutes).padStart(2, "0")}:
            {String(remainingTime.seconds).padStart(2, "0")}
          </p>
          <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
              className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
            />
          </div>
        </div>

        {nextPeriod && (
          <div className="glass p-4 rounded-xl">
            <p className="text-white/60 text-sm mb-2">Next Class</p>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-white">{nextPeriod.subjectName}</p>
                <p className="text-sm text-white/60">{nextPeriod.facultyName} {nextPeriod.facultyGender}</p>
              </div>
              <p className="text-white/70">{nextPeriod.startTime}</p>
            </div>
          </div>
        )}
      </div>

      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl" />
    </motion.div>
  );
}
