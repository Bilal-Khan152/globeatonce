"use client";

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Provider } from "react-redux";
import { ConfigProvider, theme as antdTheme } from "antd";
import { store } from "@/lib/store";

export type ThemeMode = "light" | "dark";

export const THEME_KEY = "globeatonce:theme";

const ThemeContext = createContext<{
  mode: ThemeMode;
  toggle: () => void;
}>({ mode: "light", toggle: () => {} });

export const useThemeMode = () => useContext(ThemeContext);

export default function Providers({ children }: { children: ReactNode }) {
  // The inline script in layout.tsx sets data-theme before first paint
  // (saved choice, else the visitor's system preference). Start light for
  // SSR, then sync to whatever the script decided.
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    setMode(
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    );
  }, []);

  const toggle = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* private mode — theme still applies for this visit */
      }
      return next;
    });
  }, []);

  const dark = mode === "dark";

  return (
    <Provider store={store}>
      <ThemeContext.Provider value={{ mode, toggle }}>
        <ConfigProvider
          theme={{
            algorithm: dark
              ? antdTheme.darkAlgorithm
              : antdTheme.defaultAlgorithm,
            token: dark
              ? {
                  colorPrimary: "#e05a24",
                  colorText: "#f0e6d2",
                  colorTextPlaceholder: "rgba(240, 230, 210, 0.45)",
                  colorBgContainer: "#201b15",
                  colorBgElevated: "#292219",
                  colorBorder: "#4a4033",
                  borderRadius: 2,
                  fontFamily: "var(--font-sans)",
                }
              : {
                  colorPrimary: "#bc3808",
                  colorText: "#1c1917",
                  colorBgContainer: "#fffdf6",
                  colorBgElevated: "#fffdf6",
                  colorBorder: "#d8cdb4",
                  borderRadius: 2,
                  fontFamily: "var(--font-sans)",
                },
            components: {
              Select: { controlHeight: 52, fontSize: 16 },
              Input: { controlHeight: 52, fontSize: 16 },
            },
          }}
        >
          {children}
        </ConfigProvider>
      </ThemeContext.Provider>
    </Provider>
  );
}
