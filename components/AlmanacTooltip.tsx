"use client";

import { ReactNode } from "react";
import { Tooltip } from "antd";

export default function AlmanacTooltip({
  title,
  children,
  trigger,
}: {
  title: ReactNode;
  children: ReactNode;
  trigger?: ("hover" | "focus" | "click")[];
}) {
  return (
    <Tooltip
      title={title}
      placement="top"
      trigger={trigger ?? ["hover", "focus"]}
      mouseEnterDelay={0.08}
      mouseLeaveDelay={0.05}
      overlayClassName="almanac-tooltip"
      destroyTooltipOnHide
    >
      {children}
    </Tooltip>
  );
}
