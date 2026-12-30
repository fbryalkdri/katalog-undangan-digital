"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import InvitationExperience from "@/components/shared/InvitationExperience";
import type { InvitationConfig } from "@/lib/config-types";
import type { Appearance, ResponseData } from "../../../../../_shared/lib/useContohRenderer";
import { APPEARANCE_VARIABLES, appearanceVariables } from "@/lib/invitation-appearance";

export default function MasterInvitation({ config, mode, style, videoUrl, submitResponse }: {
  config: InvitationConfig; mode: "catalog" | "private" | "public"; style?: Appearance;
  videoUrl?: string | null; submitResponse?: (data: ResponseData) => Promise<void>;
}) {
  useEffect(() => {
    const root = document.documentElement;
    for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
    for (const [property, value] of Object.entries(appearanceVariables(style ?? {}))) root.style.setProperty(property, value);
    root.dataset.contohAnimation = style?.animation === false ? "off" : "on";
    root.dataset.noirMotion = style?.animation === true ? "full" : style?.animation === false ? "reduced" : "user";
    root.toggleAttribute("data-contoh-palette", Boolean(style?.palette));
    return () => {
      for (const property of APPEARANCE_VARIABLES) root.style.removeProperty(property);
      delete root.dataset.contohAnimation;
      delete root.dataset.noirMotion;
      root.removeAttribute("data-contoh-palette");
    };
  }, [style]);
  return <MotionConfig reducedMotion={style?.animation === true ? "never" : style?.animation === false ? "always" : "user"}>
    <InvitationExperience config={config} initiallyOpen={mode === "private"} videoUrl={videoUrl} submitResponse={mode === "public" ? submitResponse : undefined} />
  </MotionConfig>;
}
