"use client";

import dynamic from "next/dynamic";
import type { LiveMapReport } from "../lib/sylhetZoneCoords";

const DynamicLiveMap = dynamic(() => import("./LiveMap"), {
  ssr: false,
  loading: () => (
    <div
      aria-label="Loading live map"
      className="w-full h-[460px] lg:h-[480px] rounded-2xl bg-[#16221C] border border-white/15 shadow-[0_24px_48px_-12px_rgba(10,16,13,0.55)] flex flex-col items-center justify-center gap-2 text-[#C7D3CB]"
    >
      <div className="w-7 h-7 rounded-full border-2 border-[#245B45] border-t-[#D2E8D6] animate-spin" />
      <span className="font-label text-[12px]">Loading Sylhet map...</span>
    </div>
  ),
});

export default function LiveMapLoader({ reports }: { reports: LiveMapReport[] }) {
  return <DynamicLiveMap reports={reports} />;
}
