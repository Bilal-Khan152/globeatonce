import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Phase = "entry" | "loading" | "results" | "saved";

export interface PlaceState {
  phase: Phase;
  label: string;
  countryCode: string;
  countryName: string;
  cityName: string;
  tz: string;
  workStart: number;
  workEnd: number;
}

const initialState: PlaceState = {
  phase: "entry",
  label: "",
  countryCode: "",
  countryName: "",
  cityName: "",
  tz: "",
  workStart: 9,
  workEnd: 17,
};

const placeSlice = createSlice({
  name: "place",
  initialState,
  reducers: {
    setPlace(state, action: PayloadAction<Omit<PlaceState, "phase">>) {
      Object.assign(state, action.payload);
      state.phase = "loading";
    },
    showResults(state) {
      state.phase = "results";
    },
    backToEntry(state) {
      state.phase = "entry";
    },
    showSaved(state) {
      state.phase = "saved";
    },
    setWorkHours(state, action: PayloadAction<{ start: number; end: number }>) {
      state.workStart = action.payload.start;
      state.workEnd = action.payload.end;
    },
  },
});

export const { setPlace, showResults, backToEntry, showSaved, setWorkHours } =
  placeSlice.actions;

// ---- user preferences -------------------------------------------------
// The 12h/24h clock choice. Default 24h; persisted in localStorage so the
// choice survives reloads (no wider persistence layer exists in this app,
// so this one key is handled here, in the slice that owns it).

export type HourCycle = "h12" | "h23";

export interface PrefsState {
  hourCycle: HourCycle;
}

const HOUR_CYCLE_KEY = "globeatonce:hourCycle";

function loadHourCycle(): HourCycle {
  if (typeof window === "undefined") return "h23";
  try {
    return window.localStorage.getItem(HOUR_CYCLE_KEY) === "h12" ? "h12" : "h23";
  } catch {
    return "h23";
  }
}

const prefsSlice = createSlice({
  name: "prefs",
  initialState: { hourCycle: loadHourCycle() } as PrefsState,
  reducers: {
    setHourCycle(state, action: PayloadAction<HourCycle>) {
      state.hourCycle = action.payload;
      try {
        window.localStorage.setItem(HOUR_CYCLE_KEY, action.payload);
      } catch {
        // Storage unavailable (private mode etc.) — the choice still
        // applies for this session.
      }
    },
  },
});

export const { setHourCycle } = prefsSlice.actions;

export const store = configureStore({
  reducer: { place: placeSlice.reducer, prefs: prefsSlice.reducer },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
