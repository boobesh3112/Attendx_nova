import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Save, Copy, Trash2, Calendar, CalendarX, Clock, User, BookOpen, MapPin, CreditCard as Edit2, Coffee, Utensils, TriangleAlert as AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { toast } from "sonner";
import { timetableEngine, Period, TimetableData } from "../utils/timetable";
import { haptics } from "../utils/haptics";
import { sounds } from "../utils/sounds";
import { facultyStorage, useFaculty } from "../utils/facultyStorage";
import { to12h, withAutoBreaks, validatePeriods, getCollegeStartTime, getCollegeEndTime, timeRange12h, BreakSlot } from "../utils/timeFormat";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const DAY_LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const SUBJECT_COLORS = [
  "#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
  "#ec4899", "#06b6d4", "#14b8a6", "#a855f7", "#f97316"
];

export function Timetable() {
  const navigate = useNavigate();
  const [currentSet, setCurrentSet] = useState<"set1" | "set2">("set1");
  const [selectedDay, setSelectedDay] = useState(0);
  const [timetable, setTimetable] = useState<TimetableData>({
    semesterName: "",
    academicYear: "",
    set1: { monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [] },
    set2: { monday: [], tuesday: [], wednesday: [], thursday: [], friday: [], saturday: [] }
  });
  const [editingPeriod, setEditingPeriod] = useState<Period | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const addPeriodBtnRef = useRef<HTMLButtonElement>(null);

  const scrollToAndOpen = useCallback(
    (ref: React.RefObject<HTMLElement | null>, openFn: () => void) => {
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(openFn, 400);
    }, []
  );

  useEffect(() => { loadTimetable(); }, []);

  const loadTimetable = () => {
    try {
      const stored = localStorage.getItem("timetable");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const DAYS_KEYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
          const ensureDay = (set: any) => {
            if (!set || typeof set !== "object") return Object.fromEntries(DAYS_KEYS.map(d => [d, []]));
            return Object.fromEntries(DAYS_KEYS.map(d => [d, Array.isArray(set[d]) ? set[d] : []]));
          };
          setTimetable({
            semesterName: parsed.semesterName ?? "",
            academicYear: parsed.academicYear ?? "",
            set1: ensureDay(parsed.set1),
            set2: ensureDay(parsed.set2),
          });
        }
      }
    } catch { /* keep default state */ }
    setCurrentSet(timetableEngine.getCurrentSet());
  };

  const saveTimetable = () => {
    const dayKey = DAYS[selectedDay] as keyof typeof timetable.set1;
    const err = validatePeriods(timetable[currentSet][dayKey]);
    if (err) { toast.error(err); haptics.error(); return; }
    timetableEngine.saveTimetable(timetable);
    timetableEngine.setCurrentSet(currentSet);
    haptics.success();
    sounds.playSuccess();
    toast.success("Timetable saved!");
  };

  const addPeriod = (period: Period) => {
    const dayKey = DAYS[selectedDay] as keyof typeof timetable.set1;
    const next = [...timetable[currentSet][dayKey], period];
    const err = validatePeriods(next);
    if (err) { toast.error(err); haptics.error(); return; }
    setTimetable({ ...timetable, [currentSet]: { ...timetable[currentSet], [dayKey]: next } });
    setShowAddModal(false);
    haptics.light(); sounds.playClick();
  };

  const updatePeriod = (period: Period) => {
    const dayKey = DAYS[selectedDay] as keyof typeof timetable.set1;
    const next = timetable[currentSet][dayKey].map(p => p.id === period.id ? period : p);
    const err = validatePeriods(next);
    if (err) { toast.error(err); haptics.error(); return; }
    setTimetable({ ...timetable, [currentSet]: { ...timetable[currentSet], [dayKey]: next } });
    setEditingPeriod(null); haptics.light();
  };

  const deletePeriod = (periodId: string) => {
    const dayKey = DAYS[selectedDay] as keyof typeof timetable.set1;
    setTimetable({ ...timetable, [currentSet]: { ...timetable[currentSet], [dayKey]: timetable[currentSet][dayKey].filter(p => p.id !== periodId) } });
    haptics.light(); toast.success("Period deleted");
  };

  const copyFromPreviousDay = () => {
    if (selectedDay === 0) { toast.error("No previous day to copy from"); return; }
    const prevKey = DAYS[selectedDay - 1] as keyof typeof timetable.set1;
    const curKey  = DAYS[selectedDay]     as keyof typeof timetable.set1;
    const copied  = timetable[currentSet][prevKey].map(p => ({ ...p, id: `${Date.now()}-${Math.random()}` }));
    setTimetable({ ...timetable, [currentSet]: { ...timetable[currentSet], [curKey]: copied } });
    haptics.success(); toast.success(`Copied from ${DAY_LABELS[selectedDay - 1]}`);
  };

  const currentDayPeriods = timetable[currentSet][DAYS[selectedDay] as keyof typeof timetable.set1] || [];
  const scheduleWithBreaks = withAutoBreaks(currentDayPeriods);

  // College start/end derived from periods
  const collegeStart = getCollegeStartTime(currentDayPeriods);
  const collegeEnd   = getCollegeEndTime(currentDayPeriods);

  return (
    <div className="min-h-screen p-4 space-y-6 pb-32">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Timetable</h1>
          <p className="text-white/60 text-sm">Create and manage your class schedule</p>
          {collegeStart && collegeEnd && (
            <p className="text-purple-400 text-xs mt-1">
              {DAY_LABELS[selectedDay]}: {to12h(collegeStart)} – {to12h(collegeEnd)}
            </p>
          )}
        </div>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate("/app/holidays")}
          className="px-3.5 py-2 glass hover:bg-white/15 text-pink-300 border border-pink-500/30 rounded-xl text-xs font-semibold flex items-center gap-2 self-start sm:self-auto transition-all shadow-md shadow-pink-500/10"
        >
          <CalendarX size={16} />
          <span>Declare Holiday</span>
        </motion.button>
      </motion.div>

      {/* Set Selector */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
        {(["set1", "set2"] as const).map(set => (
          <motion.button key={set} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => setCurrentSet(set)}
            className={`flex-1 py-3 rounded-xl font-semibold transition-all ${currentSet === set ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30" : "glass text-white/70"}`}>
            {set === "set1" ? "Set 1" : "Set 2"}
          </motion.button>
        ))}
      </motion.div>

      {/* Day Tabs */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        {DAY_LABELS.map((day, index) => (
          <motion.button key={day} whileHover={{ scale: 1.06, y: -2 }} whileTap={{ scale: 0.94 }}
            onClick={() => setSelectedDay(index)}
            className={`px-4 py-2 rounded-xl whitespace-nowrap font-medium transition-all ${selectedDay === index ? "bg-white text-purple-600 shadow-md" : "glass text-white/70"}`}>
            {day}
          </motion.button>
        ))}
      </motion.div>

      {/* Action Buttons */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="flex gap-3">
        <motion.button ref={addPeriodBtnRef} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => scrollToAndOpen(addPeriodBtnRef, () => setShowAddModal(true))}
          className="flex-1 glass py-3 rounded-xl flex items-center justify-center gap-2 text-white">
          <AnimatedIcon icon={Plus} size={20} anim="bounce" />
          Add Period
        </motion.button>
        <motion.button whileHover={{ scale: selectedDay === 0 ? 1 : 1.06 }} whileTap={{ scale: 0.94 }}
          onClick={copyFromPreviousDay} disabled={selectedDay === 0} className="glass py-3 px-4 rounded-xl disabled:opacity-50">
          <AnimatedIcon icon={Copy} size={20} iconCls="text-white" anim="float" />
        </motion.button>
      </motion.div>

      {/* Schedule list with auto-detected breaks */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-2">
        {scheduleWithBreaks.length === 0 ? (
          <div className="glass-strong rounded-2xl p-12 text-center">
            <AnimatedIcon icon={Calendar} size={64} iconCls="text-white/30 mx-auto mb-4" anim="float" />
            <h3 className="text-lg font-semibold text-white mb-2">No periods added</h3>
            <p className="text-white/60 text-sm">Add your first period to get started</p>
          </div>
        ) : (
          <AnimatePresence>
            {scheduleWithBreaks.map((item) => {
              if ("kind" in item) {
                return <BreakCard key={item.id} slot={item as BreakSlot & { id: string }} />;
              }
              const p = item as Period;
              return (
                <PeriodCard key={p.id} period={p}
                  onEdit={() => setEditingPeriod(p)}
                  onDelete={() => deletePeriod(p.id)} />
              );
            })}
          </AnimatePresence>
        )}
      </motion.div>

      {/* Floating Save */}
      <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} onClick={saveTimetable}
        className="fixed bottom-24 right-6 w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full shadow-2xl flex items-center justify-center z-50">
        <AnimatedIcon icon={Save} size={24} iconCls="text-white" anim="bounce" />
      </motion.button>

      <AnimatePresence>
        {(showAddModal || editingPeriod) && (
          <PeriodModal
            period={editingPeriod}
            existingPeriods={currentDayPeriods}
            onSave={(period) => { if (editingPeriod) updatePeriod(period); else addPeriod(period); }}
            onClose={() => { setShowAddModal(false); setEditingPeriod(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Break indicator card ───────────────────────────────────────────────────────

function BreakCard({ slot }: { slot: BreakSlot & { id: string } }) {
  const isLunch = slot.kind === "lunch";
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={`rounded-xl px-4 py-2.5 flex items-center gap-3 border ${
        isLunch
          ? "border-amber-500/25 bg-amber-500/8"
          : "border-sky-500/20 bg-sky-500/6"
      }`}>
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${isLunch ? "bg-amber-500/20" : "bg-sky-500/15"}`}>
        {isLunch
          ? <Utensils size={14} className="text-amber-400" />
          : <Coffee     size={14} className="text-sky-400"   />}
      </div>
      <div className="flex-1">
        <span className={`text-xs font-semibold ${isLunch ? "text-amber-400" : "text-sky-400"}`}>
          {isLunch ? "Lunch Break" : "Short Break"}
        </span>
        <span className="text-white/40 text-xs ml-2">{slot.durationMinutes} min</span>
      </div>
      <span className="text-white/40 text-xs">{to12h(slot.startTime)} – {to12h(slot.endTime)}</span>
    </motion.div>
  );
}

// ── Period card ────────────────────────────────────────────────────────────────

function PeriodCard({ period, onEdit, onDelete }: { period: Period; onEdit: () => void; onDelete: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
      layout
      className="glass-strong rounded-2xl p-4 relative overflow-hidden"
      style={{ borderLeft: `4px solid ${period.color || "#8b5cf6"}` }}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold text-white">{period.subjectName}</h3>
          <p className="text-white/60 text-sm">{period.subjectCode}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={onEdit} className="p-2 bg-white/10 rounded-lg hover:bg-white/20 transition-all">
            <AnimatedIcon icon={Edit2} size={16} iconCls="text-white" anim="float" />
          </button>
          <button onClick={onDelete} className="p-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition-all">
            <AnimatedIcon icon={Trash2} size={16} iconCls="text-red-400" anim="shake" />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-white/70 text-sm">
          <User size={16} />
          <span>{period.facultyName} {period.facultyGender}</span>
        </div>
        <div className="flex items-center gap-2 text-white/70 text-sm">
          <AnimatedIcon icon={Clock} size={16} anim="breathe" />
          <span>{timeRange12h(period.startTime, period.endTime)}</span>
        </div>
        {period.classroom && (
          <div className="flex items-center gap-2 text-white/70 text-sm">
            <AnimatedIcon icon={MapPin} size={16} anim="bounce" />
            <span>{period.classroom}</span>
          </div>
        )}
      </div>

      <div className="absolute top-0 right-0 px-3 py-1 bg-white/10 rounded-bl-xl">
        <span className="text-white/70 text-xs font-medium">{period.periodNumber}</span>
      </div>
    </motion.div>
  );
}

// ── Add/Edit modal ─────────────────────────────────────────────────────────────

function PeriodModal({ period, existingPeriods, onSave, onClose }: {
  period: Period | null;
  existingPeriods: Period[];
  onSave: (period: Period) => void;
  onClose: () => void;
}) {
  const facultyList  = useFaculty();
  const activeFaculty = facultyList.filter(f => f.status === "Active");

  const [formData, setFormData] = useState<Period>(
    period || {
      id: Date.now().toString(),
      periodNumber: "",
      subjectName: "",
      subjectCode: "",
      facultyName: "",
      facultyGender: "Sir",
      startTime: "",
      endTime: "",
      classroom: "",
      color: SUBJECT_COLORS[Math.floor(Math.random() * SUBJECT_COLORS.length)],
      isBreak: false
    }
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleFacultySelect = (id: string) => {
    if (!id) { setFormData(f => ({ ...f, facultyName: "", facultyGender: "Sir" })); return; }
    const fac = facultyStorage.getById(id);
    if (!fac) return;
    setFormData(f => ({ ...f, facultyName: fac.name, facultyGender: fac.gender === "Female" ? "Mam" : "Sir" }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.startTime || !formData.endTime) { toast.error("Please set both start and end times."); return; }
    // Validate end > start
    const s = formData.startTime.split(":").map(Number);
    const en = formData.endTime.split(":").map(Number);
    if (s[0] * 60 + s[1] >= en[0] * 60 + en[1]) {
      setValidationError("End time must be after start time.");
      return;
    }
    // Check overlap with other periods (excluding this one)
    const others = existingPeriods.filter(p => p.id !== formData.id);
    const allPeriods = [...others, formData];
    const err = validatePeriods ? (() => {
      // inline duplicate check
      for (let i = 0; i < allPeriods.length; i++) {
        for (let j = i + 1; j < allPeriods.length; j++) {
          const aEnd   = allPeriods[i].endTime.split(":").map(Number);
          const bStart = allPeriods[j].startTime.split(":").map(Number);
          const aEndM  = aEnd[0] * 60 + aEnd[1];
          const bStartM = bStart[0] * 60 + bStart[1];
          const aStart = allPeriods[i].startTime.split(":").map(Number);
          const bEnd   = allPeriods[j].endTime.split(":").map(Number);
          const aStartM = aStart[0] * 60 + aStart[1];
          const bEndM   = bEnd[0] * 60 + bEnd[1];
          if (aStartM < bEndM && aEndM > bStartM) {
            return `"${allPeriods[i].subjectName}" overlaps with "${allPeriods[j].subjectName}"`;
          }
        }
      }
      return null;
    })() : null;

    if (err) { setValidationError(err); return; }
    setValidationError(null);
    onSave(formData);
  };

  const inputCls = "w-full glass p-3 rounded-xl text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50";

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        className="glass-strong rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold text-white mb-6">{period ? "Edit Period" : "Add Period"}</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-white/70 text-sm mb-2 block">Period Number</label>
            <input type="text" value={formData.periodNumber}
              onChange={e => setFormData({ ...formData, periodNumber: e.target.value })}
              className={inputCls} placeholder="e.g., Hour 1" required />
          </div>
          <div>
            <label className="text-white/70 text-sm mb-2 block">Subject Name</label>
            <input type="text" value={formData.subjectName}
              onChange={e => setFormData({ ...formData, subjectName: e.target.value })}
              className={inputCls} placeholder="e.g., Mathematics" required />
          </div>
          <div>
            <label className="text-white/70 text-sm mb-2 block">Subject Code</label>
            <input type="text" value={formData.subjectCode}
              onChange={e => setFormData({ ...formData, subjectCode: e.target.value })}
              className={inputCls} placeholder="e.g., MA3251" required />
          </div>

          {activeFaculty.length > 0 ? (
            <div>
              <label className="text-white/70 text-sm mb-2 block">Faculty</label>
              <select onChange={e => handleFacultySelect(e.target.value)} defaultValue=""
                className={inputCls}>
                <option value="" className="bg-gray-900">— Select faculty —</option>
                {activeFaculty.map(f => (
                  <option key={f.id} value={f.id} className="bg-gray-900"
                    selected={f.name === formData.facultyName}>
                    {f.title} {f.name} · {f.department}
                  </option>
                ))}
              </select>
              <input type="text" value={formData.facultyName}
                onChange={e => setFormData({ ...formData, facultyName: e.target.value })}
                className={`${inputCls} text-sm mt-2`} placeholder="Or type faculty name manually" />
            </div>
          ) : (
            <div>
              <label className="text-white/70 text-sm mb-2 block">Faculty Name</label>
              <input type="text" value={formData.facultyName}
                onChange={e => setFormData({ ...formData, facultyName: e.target.value })}
                className={inputCls} placeholder="e.g., John (Add faculty in Faculty tab)" required />
              <p className="text-white/30 text-xs mt-1">Tip: Add faculty in the Faculty tab for a dropdown picker here.</p>
            </div>
          )}

          <div>
            <label className="text-white/70 text-sm mb-2 block">Faculty Title</label>
            <select value={formData.facultyGender}
              onChange={e => setFormData({ ...formData, facultyGender: e.target.value as "Sir" | "Mam" })}
              className={inputCls}>
              <option value="Sir">Sir</option>
              <option value="Mam">Mam</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-white/70 text-sm mb-2 block">Start Time</label>
              <input type="time" value={formData.startTime}
                onChange={e => { setFormData({ ...formData, startTime: e.target.value }); setValidationError(null); }}
                className={inputCls} required />
            </div>
            <div>
              <label className="text-white/70 text-sm mb-2 block">End Time</label>
              <input type="time" value={formData.endTime}
                onChange={e => { setFormData({ ...formData, endTime: e.target.value }); setValidationError(null); }}
                className={inputCls} required />
            </div>
          </div>

          {/* Preview of 12h display */}
          {formData.startTime && formData.endTime && (
            <div className="glass rounded-xl px-4 py-2.5 flex items-center gap-2 text-purple-300 text-sm">
              <Clock size={14} />
              <span>{timeRange12h(formData.startTime, formData.endTime)}</span>
            </div>
          )}

          {/* Validation error */}
          {validationError && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30">
              <AlertTriangle size={14} className="text-red-400 mt-0.5 shrink-0" />
              <p className="text-red-400 text-xs">{validationError}</p>
            </motion.div>
          )}

          <div>
            <label className="text-white/70 text-sm mb-2 block">Classroom (Optional)</label>
            <input type="text" value={formData.classroom}
              onChange={e => setFormData({ ...formData, classroom: e.target.value })}
              className={inputCls} placeholder="e.g., Room 301" />
          </div>

          <div>
            <label className="text-white/70 text-sm mb-2 block">Color</label>
            <div className="grid grid-cols-5 gap-2">
              {SUBJECT_COLORS.map(color => (
                <motion.button key={color} type="button" whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-full aspect-square rounded-lg ${formData.color === color ? "ring-2 ring-white ring-offset-2 ring-offset-transparent" : ""}`}
                  style={{ backgroundColor: color }} />
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={onClose} className="flex-1 glass py-3 rounded-xl text-white font-semibold">Cancel</motion.button>
            <motion.button type="submit" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 py-3 rounded-xl text-white font-semibold shadow-lg shadow-purple-500/30">Save</motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
