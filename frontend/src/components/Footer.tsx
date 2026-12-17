"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Compass, X, Lock, FileText } from "lucide-react";
import WeightsModal from "./WeightsModal";
import ScrollReveal from "./ScrollReveal";

interface FooterProps {
  onOpenProposal?: () => void;
  onOpenWeights?: () => void;
}

export default function Footer({ onOpenWeights }: FooterProps) {
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);
  const [internalWeightsOpen, setInternalWeightsOpen] = useState(false);

  const handleOpenWeights = () => {
    if (onOpenWeights) {
      onOpenWeights();
    } else {
      setInternalWeightsOpen(true);
    }
  };

  return (
    <>
      <footer className="w-full border-t border-[#2B3731] bg-[#111714] text-[#C4CBC5] pt-10 pb-8 mt-auto">
        <ScrollReveal className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Main Footer Row */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-10">
            {/* Brand Summary */}
            <div className="space-y-3 max-w-xs">
              <Link href="/" className="inline-flex items-center gap-2.5 group">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#1D2622] border border-[#2B3731] text-[#45B58A] group-hover:border-[#45B58A]/50 transition">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="font-auth-display text-lg font-bold tracking-tight text-[#F3F4EF]">
                  Find<span className="text-[#45B58A]">It</span>
                </span>
              </Link>
              <p className="text-[13px] text-[#8F9E96] leading-relaxed">
                Lost &amp; found recovery platform for Sylhet.
              </p>
            </div>

            {/* Essential Navigation Columns */}
            <div className="flex flex-wrap gap-x-12 gap-y-6 text-[13px]">
              {/* Explore */}
              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold text-[#F3F4EF]">Explore</h3>
                <ul className="space-y-2 text-[#9BA6A0]">
                  <li>
                    <Link href="/explore" className="hover:text-[#F3F4EF] transition">
                      Browse Items
                    </Link>
                  </li>
                  <li>
                    <Link href="/map" className="hover:text-[#F3F4EF] transition">
                      Map
                    </Link>
                  </li>
                  <li>
                    <Link href="/#how-it-works" className="hover:text-[#F3F4EF] transition">
                      How It Works
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Quick Actions */}
              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold text-[#F3F4EF]">Report</h3>
                <ul className="space-y-2 text-[#9BA6A0]">
                  <li>
                    <Link href="/?report=lost" className="hover:text-[#F3F4EF] transition">
                      Report Lost Item
                    </Link>
                  </li>
                  <li>
                    <Link href="/?report=found" className="hover:text-[#F3F4EF] transition">
                      Report Found Item
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleOpenWeights}
                      className="hover:text-[#F3F4EF] transition cursor-pointer text-left"
                    >
                      How Matching Works
                    </button>
                  </li>
                </ul>
              </div>

              {/* Developers */}
              <div className="space-y-2.5">
                <h3 className="text-[12px] font-semibold text-[#F3F4EF]">Built by</h3>
                <div className="space-y-2 text-[#9BA6A0]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#C4CBC5] font-medium">Farhana Nowshin</span>
                    <span className="text-[#2B3731]">·</span>
                    <a
                      href="https://github.com/farhananowshin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F3F4EF] transition"
                    >
                      GitHub
                    </a>
                    <span className="text-[#2B3731]">·</span>
                    <a
                      href="https://www.linkedin.com/in/farhana-nowshin-b36413298/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F3F4EF] transition"
                    >
                      LinkedIn
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#C4CBC5] font-medium">Adrita Chakraborty</span>
                    <span className="text-[#2B3731]">·</span>
                    <a
                      href="https://github.com/24-adrita"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-[#F3F4EF] transition"
                    >
                      GitHub
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Legal Row */}
          <div className="mt-8 pt-5 border-t border-[#1E2520] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#7A857C]">
            <p>&copy; 2026 FindIt · Sylhet, Bangladesh</p>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setLegalModal("privacy")}
                className="hover:text-[#C4CBC5] transition cursor-pointer"
              >
                Privacy Policy
              </button>
              <span className="text-[#2B3731]">·</span>
              <button
                type="button"
                onClick={() => setLegalModal("terms")}
                className="hover:text-[#C4CBC5] transition cursor-pointer"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </ScrollReveal>
      </footer>

      {/* Privacy & Terms Modal */}
      {legalModal && (
        <div
          onClick={() => setLegalModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#151C19]/80 backdrop-blur-md modal-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-lg bg-[#1D2622] text-[#F3F4EF] rounded-2xl shadow-2xl border border-[#2B3731] overflow-hidden flex flex-col max-h-[85vh] modal-panel-in"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2B3731] bg-[#151C19]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-[#45B58A]/10 text-[#45B58A] border border-[#45B58A]/20">
                  {legalModal === "privacy" ? (
                    <Lock className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <h3 className="text-base font-semibold text-[#F3F4EF]">
                  {legalModal === "privacy" ? "Privacy Policy" : "Terms of Service"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-[#A9B0AA] hover:text-[#F3F4EF] hover:bg-[#252B27] transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-[13px] text-[#A9B0AA] leading-relaxed">
              {legalModal === "privacy" ? (
                <>
                  <p className="p-3 rounded-xl bg-[#151C19] border border-[#2B3731] text-[#F3F4EF] font-medium">
                    Sensitive ownership proof details are kept private and are never shown publicly.
                  </p>
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-[#F3F4EF]">1. Private Verification Answers</h4>
                    <p>
                      Secret identifying details on found items (such as serial numbers or unique marks) are stored securely and only checked when someone submits a claim.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-[#F3F4EF]">2. Contact Privacy</h4>
                    <p>
                      Phone numbers and email addresses stay hidden by default and are shared only for approved handovers.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-[#F3F4EF]">3. Image &amp; Text Matching</h4>
                    <p>
                      Uploaded photos and item descriptions are used solely to calculate item match similarity within FindIt.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <p className="p-3 rounded-xl bg-[#151C19] border border-[#2B3731] text-[#F3F4EF] font-medium">
                    FindIt helps people in Sylhet report and return lost belongings safely.
                  </p>
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-[#F3F4EF]">1. Accurate Reporting</h4>
                    <p>
                      Please provide clear, honest details when reporting lost or found items so rightful owners can be verified quickly.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-[#F3F4EF]">2. Safe Handover</h4>
                    <p>
                      Meet at safe, well-lit public places in Sylhet (such as Zindabazar or Amberkhana) when returning items.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-semibold text-[#F3F4EF]">3. False Claims</h4>
                    <p>
                      Submitting false ownership claims is prohibited and may result in account suspension.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-[#2B3731] bg-[#151C19] flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0B120E] font-semibold text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {!onOpenWeights && (
        <WeightsModal
          isOpen={internalWeightsOpen}
          onClose={() => setInternalWeightsOpen(false)}
        />
      )}
    </>
  );
}
