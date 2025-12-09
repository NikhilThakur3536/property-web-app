import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type LanguageState = {
  code: "en" | "ar";
};

const getInitialLanguage = (): "en" | "ar" => {
  if (typeof window !== "undefined") {
    return (localStorage.getItem("lang") as "en" | "ar") || "en";
  }
  return "en"; 
};

const initialState: LanguageState = {
  code: getInitialLanguage(),
};

const languageSlice = createSlice({
  name: "language",
  initialState,
  reducers: {
    setLanguage: (state, action: PayloadAction<"en" | "ar">) => {
      state.code = action.payload;

      if (typeof window !== "undefined") {
        localStorage.setItem("lang", action.payload);
      }
    },
  },
});

export const { setLanguage } = languageSlice.actions;
export default languageSlice.reducer;
