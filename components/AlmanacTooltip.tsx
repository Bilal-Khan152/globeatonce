"use client";

import { ReactNode } from "react";
import { Tooltip } from "antd";

export default function AlmanacTooltip({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <Tooltip
      title={title}
      placement="top"
      mouseEnterDelay={0.08}
      mouseLeaveDelay={0.05}
      overlayClassName="almanac-tooltip"
      destroyTooltipOnHide
    >
      {children}
    </Tooltip>
  );
}
