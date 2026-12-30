"use client";

import MasterInvitation from "@/components/MasterInvitation";
import type { InvitationConfig } from "@/lib/config-types";
import { useContohRenderer } from "../../../../../../_shared/lib/useContohRenderer";

export default function ContohInvitation() {
  const {settings, submitResponse} = useContohRenderer<InvitationConfig>("prada-melati");
  if (!settings) return <main className="master-empty" data-contoh-renderer="prada-melati"><p>Menyiapkan undangan…</p><small>Buka preview melalui katalog Contoh.</small></main>;
  return <MasterInvitation {...settings} submitResponse={submitResponse} />;
}
