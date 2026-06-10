import { create } from "zustand";
import type { PredictionMode } from "@/lib/supabase/types";

/**
 * Remembers the user's preferred prediction mode for this session, so the sheet
 * opens in the mode they last used (spec §10.7). In-memory only — resets on reload.
 */
interface PredictionPrefsState {
  preferredMode: PredictionMode;
  setPreferredMode: (mode: PredictionMode) => void;
}

export const usePredictionPrefs = create<PredictionPrefsState>((set) => ({
  preferredMode: "quick",
  setPreferredMode: (preferredMode) => set({ preferredMode }),
}));
