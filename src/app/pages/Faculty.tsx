import { useState, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, Plus, User, Phone, Mail, BookOpen, Building2,
  Edit3, Trash2, X, Check, Camera, ChevronDown, LayoutGrid,
  LayoutList, Filter, SlidersHorizontal, Star, AlertTriangle,
  GraduationCap, Badge, Clock, ToggleLeft, ToggleRight,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "../components/Modal";
import { EmptyState } from "../components/EmptyState";
import { AnimatedIcon } from "../components/AnimatedIcon";
import { sounds } from "../utils/sounds";
import { haptics } from "../utils/haptics";
import {
  facultyStorage,
  useFaculty,
  type Faculty,
  type FacultyInput,
} from "../utils/facultyStorage";
import { format } from "date-fns";
import { favorites, useFavorites } from "../utils/favorites";
import { activityLog } from "../utils/activityLog";

// ─── Constants ────────────────────────────────────────────────────────────────

const DESIGNATIONS = [
  "Assistant Professor",
  "Associate Professor",
  "Professor",
  "Lecturer",
  "Senior Lecturer",
  "HOD",
  "Dean",
  "Visiting Faculty",
];

const TITLES = ["Sir", "Mam", "Dr.", "Prof."] as const;
const GENDERS = ["Male", "Female", "Other"] as const;
const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Mechanical",
  "Civil",
  "Electrical",
  "Mathematics",
  "Physics",
  "Chemistry",
  "English",
];

// ─── Avatar ───────────────────────────────────────────────────────────────────

function FacultyAvatar({
  faculty,
  size = 48,
  className = "",
}: {
  faculty: Faculty;
  size?: number;
  className?: string;
}) {
  const initials = faculty.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const gradient =
    faculty.gender === "Female"
      ? "from-pink-500 to-rose-500"
      : faculty.gender === "Other"
      ? "from-teal-500 to-cyan-500"
      : "from-violet-500 to-purple-600";

  if (faculty.profilePhoto) {
    return (
      <img
        src={faculty.profilePhoto}
        alt={faculty.name}
        className={`rounded-2xl object-cover ring-2 ring-white/20 flex-shrink-0 ${className}`}
        style={{ width: size, height: size }}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center text-white font-bold flex-shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
}

// ─── Faculty Card (Grid view) ─────────────────────────────────────────────────

function FacultyCard({
  faculty,
  onEdit,
  onDelete,
  onView,
  onToggle,
  onStar,
  isStarred,
  index,
}: {
  faculty: Faculty;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  onToggle: () => void;
  onStar: () => void;
  isStarred: boolean;
  index: number;
}) {
  const isInactive = faculty.status === "Inactive";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      layout
      className={`glass-strong rounded-3xl p-5 cursor-pointer group relative overflow-hidden transition-all ${
        isInactive ? "opacity-60" : ""
      }`}
      onClick={onView}
      whileHover={{ y: -3, scale: 1.01 }}
    >
      {/* Gradient accent */}
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-3xl"
        style={{
          background:
            "linear-gradient(135deg, rgba(167,139,250,0.06) 0%, rgba(244,114,182,0.04) 100%)",
        }}
      />

      {/* Status badge + star */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        <motion.button
          whileTap={{ scale: 0.75 }}
          onClick={(e) => { e.stopPropagation(); onStar(); }}
          className="p-1 rounded-lg hover:bg-white/10 transition-colors"
        >
          <Star size={13} className={isStarred ? "text-yellow-400 fill-yellow-400" : "text-white/25"} />
        </motion.button>
        <span
          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
            isInactive
              ? "bg-red-500/20 text-red-400"
              : "bg-emerald-500/20 text-emerald-400"
          }`}
        >
          {faculty.status}
        </span>
      </div>

      {/* Avatar + name */}
      <div className="flex flex-col items-center text-center mb-4">
        <FacultyAvatar faculty={faculty} size={72} className="mb-3 shadow-lg" />
        <h3 className="text-white font-bold text-sm leading-tight line-clamp-1">
          {faculty.title} {faculty.name}
        </h3>
        <p className="text-white/50 text-xs mt-0.5 line-clamp-1">{faculty.designation}</p>
      </div>

      {/* Department + subjects */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2">
          <Building2 size={12} className="text-purple-400 flex-shrink-0" />
          <span className="text-white/60 text-xs truncate">{faculty.department}</span>
        </div>
        {faculty.subjects.length > 0 && (
          <div className="flex items-center gap-2">
            <BookOpen size={12} className="text-pink-400 flex-shrink-0" />
            <span className="text-white/60 text-xs truncate">
              {faculty.subjects.slice(0, 2).join(", ")}
              {faculty.subjects.length > 2 && ` +${faculty.subjects.length - 2}`}
            </span>
          </div>
        )}
        {faculty.isClassAdvisor && (
          <div className="flex items-center gap-2">
            <Star size={12} className="text-amber-400 flex-shrink-0" />
            <span className="text-amber-400/80 text-xs">Class Advisor</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div
        className="flex gap-2 mt-3 pt-3 border-t border-white/8"
        onClick={(e) => e.stopPropagation()}
      >
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onEdit}
          className="flex-1 py-2 glass rounded-xl text-white/60 hover:text-white text-xs flex items-center justify-center gap-1.5 hover:bg-white/10 transition-all"
        >
          <Edit3 size={12} /> Edit
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onToggle}
          className="flex-1 py-2 glass rounded-xl text-white/60 hover:text-white text-xs flex items-center justify-center gap-1.5 hover:bg-white/10 transition-all"
        >
          {isInactive ? <ToggleLeft size={12} /> : <ToggleRight size={12} />}
          {isInactive ? "Enable" : "Disable"}
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onDelete}
          className="py-2 px-3 glass rounded-xl text-red-400 hover:bg-red-500/15 transition-all"
        >
          <Trash2 size={12} />
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─── Faculty Row (List view) ──────────────────────────────────────────────────

function FacultyRow({
  faculty,
  onEdit,
  onDelete,
  onView,
  onToggle,
  onStar,
  isStarred,
  index,
}: {
  faculty: Faculty;
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  onToggle: () => void;
  onStar: () => void;
  isStarred: boolean;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ delay: index * 0.03 }}
      layout
      className={`glass-strong rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:bg-white/5 transition-all group ${
        faculty.status === "Inactive" ? "opacity-60" : ""
      }`}
      onClick={onView}
    >
      <FacultyAvatar faculty={faculty} size={48} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-white font-semibold text-sm truncate">
            {faculty.title} {faculty.name}
          </h3>
          {faculty.isClassAdvisor && (
            <Star size={11} className="text-amber-400 flex-shrink-0" />
          )}
        </div>
        <p className="text-white/50 text-xs truncate">
          {faculty.designation} · {faculty.department}
        </p>
        {faculty.subjects.length > 0 && (
          <p className="text-purple-400/70 text-xs truncate mt-0.5">
            {faculty.subjects.slice(0, 3).join(" · ")}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <motion.button whileTap={{ scale: 0.75 }} onClick={onStar} className="glass p-2 rounded-xl hover:bg-white/10">
          <Star size={14} className={isStarred ? "text-yellow-400 fill-yellow-400" : "text-white/25"} />
        </motion.button>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
            faculty.status === "Active"
              ? "bg-emerald-500/20 text-emerald-400"
              : "bg-red-500/20 text-red-400"
          }`}
        >
          {faculty.status}
        </span>
        <motion.button whileTap={{ scale: 0.9 }} onClick={onEdit} className="glass p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10">
          <Edit3 size={14} />
        </motion.button>
        <motion.button whileTap={{ scale: 0.9 }} onClick={onDelete} className="glass p-2 rounded-xl text-red-400 hover:bg-red-500/15">
          <Trash2 size={14} />
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─── Faculty Form ─────────────────────────────────────────────────────────────

const EMPTY_FORM: FacultyInput = {
  name: "",
  gender: "Male",
  title: "Sir",
  department: "",
  designation: "",
  profilePhoto: undefined,
  phone: "",
  email: "",
  staffCode: "",
  subjects: [],
  isClassAdvisor: false,
  assignedClasses: [],
  notes: "",
  status: "Active",
};

function FacultyForm({
  initial,
  onSave,
  onClose,
  isEdit,
}: {
  initial: FacultyInput;
  onSave: (data: FacultyInput) => void;
  onClose: () => void;
  isEdit: boolean;
}) {
  const [form, setForm] = useState<FacultyInput>(initial);
  const [subjectInput, setSubjectInput] = useState("");
  const [classInput, setClassInput] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const photoRef = useRef<HTMLInputElement>(null);

  const set = useCallback(<K extends keyof FacultyInput>(key: K, value: FacultyInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => { const e = { ...prev }; delete e[key as string]; return e; });
  }, []);

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.department.trim()) e.department = "Department is required";
    if (!form.designation.trim()) e.designation = "Designation is required";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = "Invalid email";
    if (form.phone && !/^\d{10}$/.test(form.phone.replace(/\D/g, "")))
      e.phone = "Enter 10-digit phone";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error("Photo must be under 2 MB"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => set("profilePhoto", ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const addSubject = () => {
    const s = subjectInput.trim();
    if (!s) return;
    if (!form.subjects.includes(s)) set("subjects", [...form.subjects, s]);
    setSubjectInput("");
  };

  const addClass = () => {
    const c = classInput.trim();
    if (!c) return;
    if (!form.assignedClasses.includes(c)) set("assignedClasses", [...form.assignedClasses, c]);
    setClassInput("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) { haptics.error(); sounds.playError(); return; }
    onSave(form);
  };

  // NOTE: Field intentionally inlined below — do not extract as a sub-component
  // (defining components inside render causes input unmount on every keystroke)

  const inputCls = "w-full px-3 py-2.5 rounded-xl glass text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50 placeholder-white/30";
  const selectCls = "w-full px-3 py-2.5 rounded-xl glass text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50 bg-transparent";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Photo */}
      <div className="flex flex-col items-center gap-2 pb-2">
        <div className="relative cursor-pointer" onClick={() => photoRef.current?.click()}>
          {form.profilePhoto ? (
            <img src={form.profilePhoto} className="w-20 h-20 rounded-2xl object-cover ring-2 ring-purple-400/40" />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
              {form.name ? form.name[0].toUpperCase() : <Camera size={28} />}
            </div>
          )}
          <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-purple-600 rounded-full flex items-center justify-center">
            <Camera size={14} className="text-white" />
          </div>
          <input ref={photoRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
        </div>
        <p className="text-white/40 text-xs">Tap to upload photo</p>
      </div>

      {/* Row: Title + Name */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Title</label>
          <select value={form.title} onChange={(e) => set("title", e.target.value as Faculty["title"])} className={selectCls}>
            {TITLES.map((t) => <option key={t} value={t} className="bg-gray-900">{t}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Full Name *</label>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls} placeholder="Faculty full name" />
          </div>
        </div>
      </div>

      {/* Row: Gender + Status */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Gender</label>
          <select value={form.gender} onChange={(e) => set("gender", e.target.value as Faculty["gender"])} className={selectCls}>
            {GENDERS.map((g) => <option key={g} value={g} className="bg-gray-900">{g}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Status</label>
          <select value={form.status} onChange={(e) => set("status", e.target.value as Faculty["status"])} className={selectCls}>
            <option value="Active" className="bg-gray-900">Active</option>
            <option value="Inactive" className="bg-gray-900">Inactive</option>
          </select>
        </div>
      </div>

      {/* Department */}
      <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Department *</label>
        <input list="dept-list" value={form.department} onChange={(e) => set("department", e.target.value)} className={inputCls} placeholder="e.g. Computer Science" />
        <datalist id="dept-list">{DEPARTMENTS.map((d) => <option key={d} value={d} />)}</datalist>
      </div>

      {/* Designation */}
      <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Designation *</label>
        <input list="desig-list" value={form.designation} onChange={(e) => set("designation", e.target.value)} className={inputCls} placeholder="e.g. Assistant Professor" />
        <datalist id="desig-list">{DESIGNATIONS.map((d) => <option key={d} value={d} />)}</datalist>
      </div>

      {/* Contact */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Phone</label>
          <input value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls} placeholder="10-digit number" type="tel" />
        </div>
        <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Staff Code</label>
          <input value={form.staffCode} onChange={(e) => set("staffCode", e.target.value)} className={inputCls} placeholder="e.g. CS001" />
        </div>
      </div>

      <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Email</label>
        <input value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls} placeholder="faculty@college.edu" type="email" />
      </div>

      {/* Subjects */}
      <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Subjects Handled</label>
        <div className="flex gap-2 mb-2">
          <input value={subjectInput} onChange={(e) => setSubjectInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSubject())}
            className={`${inputCls} flex-1`} placeholder="Type subject & press Enter" />
          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={addSubject}
            className="px-3 bg-purple-600 text-white rounded-xl text-sm">
            <Plus size={16} />
          </motion.button>
        </div>
        {form.subjects.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {form.subjects.map((s) => (
              <span key={s} className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-lg">
                {s}
                <button type="button" onClick={() => set("subjects", form.subjects.filter((x) => x !== s))} className="hover:text-red-400">
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Assigned Classes */}
      <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Assigned Classes</label>
        <div className="flex gap-2 mb-2">
          <input value={classInput} onChange={(e) => setClassInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addClass())}
            className={`${inputCls} flex-1`} placeholder="e.g. CS-A & press Enter" />
          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={addClass}
            className="px-3 bg-pink-600 text-white rounded-xl text-sm">
            <Plus size={16} />
          </motion.button>
        </div>
        {form.assignedClasses.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {form.assignedClasses.map((c) => (
              <span key={c} className="flex items-center gap-1 px-2 py-1 bg-pink-500/20 text-pink-300 text-xs rounded-lg">
                {c}
                <button type="button" onClick={() => set("assignedClasses", form.assignedClasses.filter((x) => x !== c))}>
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Class Advisor toggle */}
      <div className="flex items-center justify-between py-3 px-4 glass rounded-xl">
        <div className="flex items-center gap-2">
          <Star size={15} className="text-amber-400" />
          <span className="text-white/80 text-sm">Class Advisor</span>
        </div>
        <motion.button type="button" whileTap={{ scale: 0.9 }}
          onClick={() => set("isClassAdvisor", !form.isClassAdvisor)}
          className={`w-12 h-6 rounded-full transition-colors ${form.isClassAdvisor ? "bg-amber-500" : "bg-white/20"}`}
        >
          <motion.div className="w-5 h-5 bg-white rounded-full shadow-sm mx-0.5"
            animate={{ x: form.isClassAdvisor ? 24 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
        </motion.button>
      </div>

      {/* Notes */}
      <div>
          <label className="block text-white/60 text-xs font-semibold uppercase tracking-widest mb-1.5">Notes (Optional)</label>
        <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)}
          className={`${inputCls} resize-none`} rows={2} placeholder="Any additional notes..." />
      </div>

      {/* Submit */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onClose}
          className="py-3.5 glass text-white rounded-2xl font-semibold border border-white/20">
          Cancel
        </motion.button>
        <motion.button type="submit" whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.02 }}
          className="py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-semibold shadow-lg shadow-purple-500/30">
          {isEdit ? "Save Changes" : "Add Faculty"}
        </motion.button>
      </div>
    </form>
  );
}

// ─── Faculty Profile Modal ────────────────────────────────────────────────────

function FacultyProfileModal({
  faculty,
  onClose,
  onEdit,
  onDelete,
}: {
  faculty: Faculty;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <Modal onClose={onClose} maxWidth="max-w-lg" zIndex={200} title="">
      {/* Header banner */}
      <div className="relative -mx-6 -mt-6 mb-5 h-28 rounded-t-3xl overflow-hidden"
        style={{ background: "linear-gradient(135deg,rgba(167,139,250,0.35),rgba(244,114,182,0.25))" }}>
        <div className="absolute inset-0 backdrop-blur-sm" />
        <div className="absolute bottom-0 left-6 translate-y-1/2">
          <FacultyAvatar faculty={faculty} size={72} className="ring-4 ring-white/20 shadow-2xl" />
        </div>
        <div className="absolute top-3 right-4 flex gap-2">
          <motion.button whileTap={{ scale: 0.9 }} onClick={onEdit}
            className="glass px-3 py-1.5 rounded-xl text-white text-xs flex items-center gap-1">
            <Edit3 size={12} /> Edit
          </motion.button>
          <motion.button whileTap={{ scale: 0.9 }} onClick={onDelete}
            className="glass px-3 py-1.5 rounded-xl text-red-400 text-xs flex items-center gap-1">
            <Trash2 size={12} /> Delete
          </motion.button>
        </div>
      </div>

      {/* Info */}
      <div className="mt-10 space-y-4">
        <div>
          <h2 className="text-white font-bold text-xl">{faculty.title} {faculty.name}</h2>
          <p className="text-white/50 text-sm">{faculty.designation} · {faculty.department}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
              faculty.status === "Active" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
            }`}>{faculty.status}</span>
            {faculty.isClassAdvisor && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-amber-500/20 text-amber-400 flex items-center gap-1">
                <Star size={10} /> Class Advisor
              </span>
            )}
          </div>
        </div>

        {/* Contact */}
        <div className="grid grid-cols-1 gap-2">
          {faculty.phone && (
            <a href={`tel:${faculty.phone}`} className="flex items-center gap-3 glass rounded-xl px-4 py-2.5 hover:bg-white/10 transition-all">
              <Phone size={15} className="text-green-400" />
              <span className="text-white/80 text-sm">{faculty.phone}</span>
            </a>
          )}
          {faculty.email && (
            <a href={`mailto:${faculty.email}`} className="flex items-center gap-3 glass rounded-xl px-4 py-2.5 hover:bg-white/10 transition-all">
              <Mail size={15} className="text-blue-400" />
              <span className="text-white/80 text-sm truncate">{faculty.email}</span>
            </a>
          )}
          {faculty.staffCode && (
            <div className="flex items-center gap-3 glass rounded-xl px-4 py-2.5">
              <Badge size={15} className="text-purple-400" />
              <span className="text-white/80 text-sm">Staff Code: {faculty.staffCode}</span>
            </div>
          )}
        </div>

        {/* Subjects */}
        {faculty.subjects.length > 0 && (
          <div>
            <p className="text-white/40 text-xs uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <BookOpen size={11} /> Subjects
            </p>
            <div className="flex flex-wrap gap-1.5">
              {faculty.subjects.map((s) => (
                <span key={s} className="px-2.5 py-1 bg-purple-500/20 text-purple-300 text-xs rounded-lg font-medium">
                  {s}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Assigned classes */}
        {faculty.assignedClasses.length > 0 && (
          <div>
            <p className="text-white/40 text-xs uppercase tracking-widest mb-2 flex items-center gap-1.5">
              <GraduationCap size={11} /> Assigned Classes
            </p>
            <div className="flex flex-wrap gap-1.5">
              {faculty.assignedClasses.map((c) => (
                <span key={c} className="px-2.5 py-1 bg-pink-500/20 text-pink-300 text-xs rounded-lg font-medium">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {faculty.notes && (
          <div className="glass rounded-xl px-4 py-3">
            <p className="text-white/40 text-xs mb-1">Notes</p>
            <p className="text-white/70 text-sm leading-relaxed">{faculty.notes}</p>
          </div>
        )}

        {/* Meta */}
        <div className="flex justify-between text-xs text-white/30 pt-2 border-t border-white/8">
          <span className="flex items-center gap-1"><Clock size={10} /> Added {format(new Date(faculty.dateAdded), "dd MMM yyyy")}</span>
          <span>Updated {format(new Date(faculty.lastUpdated), "dd MMM yyyy")}</span>
        </div>
      </div>
    </Modal>
  );
}

// ─── Delete Confirmation ──────────────────────────────────────────────────────

function DeleteConfirm({
  name,
  onConfirm,
  onCancel,
}: {
  name: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal onClose={onCancel} maxWidth="max-w-sm" showCloseButton={false} zIndex={220}>
      <div className="text-center space-y-4">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
          transition={{ type: "spring", damping: 14 }}
          className="w-16 h-16 mx-auto bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center">
          <AlertTriangle size={30} className="text-white" />
        </motion.div>
        <div>
          <h3 className="text-white font-bold text-lg">Remove Faculty?</h3>
          <p className="text-white/60 text-sm mt-1">
            Remove <span className="text-white font-medium">{name}</span> from the faculty list?
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <motion.button whileTap={{ scale: 0.96 }} onClick={onCancel}
            className="py-3 glass text-white rounded-2xl font-semibold border border-white/20">
            Cancel
          </motion.button>
          <motion.button whileTap={{ scale: 0.96 }} onClick={onConfirm}
            className="py-3 bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-2xl font-semibold">
            Remove
          </motion.button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Main Faculty Page ────────────────────────────────────────────────────────

export function FacultyPage() {
  const allFaculty = useFaculty();

  // Filters
  const [query, setQuery]         = useState("");
  const [deptFilter, setDept]     = useState("All");
  const [statusFilter, setStatus] = useState("All");
  const [genderFilter, setGender] = useState("All");
  const [sortBy, setSort]         = useState<"name" | "recent">("name");
  const [viewMode, setView]       = useState<"grid" | "list">("grid");
  const [showFilters, setFilters] = useState(false);
  const [favFilter, setFavFilter] = useState<"all" | "starred">("all");
  const favoritesList = useFavorites();
  const starredFacultyIds = new Set(favoritesList.filter(f => f.type === "faculty" && f.starred).map(f => f.id));

  // Modal state
  const [showAdd, setShowAdd]         = useState(false);
  const [editTarget, setEditTarget]   = useState<Faculty | null>(null);
  const [viewTarget, setViewTarget]   = useState<Faculty | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Faculty | null>(null);

  const addFacultyBtnRef = useRef<HTMLButtonElement>(null);
  const scrollToAndOpen = useCallback(
    (ref: React.RefObject<HTMLElement | null>, openFn: () => void) => {
      ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(openFn, 400);
    },
    []
  );

  // Derived list
  const filtered = useMemo(() => {
    let list = [...allFaculty];
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.department.toLowerCase().includes(q) ||
          f.designation.toLowerCase().includes(q) ||
          f.subjects.some((s) => s.toLowerCase().includes(q)) ||
          f.email?.toLowerCase().includes(q)
      );
    }
    if (deptFilter !== "All") list = list.filter((f) => f.department === deptFilter);
    if (statusFilter !== "All") list = list.filter((f) => f.status === statusFilter);
    if (genderFilter !== "All") list = list.filter((f) => f.gender === genderFilter);
    if (favFilter === "starred") list = list.filter((f) => starredFacultyIds.has(f.id));
    list.sort((a, b) => {
      // Pin starred to top
      const aS = starredFacultyIds.has(a.id) ? 0 : 1;
      const bS = starredFacultyIds.has(b.id) ? 0 : 1;
      if (aS !== bS) return aS - bS;
      return sortBy === "name"
        ? a.name.localeCompare(b.name)
        : new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
    });
    return list;
  }, [allFaculty, query, deptFilter, statusFilter, genderFilter, sortBy, favFilter, starredFacultyIds]);

  const departments = useMemo(
    () => ["All", ...Array.from(new Set(allFaculty.map((f) => f.department))).sort()],
    [allFaculty]
  );

  // Handlers
  const handleAdd = (data: FacultyInput) => {
    try {
      facultyStorage.add(data);
      toast.success(`${data.name} added to faculty!`);
      sounds.playSuccess(); haptics.success();
      activityLog.add("faculty_added", data.name);
      setShowAdd(false);
    } catch (e: any) {
      toast.error(e.message); haptics.error();
    }
  };

  const handleEdit = (data: FacultyInput) => {
    if (!editTarget) return;
    try {
      facultyStorage.update(editTarget.id, data);
      toast.success("Faculty updated successfully");
      sounds.playSuccess(); haptics.success();
      setEditTarget(null);
      setViewTarget(null);
    } catch (e: any) {
      toast.error(e.message); haptics.error();
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    facultyStorage.delete(deleteTarget.id);
    toast.success(`${deleteTarget.name} removed`);
    sounds.playClick(); haptics.medium();
    setDeleteTarget(null);
    setViewTarget(null);
  };

  const handleToggle = (f: Faculty) => {
    facultyStorage.toggleStatus(f.id);
    toast.success(`${f.name} marked as ${f.status === "Active" ? "Inactive" : "Active"}`);
    sounds.playToggle(); haptics.light();
  };

  const Chip = ({
    label,
    active,
    onClick,
  }: {
    label: string;
    active: boolean;
    onClick: () => void;
  }) => (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
        active
          ? "bg-purple-500/30 text-purple-300 border border-purple-500/40"
          : "glass text-white/50 hover:text-white/80"
      }`}
    >
      {label}
    </motion.button>
  );

  const activeFilters =
    (deptFilter !== "All" ? 1 : 0) + (statusFilter !== "All" ? 1 : 0) + (genderFilter !== "All" ? 1 : 0);

  return (
    <div className="min-h-screen p-4 pb-28 space-y-5">
      {/* ── Header ── */}
      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Faculty</h1>
          <p className="text-white/40 text-sm mt-0.5">
            {facultyStorage.countActive()} active · {facultyStorage.count()} total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button whileTap={{ scale: 0.9 }}
            onClick={() => setView(viewMode === "grid" ? "list" : "grid")}
            className="glass p-2.5 rounded-xl text-white/60 hover:text-white">
            {viewMode === "grid" ? <LayoutList size={18} /> : <LayoutGrid size={18} />}
          </motion.button>
          <motion.button whileTap={{ scale: 0.9 }}
            onClick={() => { setFilters(!showFilters); sounds.playClick(); }}
            className={`glass p-2.5 rounded-xl relative ${showFilters ? "text-purple-400" : "text-white/60 hover:text-white"}`}>
            <SlidersHorizontal size={18} />
            {activeFilters > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full text-white text-[9px] flex items-center justify-center font-bold">
                {activeFilters}
              </span>
            )}
          </motion.button>
        </div>
      </motion.div>

      {/* ── Search ── */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }}
        className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, department, subject…"
          className="w-full pl-10 pr-4 py-3 rounded-2xl glass text-white text-sm placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/40"
        />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
            <X size={14} />
          </button>
        )}
      </motion.div>

      {/* ── Filter chips ── */}
      <AnimatePresence>
        {showFilters && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }} className="space-y-3 overflow-hidden">
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Favorites</p>
              <div className="flex gap-2">
                <Chip label="All" active={favFilter === "all"} onClick={() => setFavFilter("all")} />
                <Chip label="⭐ Starred" active={favFilter === "starred"} onClick={() => setFavFilter("starred")} />
              </div>
            </div>
            <div>
              <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Department</p>
              <div className="flex gap-2 flex-wrap">
                {departments.map((d) => (
                  <Chip key={d} label={d} active={deptFilter === d} onClick={() => setDept(d)} />
                ))}
              </div>
            </div>
            <div className="flex gap-6">
              <div>
                <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Status</p>
                <div className="flex gap-2">
                  {["All", "Active", "Inactive"].map((s) => (
                    <Chip key={s} label={s} active={statusFilter === s} onClick={() => setStatus(s)} />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Gender</p>
                <div className="flex gap-2">
                  {["All", "Male", "Female", "Other"].map((g) => (
                    <Chip key={g} label={g} active={genderFilter === g} onClick={() => setGender(g)} />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-white/40 text-xs uppercase tracking-widest mb-2">Sort</p>
                <div className="flex gap-2">
                  <Chip label="A–Z" active={sortBy === "name"} onClick={() => setSort("name")} />
                  <Chip label="Recent" active={sortBy === "recent"} onClick={() => setSort("recent")} />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Results count ── */}
      {query || activeFilters > 0 ? (
        <p className="text-white/40 text-xs">{filtered.length} result{filtered.length !== 1 ? "s" : ""}</p>
      ) : null}

      {/* ── Grid / List ── */}
      <AnimatePresence mode="wait">
        {filtered.length === 0 ? (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <EmptyState
              icon={User}
              title={allFaculty.length === 0 ? "No Faculty Yet" : "No Results"}
              description={
                allFaculty.length === 0
                  ? "Add your first faculty member to get started."
                  : "Try adjusting your search or filters."
              }
              action={
                allFaculty.length === 0
                  ? { label: "Add Faculty", onClick: () => setShowAdd(true) }
                  : undefined
              }
            />
          </motion.div>
        ) : viewMode === "grid" ? (
          <motion.div key="grid" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <AnimatePresence>
              {filtered.map((f, i) => (
                <FacultyCard
                  key={f.id}
                  faculty={f}
                  index={i}
                  onView={() => setViewTarget(f)}
                  onEdit={() => { setEditTarget(f); setViewTarget(null); }}
                  onDelete={() => setDeleteTarget(f)}
                  onToggle={() => handleToggle(f)}
                  isStarred={starredFacultyIds.has(f.id)}
                  onStar={() => {
                    if (starredFacultyIds.has(f.id)) {
                      favorites.remove(f.id, "faculty");
                    } else {
                      favorites.add({ id: f.id, type: "faculty", label: f.name, sublabel: f.department, pinned: false, starred: true });
                    }
                    haptics.light(); sounds.playClick();
                  }}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div key="list" className="space-y-2">
            <AnimatePresence>
              {filtered.map((f, i) => (
                <FacultyRow
                  key={f.id}
                  faculty={f}
                  index={i}
                  onView={() => setViewTarget(f)}
                  onEdit={() => { setEditTarget(f); setViewTarget(null); }}
                  onDelete={() => setDeleteTarget(f)}
                  onToggle={() => handleToggle(f)}
                  isStarred={starredFacultyIds.has(f.id)}
                  onStar={() => {
                    if (starredFacultyIds.has(f.id)) {
                      favorites.remove(f.id, "faculty");
                    } else {
                      favorites.add({ id: f.id, type: "faculty", label: f.name, sublabel: f.department, pinned: false, starred: true });
                    }
                    haptics.light(); sounds.playClick();
                  }}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── FAB — Add Faculty ── */}
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        ref={addFacultyBtnRef}
        onClick={() => { sounds.playClick(); haptics.light(); scrollToAndOpen(addFacultyBtnRef, () => setShowAdd(true)); }}
        className="fixed bottom-24 right-5 z-30 w-14 h-14 rounded-2xl shadow-2xl shadow-purple-500/40 flex items-center justify-center"
        style={{ background: "linear-gradient(135deg,#a78bfa,#f472b6)" }}
        aria-label="Add faculty"
      >
        <Plus size={24} className="text-white" />
      </motion.button>

      {/* ── Modals ── */}
      <AnimatePresence>
        {showAdd && (
          <Modal key="add" onClose={() => setShowAdd(false)} title="Add Faculty" maxWidth="max-w-lg" zIndex={200}>
            <FacultyForm initial={EMPTY_FORM} onSave={handleAdd} onClose={() => setShowAdd(false)} isEdit={false} />
          </Modal>
        )}
        {editTarget && (
          <Modal key="edit" onClose={() => setEditTarget(null)} title="Edit Faculty" maxWidth="max-w-lg" zIndex={200}>
            <FacultyForm
              initial={{
                name: editTarget.name, gender: editTarget.gender, title: editTarget.title,
                department: editTarget.department, designation: editTarget.designation,
                profilePhoto: editTarget.profilePhoto, phone: editTarget.phone,
                email: editTarget.email, staffCode: editTarget.staffCode,
                subjects: [...editTarget.subjects], isClassAdvisor: editTarget.isClassAdvisor,
                assignedClasses: [...editTarget.assignedClasses], notes: editTarget.notes,
                status: editTarget.status,
              }}
              onSave={handleEdit}
              onClose={() => setEditTarget(null)}
              isEdit
            />
          </Modal>
        )}
        {viewTarget && !editTarget && (
          <FacultyProfileModal
            key="view"
            faculty={viewTarget}
            onClose={() => setViewTarget(null)}
            onEdit={() => { setEditTarget(viewTarget); setViewTarget(null); }}
            onDelete={() => { setDeleteTarget(viewTarget); setViewTarget(null); }}
          />
        )}
        {deleteTarget && (
          <DeleteConfirm
            key="delete"
            name={`${deleteTarget.title} ${deleteTarget.name}`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
