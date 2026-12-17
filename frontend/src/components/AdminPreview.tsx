"use client";

import React from "react";
import {
  Lock,
  Cpu,
  UserCheck,
} from "lucide-react";

import Link from "next/link";

export default function AdminPreview() {
  return (
    <section id="admin-preview" className="w-full max-w-6xl mx-auto pt-2 pb-6 px-4 sm:px-6">
      <div className="rounded-3xl bg-[#252B27] text-[#F3F4EF] p-8 sm:p-12 border border-[#383E39] shadow-2xl relative overflow-hidden">
        {/* Subtle accent glow */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-[#45B58A]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#151C19] text-[#45B58A] border border-[#383E39] mb-4">
            <Lock className="w-3.5 h-3.5 text-[#45B58A]" />
            Staff Verification
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F3F4EF]">
                Smart Matching with <span className="text-[#45B58A]">Staff Verification</span>
              </h2>
              <p className="text-sm sm:text-base text-[#A9B0AA] leading-relaxed">
                Automated match scores only highlight likely candidates. Before any item is handed over, reviewing staff verify private proof details directly with the owner.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-[#151C19] border border-[#383E39]">
                  <div className="flex items-center gap-2 text-[#45B58A] font-bold text-sm mb-1">
                    <Cpu className="w-4 h-4" />
                    Smart Matching
                  </div>
                  <p className="text-xs text-[#A9B0AA] leading-relaxed">
                    Compares item photos, descriptions, nearby Sylhet areas, and timing to suggest the closest matches.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#151C19] border border-[#383E39]">
                  <div className="flex items-center gap-2 text-[#45B58A] font-bold text-sm mb-1">
                    <UserCheck className="w-4 h-4" />
                    Manual Review
                  </div>
                  <p className="text-xs text-[#A9B0AA] leading-relaxed">
                    Staff review private verification answers and authorize safe pickup once ownership is confirmed.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#45B58A] hover:bg-[#3CA37C] text-[#151C19] font-bold text-xs shadow-md transition transform hover:-translate-y-0.5"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Open Admin Verification Portal &rarr;
                </Link>
              </div>
            </div>

            {/* Workflow preview diagram card */}
            <div className="lg:col-span-5 bg-[#151C19] rounded-2xl p-5 border border-[#383E39]">
              <span className="text-xs uppercase text-[#A9B0AA] block mb-3 font-semibold tracking-wider">
                How Verification Works
              </span>

              <div className="space-y-3 text-xs">
                <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#252B27] border border-[#383E39]">
                  <span className="w-5 h-5 rounded-full bg-[#151C19] text-[#45B58A] border border-[#383E39] flex items-center justify-center font-bold text-[11px] shrink-0">
                    1
                  </span>
                  <div>
                    <span className="font-semibold text-[#F3F4EF]">Item Reported</span>
                    <p className="text-[#A9B0AA] text-[11px]">Member posts lost or found item with photos and area in Sylhet.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#252B27] border border-[#383E39]">
                  <span className="w-5 h-5 rounded-full bg-[#151C19] text-[#45B58A] border border-[#383E39] flex items-center justify-center font-bold text-[11px] shrink-0">
                    2
                  </span>
                  <div>
                    <span className="font-semibold text-[#F3F4EF]">Similarity Scoring</span>
                    <p className="text-[#A9B0AA] text-[11px]">0.20 Photo + 0.30 Text + 0.15 Area + 0.15 Time + 0.20 Details.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-2.5 rounded-xl bg-[#252B27] border border-[#383E39]">
                  <span className="w-5 h-5 rounded-full bg-[#45B58A]/15 text-[#45B58A] border border-[#45B58A]/30 flex items-center justify-center font-bold text-[11px] shrink-0">
                    3
                  </span>
                  <div>
                    <span className="font-semibold text-[#45B58A]">Staff Approval</span>
                    <p className="text-[#A9B0AA] text-[11px]">Staff verify private details with the owner before handover.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
