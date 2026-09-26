import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { dataStore, subscribeToDataChanges } from "../lib/dataStore";
import { getCurrentUser, supabase } from "../lib/supabase/client";

interface AppContextType {
  user: any;
  setupData: any;
  students: any[];
  refreshStudents: () => void;
  refreshUser: () => void;
  isLoading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [setupData, setSetupData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const authUser = await getCurrentUser();
      setUser(authUser);
      if (!authUser) {
        setSetupData(null);
        setStudents([]);
        return;
      }
      const [profile, studentRows, attendanceRecords] = await Promise.all([
        dataStore.getUserProfile(authUser.id),
        dataStore.getStudents(),
        dataStore.getAttendance(),
      ]);
      setSetupData(profile?.setup_data || null);
      setStudents(studentRows);
      if (typeof window !== "undefined") {
        localStorage.setItem("students", JSON.stringify(studentRows));
        localStorage.setItem("attendanceRecords", JSON.stringify(attendanceRecords));
        localStorage.setItem("setupData", JSON.stringify(profile?.setup_data || {}));
      }
    } catch (error) {
      console.error("[v0] Error loading Supabase app data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    const { data: listener } = supabase.auth.onAuthStateChange(() => void loadData());
    let channel: any;
    void subscribeToDataChanges(() => void loadData()).then((nextChannel) => { channel = nextChannel; });
    return () => {
      listener.subscription.unsubscribe();
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  const refreshStudents = () => void dataStore.getStudents().then(setStudents).catch((error) => console.error("[v0] Failed to refresh students:", error));
  const refreshUser = () => void loadData();

  return <AppContext.Provider value={{ user, setupData, students, refreshStudents, refreshUser, isLoading }}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
}
