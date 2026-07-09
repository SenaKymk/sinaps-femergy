"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { TurkeyMapProps } from "@/components/TurkeyMap";

export const DynamicTurkeyMap = dynamic(() => import("@/components/TurkeyMap"), {
  ssr: false
}) as ComponentType<TurkeyMapProps>;
