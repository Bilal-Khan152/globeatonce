import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  YourPlace,
  deriveBrowserYourPlace,
  loadManualYourPlace,
  persistManualYourPlace,
} from "./pro";

export type Phase = "entry" | "loading" | "results" | "saved" | "compare";

export interface PlaceInput {
  label: string;
  countryCode: string;
  countryName: string;
  cityName: string;
  tz: string;
  workStart: number;
  workEnd: number;
}

export interface PlaceState extends PlaceInput {
  phase: Phase;
  // Where Saved places was opened from, so its back button returns
  // there (results / comparison with state intact, or the entry form)
  // instead of always dumping the user on the entry form.
  returnTo: "entry" | "results" | "compare";
  /** Places in the current multi-place comparison (empty when single). */
  comparison: PlaceInput[];
  /** Full results were opened from the comparison — back returns there. */
  resultsFromCompare: boolean;
  /** Places to pre-tick in group call (set from the comparison). */
  groupSeed: PlaceInput[];
}

const initialState: PlaceState = {
  phase: "entry",
  returnTo: "entry",
  comparison: [],
  resultsFromCompare: false,
  groupSeed: [],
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
    setPlace(state, action: PayloadAction<PlaceInput>) {
      Object.assign(state, action.payload);
      state.comparison = [];
      state.resultsFromCompare = false;
      state.phase = "loading";
    },
    /** Entry submit: one place keeps today's flow; many open comparison. */
    setPlaces(state, action: PayloadAction<PlaceInput[]>) {
      const places = action.payload;
      if (places.length === 0) return;
      Object.assign(state, places[0]);
      state.comparison = places.length > 1 ? places : [];
      state.resultsFromCompare = false;
      state.phase = "loading";
    },
    showResults(state) {
      state.phase = state.comparison.length > 1 ? "compare" : "results";
    },
    /** Open one comparison card's full page; back returns to comparison. */
    openComparisonPlace(state, action: PayloadAction<PlaceInput>) {
      Object.assign(state, action.payload);
      state.resultsFromCompare = true;
      state.phase = "results";
    },
    backToComparison(state) {
      if (state.comparison.length > 1) {
        state.resultsFromCompare = false;
        state.phase = "compare";
      } else {
        state.phase = "entry";
      }
    },
    /** Comparison → Saved places with these places pre-ticked for group call. */
    openGroupCall(state, action: PayloadAction<PlaceInput[]>) {
      state.groupSeed = action.payload.slice(0, 4);
      state.returnTo = "compare";
      state.phase = "saved";
    },
    clearGroupSeed(state) {
      state.groupSeed = [];
    },
    backToEntry(state) {
      state.phase = "entry";
      state.returnTo = "entry";
      state.comparison = [];
      state.resultsFromCompare = false;
    },
    showSaved(state) {
      // Remember the screen we came from. Re-tapping Saved places while
      // already there (or during the loader) keeps the earlier origin.
      if (state.phase === "results") state.returnTo = "results";
      else if (state.phase === "compare") state.returnTo = "compare";
      else if (state.phase === "entry") state.returnTo = "entry";
      state.phase = "saved";
    },
    backFromSaved(state) {
      if (state.returnTo === "compare" && state.comparison.length > 1) {
        state.phase = "compare";
      } else {
        state.phase =
          state.returnTo === "results" && state.cityName ? "results" : "entry";
      }
    },
    setWorkHours(state, action: PayloadAction<{ start: number; end: number }>) {
      state.workStart = action.payload.start;
      state.workEnd = action.payload.end;
    },
  },
});

export const {
  setPlace,
  setPlaces,
  showResults,
  openComparisonPlace,
  backToComparison,
  openGroupCall,
  clearGroupSeed,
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
  /** False until the saved choice has been read after mount. The first
   *  render is the same on server and browser (24h, nothing highlighted
   *  in the selector), then selector and clocks switch together to the
   *  saved choice. Reading storage during the first browser render
   *  disagreed with the server HTML and left 24h highlighted over
   *  12-hour clocks after a refresh. */
  ready: boolean;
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
  initialState: { hourCycle: "h23", ready: false } as PrefsState,
  reducers: {
    initHourCycle(state) {
      if (state.ready) return;
      state.hourCycle = loadHourCycle();
      state.ready = true;
    },
    setHourCycle(state, action: PayloadAction<HourCycle>) {
      state.hourCycle = action.payload;
      state.ready = true;
      try {
        window.localStorage.setItem(HOUR_CYCLE_KEY, action.payload);
      } catch {
        // Storage unavailable (private mode etc.) — the choice still
        // applies for this session.
      }
    },
  },
});

export const { initHourCycle, setHourCycle } = prefsSlice.actions;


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
