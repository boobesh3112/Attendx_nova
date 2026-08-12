import { toast } from "sonner";

export interface EnvVarStatus {
  name: string;
  scope: "client" | "server";
  defined: boolean;
  required: boolean;
  value: string;
}

export interface SystemHealthReport {
  healthy: boolean;
  missingRequired: string[];
  vars: EnvVarStatus[];
  timestamp: string;
}

let cachedReport: SystemHealthReport | null = null;
let hasToastedWarning = false;

export async function checkEnvironmentHealth(): Promise<SystemHealthReport> {
  const clientVars: EnvVarStatus[] = [
    {
      name: "VITE_FIREBASE_API_KEY",
      scope: "client",
      defined: Boolean(import.meta.env.VITE_FIREBASE_API_KEY?.trim()),
      required: false,
      value: import.meta.env.VITE_FIREBASE_API_KEY || "",
    },
    {
      name: "VITE_FIREBASE_PROJECT_ID",
      scope: "client",
      defined: Boolean(import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim()),
      required: false,
      value: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
    },
    {
      name: "VITE_FIREBASE_AUTH_DOMAIN",
      scope: "client",
      defined: Boolean(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim()),
      required: false,
      value: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
    },
  ];

  let serverVars: EnvVarStatus[] = [];
  let serverHealthy = true;
  let serverMissingRequired: string[] = [];

  try {
    const res = await fetch("/api/system/env-status");
    if (res.ok) {
      const data = await res.json();
      serverHealthy = data.healthy;
      serverMissingRequired = data.missingRequired || [];
      serverVars = (data.serverEnv || []).map((e: any) => ({
        name: e.name,
        scope: "server" as const,
        defined: e.defined,
        required: e.required,
        value: e.value || "",
      }));
    }
  } catch {
    // If backend endpoint is unavailable (e.g. pure static build without proxy)
  }

  const allVars = [...clientVars, ...serverVars];
  const missingRequired = [
    ...clientVars.filter((v) => v.required && !v.defined).map((v) => v.name),
    ...serverMissingRequired,
  ];

  const report: SystemHealthReport = {
    healthy: missingRequired.length === 0,
    missingRequired,
    vars: allVars,
    timestamp: new Date().toISOString(),
  };

  cachedReport = report;

  // Trigger toast warning if missing required variables on first check
  if (!report.healthy && !hasToastedWarning) {
    hasToastedWarning = true;
    toast.warning(`Environment Warning: Missing ${report.missingRequired.join(", ")}`, {
      description: "APIs requiring this key may fail in deployment. Check Vercel project settings.",
      duration: 8000,
      action: {
        label: "Dev Console",
        onClick: () => {
          window.dispatchEvent(new CustomEvent("open-dev-console"));
        },
      },
    });
  }

  return report;
}

export function getCachedEnvReport(): SystemHealthReport | null {
  return cachedReport;
}
