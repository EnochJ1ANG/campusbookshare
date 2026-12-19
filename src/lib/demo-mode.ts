import fs from "node:fs";
import path from "node:path";

/**
 * Central server-side Demo Mode gate.
 * Enabled when `DEMO_MODE.flag` exists in the project root OR `DEMO_MODE === "true"` in env.
 * Removing/moving `DEMO_MODE.flag` cleanly switches the app to pure Production mode.
 */
export function isDemoModeEnabled(): boolean {
  return (
    fs.existsSync(path.join(process.cwd(), "DEMO_MODE.flag")) ||
    process.env.DEMO_MODE === "true"
  );
}
