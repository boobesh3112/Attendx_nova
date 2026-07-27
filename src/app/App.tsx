import { useEffect } from "react";
import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Toaster } from "sonner";
import { NetworkStatus } from "./components/NetworkStatus";
import { GlobalBackground } from "./components/GlobalBackground";
import { ClickSpark } from "./components/ClickSpark";
import { SpotlightCursor } from "./components/SpotlightCursor";
import { CustomCursor } from "./components/CustomCursor";
import { TopScrollBar } from "./components/TopScrollBar";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { AppProvider } from "./context/AppContext";
import { PostLoginIntroProvider } from "./context/PostLoginIntroContext";
import { UndoSnackbarProvider } from "./components/UndoSnackbar";
import { seedDemoData } from "./utils/seedData";
import { themeManager } from "./utils/theme";
import { notificationManager } from "./utils/notifications";
import { themeSystem } from "./utils/themeSystem";
import { DevConsole } from "./components/DevConsole";

export default function App() {
  useEffect(() => {
    // Seed demo data on first load
    seedDemoData();

    // Apply saved accent color
    const accentColor = themeManager.getAccentColor();
    themeManager.applyAccentColor(accentColor);

    // Initialize notification manager
    notificationManager.checkScheduledNotifications();

    // Theme system is already initialized by themeSystem.ts
    // Just ensure it's applied
    themeSystem.reapplyTheme();
  }, []);

  return (
    <ErrorBoundary>
    <AppProvider>
    <UndoSnackbarProvider>
    <PostLoginIntroProvider>
      {/* Global background - stays mounted, never recreated */}
      <GlobalBackground />

      {/* Network status indicator */}
      <NetworkStatus />

      {/* Main app router - with proper z-index layering */}
      <div className="relative z-10">
        <RouterProvider router={router} />
      </div>

      {/* Toast notifications */}
      <Toaster
        position="top-center"
        richColors
        toastOptions={{
          duration: 3500,
          style: { backdropFilter: "blur(12px)" },
        }}
      />

      {/* Global click spark effect */}
      <ClickSpark />

      {/* Desktop cursor spotlight glow (HIGH mode only) */}
      <SpotlightCursor />

      {/* Context-aware custom cursor (HIGH mode, non-touch only) */}
      <CustomCursor />

      {/* Top scroll progress bar — 3px gradient line fills as user scrolls */}
      <TopScrollBar />

      {/* Hidden Developer Console — unlock with Ctrl+Shift+D, passcode 12063112 */}
      <DevConsole />
    </PostLoginIntroProvider>
    </UndoSnackbarProvider>
    </AppProvider>
    </ErrorBoundary>
  );
}
