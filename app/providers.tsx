"use client";

import { ReactNode } from "react";
import { Provider } from "react-redux";
import { ConfigProvider } from "antd";
import { store } from "@/lib/store";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: "#bc3808",
            colorText: "#1c1917",
            colorBgContainer: "#fffdf6",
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
    </Provider>
  );
}
