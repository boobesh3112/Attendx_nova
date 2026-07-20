/**
 * Splash — orchestrates the three-track pre-auth experience
 *
 * Track 1  CinematicIntro  "Step Into ATTENDX" (3–5 s, auto)
 * Track 2  ClassRepSplash  Old logo spinner → user taps "Get Started →"
 * Track 3  (lives in Login.tsx post-auth)  IntroExperience "Let's Begin"
 *
 * Authenticated users bypass all three and jump straight to the app.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { CinematicIntro } from "../components/CinematicIntro";
import { ClassRepSplash } from "../components/ClassRepSplash";

type Stage = "checking" | "track1" | "track2";

export function Splash() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<Stage>("checking");

  useEffect(() => {
    const isAuthenticated = localStorage.getItem("session");
    const hasCompletedSetup = localStorage.getItem("setupComplete");

    if (isAuthenticated) {
      // Returning authenticated users skip all tracks
      navigate(hasCompletedSetup ? "/app" : "/signup", { replace: true });
    } else {
      setStage("track1");
    }
  }, [navigate]);

  if (stage === "track1") {
    return <CinematicIntro onComplete={() => setStage("track2")} />;
  }

  if (stage === "track2") {
    return <ClassRepSplash onGetStarted={() => navigate("/login")} />;
  }

  // Invisible frame while auth check runs (< 1 frame visible)
  return <div className="fixed inset-0 bg-black" />;
}
