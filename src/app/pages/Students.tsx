import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useAnimationFrame } from "motion/react";
import { Users, UserPlus, Search, ListFilter as Filter, X, Phone, Mail, MessageCircle, Trash2, QrCode, Copy, Share2, Barcode as BarcodeIcon, TriangleAlert as AlertTriangle, User, Hash, BookOpen, Chrome as Home, Building2, CreditCard as Edit3, Camera, Star } from "lucide-react";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { MagicCard } from "../components/MagicCard";
import { AnimatedProgressBar } from "../components/AnimatedProgressBar";
import { useUndoSnackbar } from "../components/UndoSnackbar";
import { QRCodeSVG } from "qrcode.react";
import Barcode from "react-barcode";
import { toast } from "sonner";
import { storage } from "../utils/storage";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import { favorites, useFavorites } from "../utils/favorites";
import { getBadge } from "../utils/badge";
import { activityLog } from "../utils/activityLog";

type AccomFilter = "all" | "Day Scholar" | "Hosteller";
type AttendFilter = "all" | "high" | "medium" | "low";
type PerfFilter = "all" | "top" | "average" | "risk";
type FavFilter = "all" | "starred";

function getAttendancePct(student: any, records: any): number | null {
  let p = 0, t = 0;
  Object.values(records).forEach((d: any) => {
    if (d.records) {
      const r = d.records.find((r: any) => r.studentId === student.id);
      if (r) { t++; if (r.status === "present" || r.status === "onduty") p++; }
    }
  });
  return t > 0 ? Math.round((p / t) * 100) : null;
}

export function Students() {
  const [students, setStudents] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const { showUndo } = useUndoSnackbar();
  const [showDetails, setShowDetails] = useState<any>(null);

  const addStudentBtnRef = useRef<HTMLButtonElement>(null);
  const scrollToAndOpen = useCallback(
    (ref: React.RefObject<HTMLElement | null>, openFn: () => void) => {
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(openFn, 400);
    },
    []
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "rollNo">("rollNo");
  const [showFilters, setShowFilters] = useState(false);
  const [accomFilter, setAccomFilter] = useState<AccomFilter>("all");
  const [attendFilter, setAttendFilter] = useState<AttendFilter>("all");
  const [perfFilter, setPerfFilter] = useState<PerfFilter>("all");
  const [favFilter, setFavFilter] = useState<FavFilter>("all");
  const favoritesList = useFavorites();
  const starredIds = new Set(favoritesList.filter(f => f.type === "student" && f.starred).map(f => f.id));

  const spinnerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const angleRef = useRef(0);
  const speedRef = useRef(55);
  const opacityRef = useRef(0.5);
  const searchFocusedRef = useRef(false);
  const searchHoveredRef = useRef(false);

  useAnimationFrame((_, delta) => {
    const targetSpeed = searchFocusedRef.current ? 115 : searchHoveredRef.current ? 82 : 55;
    const targetOpacity = searchFocusedRef.current ? 1 : searchHoveredRef.current ? 0.75 : 0.5;
    speedRef.current += (targetSpeed - speedRef.current) * 0.055;
    opacityRef.current += (targetOpacity - opacityRef.current) * 0.055;
    angleRef.current = (angleRef.current + speedRef.current * (delta / 1000)) % 360;
    if (spinnerRef.current) {
      spinnerRef.current.style.transform = `rotate(${angleRef.current}deg)`;
    }
    if (overlayRef.current) {
      overlayRef.current.style.opacity = opacityRef.current.toFixed(3);
    }
  });

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = () => {
    setStudents(storage.getStudents());
  };

  const handleAddStudent = (student: any) => {
    storage.addStudent(student);
    loadStudents();
    setShowAddForm(false);
    sounds.playSuccess();
    haptics.success();
    toast.success("Student added successfully!");
    activityLog.add("student_added", student.name);
  };

  const handleDeleteStudent = (id: string) => {
    // Snapshot for undo
    const deleted = students.find(s => s.id === id);
    storage.deleteStudent(id);
    loadStudents();
    setShowDetails(null);
    sounds.playClick();
    haptics.medium();
    showUndo(
      `${deleted?.name ?? "Student"} deleted`,
      () => {
        if (deleted) {
          storage.addStudent(deleted);
          loadStudents();
          toast.success("Student restored!");
          haptics.success();
        }
      }
    );
  };

  const handleUpdateStudent = (id: string, updatedData: any) => {
    storage.updateStudent(id, updatedData);
    loadStudents();
    // Update showDetails with new data
    setShowDetails({ ...updatedData, id });
    sounds.playSuccess();
    haptics.success();
    toast.success("Student updated successfully!");
  };

  const allRecords = storage.getAttendance();
  const activeFilterCount = [accomFilter !== "all", attendFilter !== "all", perfFilter !== "all", favFilter !== "all"].filter(Boolean).length;

  const filteredStudents = students
    .filter(s => {
      const q = searchQuery.toLowerCase();
      if (q && !s.name?.toLowerCase().includes(q) && !s.rollNo?.toLowerCase().includes(q)) return false;
      if (accomFilter !== "all" && (s.hostelStatus || "Day Scholar") !== accomFilter) return false;
      if (favFilter === "starred" && !starredIds.has(s.id)) return false;
      const pct = getAttendancePct(s, allRecords);
      if (attendFilter !== "all") {
        if (pct === null) return false;
        if (attendFilter === "high" && pct < 75) return false;
        if (attendFilter === "medium" && (pct < 50 || pct >= 75)) return false;
        if (attendFilter === "low" && pct >= 50) return false;
      }
      if (perfFilter !== "all") {
        if (pct === null) return false;
        if (perfFilter === "top" && pct < 85) return false;
        if (perfFilter === "average" && (pct < 65 || pct >= 85)) return false;
        if (perfFilter === "risk" && pct >= 65) return false;
      }
      return true;
    })
    .sort((a, b) => {
      // Pin starred to top
      const aS = starredIds.has(a.id) ? 0 : 1;
      const bS = starredIds.has(b.id) ? 0 : 1;
      if (aS !== bS) return aS - bS;
      return sortBy === "name"
        ? (a.name || "").localeCompare(b.name || "")
        : (a.rollNo || "").localeCompare(b.rollNo || "");
    });

  return (
    <div className="min-h-screen p-4 space-y-6 pb-24">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Students</h1>
            <p className="text-white/60 text-sm">Total: {students.length} students enrolled</p>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
        <div
          className="flex-1 relative"
          onMouseEnter={() => { searchHoveredRef.current = true; }}
          onMouseLeave={() => { searchHoveredRef.current = false; }}
        >
          {/* Animated border overlay — pure overlay, no layout impact */}
          <div
            ref={overlayRef}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '0.75rem',
              padding: '1px',
              pointerEvents: 'none',
              zIndex: 2,
              overflow: 'hidden',
              opacity: 0.5,
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          >
            <div
              ref={spinnerRef}
              style={{
                position: 'absolute',
                left: '-50%',
                top: '-50%',
                width: '200%',
                height: '200%',
                background: `conic-gradient(from 0deg,
                  transparent 0%,
                  transparent 28%,
                  rgba(147,51,234,0.55) 42%,
                  rgba(168,85,247,0.85) 47%,
                  rgba(216,180,254,1) 50%,
                  rgba(168,85,247,0.85) 53%,
                  rgba(147,51,234,0.55) 58%,
                  transparent 72%,
                  transparent 100%
                )`,
                willChange: 'transform',
              }}
            />
          </div>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/50" style={{ zIndex: 3, position: 'absolute' }} size={18} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or roll no..."
            className="w-full pl-10 pr-4 py-3 rounded-xl glass text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-purple-400/50"
            onFocus={() => { searchFocusedRef.current = true; }}
            onBlur={() => { searchFocusedRef.current = false; }}
          />
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => { setShowFilters(f => !f); sounds.playClick(); haptics.light(); }}
          className={`relative glass px-4 py-3 rounded-xl text-white flex items-center gap-2 hover:bg-white/10 transition-all ${showFilters ? "bg-purple-500/20 border border-purple-500/40" : ""}`}
        >
          <AnimatedIcon icon={Filter} size={18} anim="bounce" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full text-[10px] flex items-center justify-center font-bold">
              {activeFilterCount}
            </span>
          )}
        </motion.button>
      </motion.div>

      {/* Filter Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-strong rounded-2xl p-4 space-y-4 overflow-hidden"
          >
            {/* Sort + Reset */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-white/50 text-xs uppercase tracking-wide">Sort</span>
                {(["name", "rollNo"] as const).map(k => (
                  <motion.button key={k} whileTap={{ scale: 0.95 }}
                    onClick={() => { setSortBy(k); sounds.playClick(); }}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${sortBy === k ? "bg-purple-600 text-white" : "glass text-white/60 hover:bg-white/10"}`}>
                    {k === "name" ? "Name" : "Roll No"}
                  </motion.button>
                ))}
              </div>
              {activeFilterCount > 0 && (
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={() => { setAccomFilter("all"); setAttendFilter("all"); setPerfFilter("all"); setFavFilter("all"); sounds.playClick(); }}
                  className="text-purple-400 text-xs font-medium hover:text-purple-300">
                  Clear All
                </motion.button>
              )}
            </div>

            {/* Favorites */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Favorites</p>
              <div className="flex gap-2 flex-wrap">
                {([{ key: "all", label: "All" }, { key: "starred", label: "⭐ Starred Only" }] as { key: FavFilter; label: string }[]).map(({ key, label }) => (
                  <motion.button key={key} whileTap={{ scale: 0.95 }}
                    onClick={() => { setFavFilter(key); sounds.playClick(); haptics.light(); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${favFilter === key ? "bg-yellow-500/80 text-white" : "glass text-white/60 hover:bg-white/10"}`}>
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Accommodation */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Accommodation</p>
              <div className="flex gap-2 flex-wrap">
                {(["all", "Day Scholar", "Hosteller"] as AccomFilter[]).map(k => (
                  <motion.button key={k} whileTap={{ scale: 0.95 }}
                    onClick={() => { setAccomFilter(k); sounds.playClick(); haptics.light(); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${accomFilter === k ? "bg-purple-600 text-white" : "glass text-white/60 hover:bg-white/10"}`}>
                    {k === "all" ? "All" : k}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Attendance */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Attendance</p>
              <div className="flex gap-2 flex-wrap">
                {([
                  { key: "all", label: "All" },
                  { key: "high", label: "High ≥75%" },
                  { key: "medium", label: "Medium 50-74%" },
                  { key: "low", label: "Low <50%" },
                ] as { key: AttendFilter; label: string }[]).map(({ key, label }) => (
                  <motion.button key={key} whileTap={{ scale: 0.95 }}
                    onClick={() => { setAttendFilter(key); sounds.playClick(); haptics.light(); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${attendFilter === key ? "bg-purple-600 text-white" : "glass text-white/60 hover:bg-white/10"}`}>
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Performance */}
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Performance</p>
              <div className="flex gap-2 flex-wrap">
                {([
                  { key: "all", label: "All" },
                  { key: "top", label: "Top ≥85%" },
                  { key: "average", label: "Average 65-84%" },
                  { key: "risk", label: "At Risk <65%" },
                ] as { key: PerfFilter; label: string }[]).map(({ key, label }) => (
                  <motion.button key={key} whileTap={{ scale: 0.95 }}
                    onClick={() => { setPerfFilter(key); sounds.playClick(); haptics.light(); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${perfFilter === key ? "bg-purple-600 text-white" : "glass text-white/60 hover:bg-white/10"}`}>
                    {label}
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-3">
        {filteredStudents.length === 0 ? (
          <div className="glass-strong rounded-2xl p-12 text-center">
            <AnimatedIcon icon={Users} size={64} iconCls="text-white/20 mx-auto mb-4" anim="float" />
            <p className="text-white/50 font-medium">
              {searchQuery ? "No students found" : "No students added yet"}
            </p>
            {!searchQuery && (
              <p className="text-white/30 text-sm mt-2">Tap + to add your first student</p>
            )}
          </div>
        ) : (
          filteredStudents.map((student, index) => (
            <StudentCard key={student.id} student={student} index={index} onClick={() => setShowDetails(student)} isStarred={starredIds.has(student.id)} />
          ))
        )}
      </motion.div>

      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => { sounds.playClick(); haptics.light(); scrollToAndOpen(addStudentBtnRef, () => setShowAddForm(true)); }}
        className="fixed bottom-24 right-4 w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full shadow-2xl shadow-purple-500/40 flex items-center justify-center text-white z-40"
        ref={addStudentBtnRef}
      >
        <AnimatedIcon icon={UserPlus} size={26} anim="signal" />
      </motion.button>

      <AnimatePresence>
        {showAddForm && <AddStudentModal onClose={() => setShowAddForm(false)} onAdd={handleAddStudent} />}
      </AnimatePresence>
      <AnimatePresence>
        {showDetails && (
          <StudentDetailsModal
            student={showDetails}
            onClose={() => setShowDetails(null)}
            onDelete={handleDeleteStudent}
            onUpdate={handleUpdateStudent}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function StudentCard({ student, index, onClick, isStarred }: any) {
  const records = storage.getAttendance();
  let present = 0, total = 0;
  Object.values(records).forEach((d: any) => {
    if (d.records) {
      const r = d.records.find((r: any) => r.studentId === student.id);
      if (r) { total++; if (r.status === "present" || r.status === "onduty") present++; }
    }
  });
  const pct = total > 0 ? Math.round((present / total) * 100) : null;
  const badge = pct !== null ? getBadge(pct) : null;

  const handleStar = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isStarred) {
      favorites.remove(student.id, "student");
    } else {
      favorites.add({ id: student.id, type: "student", label: student.name, sublabel: student.rollNo, pinned: false, starred: true });
    }
    haptics.light();
    sounds.playClick();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 32, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.4), ease: [0.25, 0.46, 0.45, 0.94] }}
    >
    <MagicCard onClick={onClick} className="glass-strong rounded-2xl p-4 cursor-pointer hover:bg-white/10 transition-all">
      <div className="flex items-center gap-4">
        {/* Avatar with badge overlay */}
        <div className="relative flex-shrink-0">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-lg font-bold">
            {student.name?.charAt(0)?.toUpperCase() || "?"}
          </div>
          {badge && (
            <span className="absolute -bottom-1 -right-1 text-sm leading-none">{badge.emoji}</span>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold truncate">{student.name}</h3>
          <p className="text-white/50 text-xs">Roll {student.rollNo} • {student.hostelStatus || "Day Scholar"}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Star button */}
          <motion.button
            whileTap={{ scale: 0.8 }}
            onClick={handleStar}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
            aria-label={isStarred ? "Unstar student" : "Star student"}
          >
            <Star
              size={16}
              className={isStarred ? "text-yellow-400 fill-yellow-400" : "text-white/30"}
            />
          </motion.button>
          <div className="text-right">
            {pct !== null ? (
              <span className={`text-sm font-bold ${pct >= 75 ? "text-green-400" : pct >= 50 ? "text-yellow-400" : "text-red-400"}`}>
                {pct}%
              </span>
            ) : (
              <div className="w-2 h-2 bg-green-400 rounded-full" />
            )}
            <p className="text-white/30 text-[10px] mt-0.5">{pct !== null ? "attendance" : "active"}</p>
          </div>
        </div>
      </div>
    </MagicCard>
    </motion.div>
  );
}

function AddStudentModal({ onClose, onAdd }: any) {
  const [formData, setFormData] = useState({
    name: "", rollNo: "", regNo: "", phone: "", email: "",
    hostelStatus: "Day Scholar", gender: "Male", semester: "", dob: "",
  });
  const [errors, setErrors] = useState<any>({});

  const validate = () => {
    const e: any = {};
    if (!formData.name.trim()) e.name = "Name is required";
    if (!formData.rollNo.trim()) e.rollNo = "Roll number is required";
    if (!formData.regNo.trim()) e.regNo = "Registration number is required";
    if (formData.phone && !/^\d{10}$/.test(formData.phone.replace(/\D/g, ""))) e.phone = "Invalid phone number";
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) e.email = "Invalid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) { onAdd(formData); }
    else { haptics.error(); sounds.playError(); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-3xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Add Student</h2>
          <button onClick={onClose} className="glass p-2 rounded-xl text-white hover:bg-white/20"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <StudentFormField label="Full Name" value={formData.name} onChange={v => setFormData({ ...formData, name: v })} placeholder="Enter student name" error={errors.name} required />
          <div className="grid grid-cols-2 gap-3">
            <StudentFormField label="Roll No" value={formData.rollNo} onChange={v => setFormData({ ...formData, rollNo: v })} placeholder="123" error={errors.rollNo} required />
            <StudentFormField label="Reg No" value={formData.regNo} onChange={v => setFormData({ ...formData, regNo: v })} placeholder="ABC123" error={errors.regNo} required />
          </div>
          <StudentFormField label="Phone" value={formData.phone} onChange={v => setFormData({ ...formData, phone: v })} placeholder="9876543210" type="tel" error={errors.phone} />
          <StudentFormField label="Email" value={formData.email} onChange={v => setFormData({ ...formData, email: v })} placeholder="student@college.edu" type="email" error={errors.email} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest">Status</label>
              <select value={formData.hostelStatus} onChange={e => setFormData({ ...formData, hostelStatus: e.target.value })}
                className="w-full px-3 py-3 rounded-xl glass text-white focus:outline-none focus:ring-2 focus:ring-purple-400/50 text-sm">
                <option value="Day Scholar" className="bg-gray-900">Day Scholar</option>
                <option value="Hosteller" className="bg-gray-900">Hosteller</option>
              </select>
            </div>
            <div>
              <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest">Gender</label>
              <select value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-3 rounded-xl glass text-white focus:outline-none focus:ring-2 focus:ring-purple-400/50 text-sm">
                <option value="Male" className="bg-gray-900">Male</option>
                <option value="Female" className="bg-gray-900">Female</option>
                <option value="Other" className="bg-gray-900">Other</option>
              </select>
            </div>
          </div>
          <StudentFormField label="Semester" value={formData.semester} onChange={v => setFormData({ ...formData, semester: v })} placeholder="e.g. 5" />
          <StudentFormField label="Date of Birth (optional)" value={formData.dob} onChange={v => setFormData({ ...formData, dob: v })} placeholder="MM-DD e.g. 07-16" />
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit"
            className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/30">
            Add Student
          </motion.button>
        </form>
      </motion.div>
    </motion.div>
  );
}

function StudentDetailsModal({ student, onClose, onDelete, onUpdate }: any) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "qr" | "barcode">("info");
  const [showManualCopy, setShowManualCopy] = useState<string | null>(null);

  const attendanceRecords = storage.getAttendance();
  let present = 0, total = 0;
  Object.values(attendanceRecords).forEach((dayData: any) => {
    if (dayData.records) {
      const record = dayData.records.find((r: any) => r.studentId === student.id);
      if (record) { total++; if (record.status === "present") present++; }
    }
  });
  const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
  const setup = (() => { try { return JSON.parse(localStorage.getItem("setupData") || "{}"); } catch { return {}; } })();

  const qrData = JSON.stringify({
    name: student.name, rollNo: student.rollNo, regNo: student.regNo,
    phone: student.phone, email: student.email, college: setup.collegeName,
    department: setup.department, semester: setup.semester || student.semester,
  });

  const handleShare = async () => {
    sounds.playClick();
    haptics.light();
    const text = `Student: ${student.name}\nRoll No: ${student.rollNo}\nReg No: ${student.regNo}\nPhone: ${student.phone || "N/A"}\nEmail: ${student.email || "N/A"}\nSemester: ${student.semester || setup.semester || "N/A"}\nStatus: ${student.hostelStatus || "Day Scholar"}`;

    try {
      // Check if Web Share API is available and supported
      if (navigator.share && navigator.canShare && navigator.canShare({ text })) {
        await navigator.share({
          title: `${student.name} - Student Details`,
          text
        });
        sounds.playSuccess();
        haptics.success();
        toast.success("Shared successfully!");
      } else {
        // Fallback to clipboard
        await navigator.clipboard.writeText(text);
        sounds.playSuccess();
        haptics.light();
        toast.success("Details copied to clipboard!");
      }
    } catch (error: any) {
      // If share is cancelled or fails, fallback to clipboard
      if (error.name === 'AbortError') {
        // User cancelled the share, don't show error
        return;
      }

      try {
        await navigator.clipboard.writeText(text);
        sounds.playSuccess();
        haptics.light();
        toast.success("Copied to clipboard!");
      } catch (clipboardError) {
        // Clipboard blocked by permissions policy - fallback to manual copy modal
        console.log("Clipboard API unavailable, showing manual copy modal");
        // Last resort: show manual copy modal
        setShowManualCopy(text);
        sounds.playClick();
        haptics.light();
      }
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.92, y: 24, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, y: 24, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="p-5 pb-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">Student Profile</h2>
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => { setShowEditModal(true); sounds.playClick(); haptics.light(); }}
                className="glass p-2 rounded-xl text-white/70 hover:text-white hover:bg-white/20 transition-colors">
                <AnimatedIcon icon={Edit3} size={18} anim="float" />
              </motion.button>
              <button onClick={onClose} className="glass p-2 rounded-xl text-white hover:bg-white/20"><X size={18} /></button>
            </div>
          </div>

          {/* Avatar + Basic Info */}
          <div className="flex items-center gap-4 mb-4">
            <div className="relative">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-purple-500/30 flex-shrink-0">
                {student.name?.charAt(0)?.toUpperCase() || "?"}
              </div>
              <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-gray-900 ${percentage >= 75 ? "bg-green-400" : percentage >= 50 ? "bg-yellow-400" : "bg-red-400"}`} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-xl font-bold text-white truncate">{student.name}</h3>
              <p className="text-white/50 text-sm">Roll No: {student.rollNo}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs px-2 py-0.5 rounded-full glass text-white/60">
                  {student.hostelStatus || "Day Scholar"}
                </span>
                {student.gender && (
                  <span className="text-xs px-2 py-0.5 rounded-full glass text-white/60">
                    {student.gender}
                  </span>
                )}
              </div>
            </div>
            <motion.button whileTap={{ scale: 0.9 }} onClick={handleShare}
              className="glass p-2.5 rounded-xl text-white/60 hover:text-white transition-colors">
              <AnimatedIcon icon={Share2} size={16} anim="float" />
            </motion.button>
          </div>

          {/* Attendance bar */}
          <div className="glass rounded-xl p-3 mb-4">
            <AnimatedProgressBar
              value={percentage}
              height={8}
              showLabel
              leftLabel="Attendance"
              delay={200}
              duration={1100}
            />
            <p className="text-white/30 text-xs mt-1.5">{present}/{total} classes attended</p>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1 glass rounded-xl p-1 mb-4">
            {[
              { key: "info", label: "Details", icon: User },
              { key: "qr", label: "QR Code", icon: QrCode },
              { key: "barcode", label: "Barcode", icon: BarcodeIcon },
            ].map(({ key, label, icon: Icon }) => (
              <motion.button key={key} whileTap={{ scale: 0.97 }}
                onClick={() => setActiveTab(key as any)}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === key ? "bg-purple-600 text-white shadow-md" : "text-white/50 hover:text-white/80"
                }`}>
                <AnimatedIcon icon={Icon} size={12} anim={activeTab === key ? "pulse" : "breathe"} active={activeTab === key} />
                {label}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="px-5 pb-5">
          <AnimatePresence mode="wait">
            {activeTab === "info" && (
              <motion.div key="info" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="space-y-2">
                <InfoDetailRow icon={Hash} label="Registration No" value={student.regNo || "N/A"} />
                <InfoDetailRow icon={Hash} label="Roll Number" value={student.rollNo || "N/A"} />
                {student.semester && <InfoDetailRow icon={BookOpen} label="Semester" value={`Semester ${student.semester}`} />}
                <InfoDetailRow icon={Phone} label="Phone" value={student.phone || "Not provided"} />
                <InfoDetailRow icon={Mail} label="Email" value={student.email || "Not provided"} />
                {student.gender && <InfoDetailRow icon={User} label="Gender" value={student.gender} />}
                <InfoDetailRow
                  icon={student.hostelStatus === "Hosteller" ? Building2 : Home}
                  label="Accommodation"
                  value={student.hostelStatus || "Day Scholar"}
                />
                {setup.collegeName && <InfoDetailRow icon={BookOpen} label="College" value={setup.collegeName} />}
                {setup.department && <InfoDetailRow icon={BookOpen} label="Department" value={setup.department} />}
              </motion.div>
            )}

            {activeTab === "qr" && (
              <motion.div key="qr" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-center">
                <div className="bg-white p-4 rounded-2xl inline-block mb-4 shadow-xl">
                  <QRCodeSVG value={qrData} size={180} />
                </div>
                <p className="text-white/50 text-xs mb-4">Scan QR to get student details</p>

                {/* Structured student card below QR */}
                <div className="glass rounded-2xl p-4 text-left space-y-2 mb-4">
                  <p className="text-purple-300 text-xs font-bold uppercase tracking-widest mb-3">Student Card</p>
                  {[
                    ["Name", student.name],
                    ["Roll No", student.rollNo],
                    ["Reg No", student.regNo],
                    ["Semester", student.semester || setup.semester || "—"],
                    ["Phone", student.phone || "—"],
                    ["Email", student.email || "—"],
                    ["Gender", student.gender || "—"],
                    ["Type", student.hostelStatus || "Day Scholar"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between items-start gap-2">
                      <span className="text-white/40 text-xs flex-shrink-0">{label}</span>
                      <span className="text-white text-xs font-medium text-right break-all">{value}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <motion.button whileTap={{ scale: 0.95 }}
                    onClick={async () => {
                      sounds.playClick();
                      haptics.light();
                      try {
                        await navigator.clipboard.writeText(qrData);
                        sounds.playSuccess();
                        toast.success("QR data copied!");
                      } catch (error) {
                        // Clipboard blocked by permissions policy - fallback to manual copy modal
                        console.log("Clipboard API unavailable, showing manual copy modal");
                        setShowManualCopy(qrData);
                      }
                    }}
                    className="py-2.5 glass rounded-xl text-white text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-all">
                    <AnimatedIcon icon={Copy} size={14} anim="bounce" /> Copy Data
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.95 }} onClick={handleShare}
                    className="py-2.5 glass rounded-xl text-white text-sm flex items-center justify-center gap-2 hover:bg-white/10 transition-all">
                    <AnimatedIcon icon={Share2} size={14} anim="float" /> Share
                  </motion.button>
                </div>
              </motion.div>
            )}

            {activeTab === "barcode" && (
              <motion.div key="barcode" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-center">
                <div className="bg-white p-4 rounded-2xl inline-block mb-4 shadow-xl w-full overflow-hidden">
                  <Barcode
                    value={student.regNo || student.rollNo || "000000"}
                    format="CODE128"
                    width={1.8}
                    height={60}
                    fontSize={11}
                    margin={4}
                    displayValue={true}
                  />
                </div>
                <p className="text-white/50 text-xs mb-4">Barcode for Registration Number: <span className="text-white/70 font-mono">{student.regNo || "N/A"}</span></p>
                <div className="glass rounded-xl p-3 text-left">
                  <p className="text-purple-300 text-xs font-bold uppercase tracking-widest mb-2">Reg No Barcode</p>
                  <p className="text-white/60 text-xs">Scan this barcode to retrieve the student&apos;s registration number. Compatible with standard barcode scanners.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-3 mt-5">
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => student.phone ? (window.location.href = `tel:${student.phone}`) : toast.error("No phone")}
              className="py-3 bg-green-500/20 border border-green-500/30 text-green-400 rounded-xl flex flex-col items-center gap-1 hover:bg-green-500/30 transition-all">
              <AnimatedIcon icon={Phone} size={18} anim="signal" />
              <span className="text-xs">Call</span>
            </motion.button>
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => student.email ? (window.location.href = `mailto:${student.email}`) : toast.error("No email")}
              className="py-3 bg-blue-500/20 border border-blue-500/30 text-blue-400 rounded-xl flex flex-col items-center gap-1 hover:bg-blue-500/30 transition-all">
              <AnimatedIcon icon={Mail} size={18} anim="float" />
              <span className="text-xs">Email</span>
            </motion.button>
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (!student.phone) { toast.error("No phone"); return; }
                const phone = student.phone.replace(/\D/g, "");
                window.open(`https://wa.me/${phone}`, "_blank");
              }}
              className="py-3 bg-green-600/20 border border-green-600/30 text-green-300 rounded-xl flex flex-col items-center gap-1 hover:bg-green-600/30 transition-all">
              <AnimatedIcon icon={MessageCircle} size={18} anim="signal" />
              <span className="text-xs">WhatsApp</span>
            </motion.button>
          </div>

          <motion.button whileTap={{ scale: 0.95 }}
            onClick={() => { setShowDeleteConfirm(true); haptics.light(); }}
            className="w-full mt-3 py-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-center justify-center gap-2 hover:bg-red-500/20 transition-all">
            <AnimatedIcon icon={Trash2} size={16} anim="shake" />
            Delete Student
          </motion.button>

          <AnimatePresence>
            {showDeleteConfirm && (
              <DeleteConfirmModal
                studentName={student.name}
                onConfirm={() => { setShowDeleteConfirm(false); onDelete(student.id); }}
                onCancel={() => { setShowDeleteConfirm(false); haptics.light(); }}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Edit Modal */}
        <AnimatePresence>
          {showEditModal && (
            <EditStudentModal
              student={student}
              onClose={() => setShowEditModal(false)}
              onUpdate={(updatedData) => {
                onUpdate(student.id, updatedData);
                setShowEditModal(false);
              }}
            />
          )}
        </AnimatePresence>

        {/* Manual Copy Modal - Fallback when Share and Clipboard APIs fail */}
        <AnimatePresence>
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
                  <h3 className="text-white font-bold text-lg">Copy Text</h3>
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
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

function EditStudentModal({ student, onClose, onUpdate }: any) {
  const [formData, setFormData] = useState({
    name: student.name || "",
    rollNo: student.rollNo || "",
    regNo: student.regNo || "",
    phone: student.phone || "",
    email: student.email || "",
    hostelStatus: student.hostelStatus || "Day Scholar",
    gender: student.gender || "Male",
    semester: student.semester || "",
    profilePhoto: student.profilePhoto || "",
  });
  const [errors, setErrors] = useState<any>({});

  const validate = () => {
    const e: any = {};
    if (!formData.name.trim()) e.name = "Name is required";
    if (!formData.rollNo.trim()) e.rollNo = "Roll number is required";
    if (!formData.regNo.trim()) e.regNo = "Registration number is required";
    if (formData.phone && !/^\d{10}$/.test(formData.phone.replace(/\D/g, ""))) e.phone = "Invalid phone number";
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) e.email = "Invalid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onUpdate(formData);
      sounds.playSuccess();
      haptics.success();
    }
    else { haptics.error(); sounds.playError(); }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Photo must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFormData({ ...formData, profilePhoto: ev.target?.result as string });
    };
    reader.readAsDataURL(file);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/70 backdrop-blur-md z-[60] flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="glass-strong rounded-3xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Edit Student</h2>
          <button onClick={onClose} className="glass p-2 rounded-xl text-white hover:bg-white/20"><X size={18} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Photo */}
          <div className="flex flex-col items-center gap-3 mb-4">
            <div className="relative">
              {formData.profilePhoto ? (
                <img
                  src={formData.profilePhoto}
                  alt="Profile"
                  className="w-24 h-24 rounded-2xl object-cover ring-2 ring-white/20"
                />
              ) : (
                <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold">
                  {formData.name?.charAt(0)?.toUpperCase() || "?"}
                </div>
              )}
              <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-purple-500 transition-colors shadow-lg">
                <Camera size={18} className="text-white" />
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
            </div>
            <p className="text-white/40 text-xs">Tap camera to change photo</p>
          </div>

          <StudentFormField label="Full Name" value={formData.name} onChange={v => setFormData({ ...formData, name: v })} placeholder="Enter student name" error={errors.name} required />
          <div className="grid grid-cols-2 gap-3">
            <StudentFormField label="Roll No" value={formData.rollNo} onChange={v => setFormData({ ...formData, rollNo: v })} placeholder="123" error={errors.rollNo} required />
            <StudentFormField label="Reg No" value={formData.regNo} onChange={v => setFormData({ ...formData, regNo: v })} placeholder="ABC123" error={errors.regNo} required />
          </div>
          <StudentFormField label="Phone" value={formData.phone} onChange={v => setFormData({ ...formData, phone: v })} placeholder="9876543210" type="tel" error={errors.phone} />
          <StudentFormField label="Email" value={formData.email} onChange={v => setFormData({ ...formData, email: v })} placeholder="student@college.edu" type="email" error={errors.email} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest">Status</label>
              <select value={formData.hostelStatus} onChange={e => setFormData({ ...formData, hostelStatus: e.target.value })}
                className="w-full px-3 py-3 rounded-xl glass text-white focus:outline-none focus:ring-2 focus:ring-purple-400/50 text-sm">
                <option value="Day Scholar" className="bg-gray-900">Day Scholar</option>
                <option value="Hosteller" className="bg-gray-900">Hosteller</option>
              </select>
            </div>
            <div>
              <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest">Gender</label>
              <select value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-3 rounded-xl glass text-white focus:outline-none focus:ring-2 focus:ring-purple-400/50 text-sm">
                <option value="Male" className="bg-gray-900">Male</option>
                <option value="Female" className="bg-gray-900">Female</option>
                <option value="Other" className="bg-gray-900">Other</option>
              </select>
            </div>
          </div>
          <StudentFormField label="Semester" value={formData.semester} onChange={v => setFormData({ ...formData, semester: v })} placeholder="e.g. 5" />

          <div className="grid grid-cols-2 gap-3 pt-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              className="py-3.5 glass text-white rounded-xl font-semibold border border-white/20">
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold shadow-lg shadow-purple-500/30">
              Save Changes
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// Module-level components (avoid re-creation on re-render)
function StudentFormField({
  label, value, onChange, placeholder, type = "text", error, required = false
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder: string; type?: string; error?: string; required?: boolean
}) {
  return (
    <div>
      <label className="block text-white/60 mb-1.5 text-xs font-semibold uppercase tracking-widest">
        {label}{required && <span className="text-red-400 ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full px-4 py-3 rounded-xl glass text-white placeholder-white/30 focus:outline-none focus:ring-2 text-sm transition-all ${
          error ? "ring-2 ring-red-500/60" : "focus:ring-purple-400/50"
        }`}
      />
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}

function InfoDetailRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
      <Icon size={14} className="text-white/40 flex-shrink-0" />
      <span className="text-white/50 text-xs flex-shrink-0 w-24">{label}</span>
      <span className="text-white text-sm font-medium flex-1 text-right truncate">{value}</span>
    </div>
  );
}

function DeleteConfirmModal({ studentName, onConfirm, onCancel }: {
  studentName: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4"
      onClick={onCancel}>
      <motion.div initial={{ scale: 0.85, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.85, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="glass-strong rounded-3xl p-8 w-full max-w-sm relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}>
        <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 via-transparent to-orange-500/10 pointer-events-none rounded-3xl" />
        <div className="relative z-10 text-center">
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: "spring", damping: 15 }}
            className="w-16 h-16 mx-auto mb-5 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center">
            <AlertTriangle className="text-white" size={32} />
          </motion.div>
          <h2 className="text-xl font-bold text-white mb-2">Delete Student?</h2>
          <p className="text-white/60 text-sm mb-2">Are you sure you want to delete</p>
          <p className="text-white font-semibold mb-6">{studentName}?</p>
          <div className="grid grid-cols-2 gap-3">
            <motion.button whileTap={{ scale: 0.96 }} onClick={onCancel}
              className="py-3.5 glass text-white rounded-2xl font-semibold border border-white/20">
              Cancel
            </motion.button>
            <motion.button whileTap={{ scale: 0.96 }} onClick={() => { haptics.medium(); onConfirm(); }}
              className="py-3.5 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-2xl font-semibold">
              Delete
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl">
      <span className="text-white/60 text-sm">{label}</span>
      <span className="text-white font-medium text-sm">{value}</span>
    </div>
  );
}
