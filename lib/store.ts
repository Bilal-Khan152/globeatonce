import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  YourPlace,
  deriveBrowserYourPlace,
  loadManualYourPlace,
  persistManualYourPlace,
} from "./pro";

export type Phase = "entry" | "loading" | "results" | "saved";

export interface PlaceState {
  phase: Phase;
  // Where Saved places was opened from, so its back button returns
  // there (the results page with its state intact, or the entry form)
  // instead of always dumping the user on the entry form.
  returnTo: "entry" | "results";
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
  returnTo: "entry",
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
    setPlace(
      state,
      action: PayloadAction<Omit<PlaceState, "phase" | "returnTo">>,
    ) {
      Object.assign(state, action.payload);
      state.phase = "loading";
    },
    showResults(state) {
      state.phase = "results";
    },
    backToEntry(state) {
      state.phase = "entry";
      state.returnTo = "entry";
    },
    showSaved(state) {
      // Remember the screen we came from. Re-tapping Saved places while
      // already there (or during the loader) keeps the earlier origin.
      if (state.phase === "results") state.returnTo = "results";
      else if (state.phase === "entry") state.returnTo = "entry";
      state.phase = "saved";
    },
    backFromSaved(state) {
      state.phase =
        state.returnTo === "results" && state.cityName ? "results" : "entry";
    },
    setWorkHours(state, action: PayloadAction<{ start: number; end: number }>) {
      state.workStart = action.payload.start;
      state.workEnd = action.payload.end;
    },
  },
});

export const {
  setPlace,
  showResults,
  backToEntry,
  showSaved,
  backFromSaved,
  setWorkHours,
} = placeSlice.actions;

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


// ---- your place ------------------------------------------------------
// The visitor's own side of the comparison. Default: derived from the
// browser zone. A manual choice persists in localStorage and wins on
// reload. A share link may carry the sender's your-place — that applies
// for the session only and never overwrites the saved manual choice.

export type YourPlaceSource = "browser" | "manual" | "session";

export interface YourPlaceState {
  place: YourPlace | null;
  source: YourPlaceSource | null;
  browserTz: string;
  browserPlace: YourPlace | null;
  ready: boolean;
}

const yourPlaceInitial: YourPlaceState = {
  place: null,
  source: null,
  browserTz: "",
  browserPlace: null,
  ready: false,
};

const yourPlaceSlice = createSlice({
  name: "yourPlace",
  initialState: yourPlaceInitial,
  reducers: {
    initYourPlace(state) {
      if (state.ready || typeof window === "undefined") return;
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const browserPlace = deriveBrowserYourPlace(browserTz);
      const manual = loadManualYourPlace();
      state.browserTz = browserTz;
      state.browserPlace = browserPlace;
      state.place = manual ?? browserPlace;
      state.source = manual ? "manual" : browserPlace ? "browser" : null;
      state.ready = true;
    },
    setManualYourPlace(state, action: PayloadAction<YourPlace>) {
      state.place = action.payload;
      state.source = "manual";
      persistManualYourPlace(action.payload);
    },
    setSessionYourPlace(state, action: PayloadAction<YourPlace>) {
      state.place = action.payload;
      state.source = "session";
    },
    resetYourPlace(state) {
      // From a share link's session place, go back to the receiver's own
      // saved choice if there is one; otherwise back to the browser.
      if (state.source === "session") {
        const manual = loadManualYourPlace();
        if (manual) {
          state.place = manual;
          state.source = "manual";
          return;
        }
      }
      persistManualYourPlace(null);
      state.place = state.browserPlace;
      state.source = state.browserPlace ? "browser" : null;
    },
  },
});

export const {
  initYourPlace,
  setManualYourPlace,
  setSessionYourPlace,
  resetYourPlace,
} = yourPlaceSlice.actions;

export const store = configureStore({
  reducer: {
    place: placeSlice.reducer,
    prefs: prefsSlice.reducer,
    yourPlace: yourPlaceSlice.reducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
