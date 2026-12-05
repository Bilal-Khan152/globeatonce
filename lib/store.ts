import { configureStore, createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Phase = "entry" | "loading" | "results";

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
    setWorkHours(state, action: PayloadAction<{ start: number; end: number }>) {
      state.workStart = action.payload.start;
      state.workEnd = action.payload.end;
    },
  },
});

export const { setPlace, showResults, backToEntry, setWorkHours } = placeSlice.actions;

export const store = configureStore({ reducer: { place: placeSlice.reducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
