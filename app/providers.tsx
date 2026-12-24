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
import { Toaster } from "sonner";
import { initHourCycle, store } from "@/lib/store";

export type ThemeMode = "light" | "dark";

export const THEME_KEY = "globeatonce:theme";

const ThemeContext = createContext<{
  mode: ThemeMode;
  toggle: () => void;
}>({ mode: "light", toggle: () => {} });

export const useThemeMode = () => useContext(ThemeContext);


/**
 * No browser suggestions in any field: the user types/picks himself.
 * Chrome ignores autocomplete="off" on fields it classifies as address
 * fields (a "Country" picker next to a "Name" field is exactly that),
 * so every input also gets a non-address name and the data attributes
 * password managers respect. AntD Select has no autoComplete prop in
 * this version; rc-select already defaults its search input to "off",
 * and this guard stamps the rest. A MutationObserver covers inputs
 * that appear when the phase changes (results, saved places).
 */
function stampNoAutofill(root: ParentNode) {
  root.querySelectorAll("input").forEach((input) => {
    const set = (attr: string, value: string) => {
      if (input.getAttribute(attr) !== value) input.setAttribute(attr, value);
    };
    set("autocomplete", "off");
    set("data-form-type", "other");
    set("data-1p-ignore", "true");
    set("data-lpignore", "true");
    if (input.classList.contains("ant-select-selection-search-input")) {
      set("name", "globe-place-search");
      set("spellcheck", "false");
    }
  });
}

function useNoAutofill() {
  useEffect(() => {
    stampNoAutofill(document);
    const observer = new MutationObserver(() => stampNoAutofill(document));
    // attributes too: a ticking re-render can strip the stamped name,
    // and the guard puts it back (stamp only writes when different,
    // so this cannot loop).
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["name", "autocomplete", "class"],
    });
    return () => observer.disconnect();
  }, []);
}

export default function Providers({ children }: { children: ReactNode }) {
  // The inline script in layout.tsx sets data-theme before first paint
  // (saved choice, else the visitor's system preference). Start light for
  // SSR, then sync to whatever the script decided.
  const [mode, setMode] = useState<ThemeMode>("light");
  useNoAutofill();

  useEffect(() => {
    setMode(
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    );
    // Saved 12h/24h choice, read once after mount so the first render
    // matches the server and the selector never disagrees with clocks.
    store.dispatch(initHourCycle());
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
          <Toaster
            position="top-right"
            closeButton
            duration={3200}
            theme={dark ? "dark" : "light"}
            toastOptions={{
              classNames: {
                toast: "almanac-toast",
                title: "almanac-toast-title",
                description: "almanac-toast-description",
                closeButton: "almanac-toast-close",
              },
            }}
          />
        </ConfigProvider>
      </ThemeContext.Provider>
    </Provider>
  );
}
