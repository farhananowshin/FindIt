"use client";

import React, { useState } from "react";
import {
  X,
  Camera,
  Sparkles,
  ShieldCheck,
  MapPin,
  Lock,
  ArrowRight,
} from "lucide-react";

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenReport?: (type: "lost" | "found") => void;
  onBrowseFeed?: () => void;
}

export default function HowItWorksModal({
  isOpen,
  onClose,
  onBrowseFeed,
}: HowItWorksModalProps) {
  const [activeStep, setActiveStep] = useState<number>(0);

  if (!isOpen) return null;

  const steps = [
    {
      id: 0,
      tab: "1. Snap & Post",
      title: "Add a photo & tag the Sylhet area",
      description:
        "Lost or found something in Sylhet? Upload a picture, select the area, and post in seconds.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-2xl bg-[#1D2622] border border-[#2B3731] shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#C4CBC5] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#45B58A]" />
              New Report
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Lost Item
            </span>
          </div>

          <div className="flex items-center gap-3">
            <img
              src="/images/sylhet_cng_wallet.jpg"
              alt="Wallet"
              className="w-14 h-14 rounded-xl object-cover border border-[#2B3731] shrink-0"
            />
            <div className="overflow-hidden space-y-0.5 text-left">
              <p className="text-xs font-bold text-[#F3F4EF] truncate">Black Leather Wallet</p>
              <p className="text-[11px] text-[#8F9E96] flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#45B58A] shrink-0" />
                Amberkhana Point
              </p>
              <p className="text-[10px] text-[#45B58A] font-semibold">Active · Sylhet</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 1,
      tab: "2. Smart Match",
      title: "FindIt compares photos & details",
      description:
        "Lost and found listings with matching photos, descriptions, and nearby areas are ranked automatically.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-2xl bg-[#1D2622] border border-[#2B3731] shadow-sm space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#C4CBC5] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#45B58A]" />
              Match Found
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#45B58A]/15 text-[#45B58A] border border-[#45B58A]/30">
              96% Match
            </span>
          </div>

          <div className="space-y-2 text-left">
            <div className="flex justify-between text-[11px] text-[#9BA6A0]">
              <span>Photo &amp; Description Similarity</span>
              <span className="font-bold text-[#45B58A]">Strong Match</span>
            </div>
            <div className="w-full h-2 bg-[#151C19] rounded-full overflow-hidden">
              <div className="h-full bg-[#45B58A] rounded-full w-[96%]" />
            </div>
            <p className="text-[11px] text-[#8F9E96] flex items-center justify-between pt-1 border-t border-[#2B3731]">
              <span>Lost #402 · Found #518</span>
              <span className="text-[#45B58A] font-semibold">Notification sent</span>
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      tab: "3. Safe Return",
      title: "Verify ownership & recover safely",
      description:
        "Claimants answer private verification details checked by staff before meeting at a safe Sylhet pickup spot.",
      visual: (
        <div className="w-full max-w-sm mx-auto p-4 rounded-2xl bg-[#1D2622] border border-[#2B3731] shadow-sm space-y-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#C4CBC5] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#45B58A]" />
              Ownership Verified
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#45B58A]/15 text-[#45B58A] border border-[#45B58A]/30">
              Approved
            </span>
          </div>

          <div className="space-y-1.5 p-2.5 rounded-xl bg-[#151C19] border border-[#2B3731] text-xs">
            <div className="flex items-center gap-1.5 text-[#F3F4EF] font-medium">
              <Lock className="w-3.5 h-3.5 text-[#45B58A] shrink-0" />
              <span>Private verification details confirmed</span>
            </div>
            <p className="text-[11px] text-[#45B58A] font-semibold pl-5">
              Ready for handover · Zindabazar Point
            </p>
          </div>
        </div>
      ),
    },
  ];

  const current = steps[activeStep];

  const handleNext = () => {
    if (activeStep < 2) {
      setActiveStep((prev) => prev + 1);
    } else {
      onClose();
      onBrowseFeed?.();
    }
  };

  const handlePrev = () => {
    if (activeStep > 0) {
      setActiveStep((prev) => prev - 1);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm modal-backdrop-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#1D2622] rounded-2xl shadow-2xl border border-[#2B3731] overflow-hidden text-[#F3F4EF] modal-panel-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2B3731] bg-[#151C19]">
          <div>
            <h3 className="font-auth-display text-base font-bold text-[#F3F4EF]">
              How FindIt Works
            </h3>
            <p className="text-xs text-[#8F9E96]">
              Simple 3-step recovery guide for Sylhet
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#8F9E96] hover:text-[#F3F4EF] hover:bg-white/[0.06] transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-5">
          <div className="flex items-center gap-1 p-1 bg-[#151C19] rounded-xl border border-[#2B3731]">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  activeStep === idx
                    ? "bg-[#45B58A] text-[#0B120E]"
                    : "text-[#8F9E96] hover:text-[#F3F4EF]"
                }`}
              >
                {s.tab}
              </button>
            ))}
          </div>
        </div>

        {/* Stage */}
        <div className="px-6 py-6 space-y-5 text-center">
          <div className="p-4 rounded-2xl bg-[#151C19] border border-[#2B3731] flex items-center justify-center">
            {current.visual}
          </div>

          <div className="space-y-1.5 max-w-sm mx-auto">
            <h4 className="text-base font-bold text-[#F3F4EF]">{current.title}</h4>
            <p className="text-xs text-[#9BA6A0] leading-relaxed">{current.description}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#2B3731] bg-[#151C19] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  activeStep === i ? "w-5 bg-[#45B58A]" : "w-1.5 bg-[#2B3731]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeStep > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3.5 py-1.5 rounded-lg border border-[#2B3731] text-xs font-semibold text-[#C4CBC5] hover:bg-[#252B27] transition cursor-pointer"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0B120E] text-xs font-semibold transition cursor-pointer"
            >
              <span>{activeStep === 2 ? "Explore Items" : "Next"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
