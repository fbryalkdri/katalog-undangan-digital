"use client";

import MasterInvitation from "@/components/MasterInvitation";
import type { InvitationConfig } from "@/lib/config-types";
import { useContohRenderer } from "../../../../../../_shared/lib/useContohRenderer";

export default function ContohInvitation() {
  const { settings, submitResponse } = useContohRenderer<InvitationConfig>("noir-vow");
  if (!settings) return <main data-contoh-renderer="noir-vow" style={{ minHeight: "100svh", display: "grid", placeContent: "center", color: "var(--text)" }}><p>Menyiapkan undangan…</p><small>Buka preview melalui katalog Contoh.</small></main>;
  return <MasterInvitation {...settings} submitResponse={submitResponse} />;
}
