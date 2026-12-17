"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { StoredItemReport, MatchResponse, MatchCandidate, CAMPUS_LOCATIONS } from "../types/item";
import { fetchMatchesForItem, resolveImageUrl } from "../services/api";
import SafeItemImage from "./SafeItemImage";

interface MatchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  lostItem: StoredItemReport | null;
  onClaimCandidate?: (candidate: MatchCandidate) => void;
}

export default function MatchesModal({
  isOpen,
  onClose,
  lostItem,
  onClaimCandidate,
}: MatchesModalProps) {
  const [matchData, setMatchData] = useState<MatchResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [showLowMatches, setShowLowMatches] = useState<boolean>(false);

  const loadMatches = useCallback(() => {
    if (!lostItem) return;
    const itemId = lostItem._id || lostItem.id;
    if (!itemId) return;

    setLoading(true);
    setError(null);
    setExpandedIds({});
    setShowLowMatches(false);

    fetchMatchesForItem(itemId)
      .then((data) => {
        setMatchData(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "Could not load matching items.";
        setError(message);
        setLoading(false);
      });
  }, [lostItem]);

  useEffect(() => {
    if (!isOpen || !lostItem) return;
    const timer = setTimeout(() => {
      void loadMatches();
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, lostItem, loadMatches]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !lostItem) return null;

  const getLocationName = (id?: string) => {
    if (!id) return "Sylhet";
    return CAMPUS_LOCATIONS.find((l) => l.id === id)?.name?.split(" (")[0] || id;
  };

  const formatExplanation = (raw?: string) => {
    if (!raw) return "";
    let cleaned = raw.trim();

    // Replace raw zone IDs like syl_upashahar with clean location names
    for (const loc of CAMPUS_LOCATIONS) {
      const shortName = loc.name.split(" (")[0];
      cleaned = cleaned.replace(new RegExp(`\\b${loc.id}\\b`, "gi"), shortName);
    }

    // Strip redundant score prefix and repeated inline percentages
    cleaned = cleaned
      .replace(/^Match score\s+[\d.]+%\s+based on:\s*/i, "")
      .replace(/\s*\(\d+%\)/g, "");

    if (!cleaned) return "";
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  const getScoreBadge = (score: number) => {
    if (score >= 70) return "text-[#45B58A] bg-[#45B58A]/12 border-[#45B58A]/35";
    if (score >= 45) return "text-amber-300 bg-amber-500/10 border-amber-500/30";
    return "text-[#9BA6A0] bg-[#1D2622] border-[#2B3731]";
  };

  const getFactorBars = (match: MatchCandidate) => {
    const factors: { key: keyof MatchCandidate["scoreBreakdown"]; label: string }[] = [
      { key: "visual", label: "Photo" },
      { key: "textual", label: "Description" },
      { key: "location", label: "Location" },
      { key: "time", label: "Time" },
      { key: "attribute", label: "Details" },
    ];

    return factors
      .map(({ key, label }) => {
        const fromSub = match.subScores?.[key];
        const fromBreakdown = match.scoreBreakdown?.[key];
        let pct: number | null = null;
        if (typeof fromSub === "number" && !Number.isNaN(fromSub)) {
          pct = Math.round(fromSub);
        } else if (typeof fromBreakdown === "number" && !Number.isNaN(fromBreakdown)) {
          pct = Math.round(fromBreakdown <= 1 ? fromBreakdown * 100 : fromBreakdown);
        }
        return pct !== null ? { key, label, pct: Math.max(0, Math.min(100, pct)) } : null;
      })
      .filter(
        (item): item is { key: keyof MatchCandidate["scoreBreakdown"]; label: string; pct: number } =>
          item !== null
      );
  };

  const toggleBreakdown = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allMatches = matchData?.matches || [];
  const likelyMatches = allMatches.filter(
    (m) => Math.round(m.matchScore || m.matchScoreNormalized * 100) >= 45
  );
  const lowMatches = allMatches.filter(
    (m) => Math.round(m.matchScore || m.matchScoreNormalized * 100) < 45
  );
  const visibleMatches = showLowMatches ? allMatches : likelyMatches;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm modal-backdrop-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Matching Items"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#1D2622] rounded-2xl shadow-2xl border border-[#2B3731] overflow-hidden flex flex-col max-h-[88vh] modal-panel-in"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2B3731] bg-[#151C19]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25 rounded-xl shrink-0">
              <Sparkles className="w-4 h-4 text-[#45B58A]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-auth-display text-lg font-bold text-[#F3F4EF] tracking-tight">
                Matching Items
              </h3>
              <p className="text-[13px] text-[#8F9E96] truncate">
                For <span className="text-[#C4CBC5] font-medium">{lostItem.title}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#8F9E96] hover:text-[#F3F4EF] hover:bg-white/[0.06] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-[#1D2622]">
          {/* Loading */}
          {loading && (
            <div className="py-14 text-center space-y-3">
              <RefreshCw className="w-7 h-7 text-[#45B58A] animate-spin mx-auto" />
              <div>
                <h4 className="text-sm font-semibold text-[#F3F4EF]">
                  Finding matches...
                </h4>
                <p className="text-xs text-[#8F9E96] mt-1">
                  Comparing photos, descriptions, and locations.
                </p>
              </div>
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="p-5 rounded-xl bg-[#151C19] border border-[#2B3731] text-[13px] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-semibold text-[#F3F4EF]">
                  <AlertCircle className="w-4 h-4 text-[#45B58A] shrink-0" />
                  <span>Could not load matches right now</span>
                </div>
                <button
                  type="button"
                  onClick={loadMatches}
                  className="px-3 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#3CA37C] text-[#0B120E] font-semibold text-xs transition cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              </div>
              <p className="text-xs text-[#8F9E96]">
                You can still browse all found items directly in the catalog.
              </p>
            </div>
          )}

          {/* No matches at all OR no likely matches */}
          {!loading && !error && matchData && visibleMatches.length === 0 && (
            <div className="py-10 text-center rounded-xl p-6 bg-[#151C19] border border-[#2B3731] space-y-2.5">
              <Info className="w-7 h-7 text-[#7A857C] mx-auto" />
              <h4 className="text-sm font-semibold text-[#F3F4EF]">
                {allMatches.length === 0
                  ? "No matching items found yet"
                  : "No strong matches found yet"}
              </h4>
              <p className="text-xs text-[#8F9E96] max-w-xs mx-auto leading-relaxed">
                {allMatches.length === 0
                  ? "Check back later as new found items are reported."
                  : "None of the current found reports closely match this item."}
              </p>
              {lowMatches.length > 0 && !showLowMatches && (
                <button
                  type="button"
                  onClick={() => setShowLowMatches(true)}
                  className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1D2622] hover:bg-[#252B27] border border-[#2B3731] text-xs font-medium text-[#C4CBC5] transition cursor-pointer"
                >
                  Show {lowMatches.length} low-similarity{" "}
                  {lowMatches.length === 1 ? "item" : "items"}
                </button>
              )}
            </div>
          )}

          {/* Clean Match Cards */}
          {!loading && !error && visibleMatches.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#8F9E96]">
                <span>
                  {likelyMatches.length > 0 ? (
                    <>
                      <strong className="text-[#F3F4EF]">{likelyMatches.length}</strong>{" "}
                      {likelyMatches.length === 1 ? "likely match" : "likely matches"} found
                    </>
                  ) : (
                    <>Showing {visibleMatches.length} low-similarity items</>
                  )}
                </span>
              </div>

              {visibleMatches.map((match: MatchCandidate, idx: number) => {
                const rawUrl =
                  match.imageUrls && match.imageUrls.length > 0 ? match.imageUrls[0] : null;
                const imageUrl = resolveImageUrl(rawUrl);
                const scorePercent = Math.round(
                  match.matchScore || match.matchScoreNormalized * 100
                );
                const cleanExplanation = formatExplanation(match.explanation);
                const bars = getFactorBars(match);
                const isExpanded = Boolean(expandedIds[match.itemId]);
                const validBrand =
                  match.brand && !/^none$/i.test(match.brand.trim()) ? match.brand.trim() : null;
                const metaParts = [
                  match.category.replace("_", " "),
                  validBrand,
                  getLocationName(match.campusZone),
                ].filter(Boolean);

                return (
                  <div
                    key={match.itemId}
                    style={{ animationDelay: `${Math.min(idx, 6) * 60}ms` }}
                    className="p-4 rounded-xl border border-[#2B3731] bg-[#151C19] hover:border-[#45B58A]/45 transition-all duration-300 space-y-3 animate-linear-up"
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Thumbnail */}
                      {imageUrl && (
                        <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#1D2622] border border-[#2B3731] shrink-0">
                          <SafeItemImage
                            src={imageUrl}
                            alt={match.title}
                            containerClassName="w-full h-full"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {/* Content */}
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-[15px] font-semibold text-[#F3F4EF] leading-snug">
                              {match.title}
                            </h4>
                            <p className="text-xs text-[#8F9E96] mt-0.5 capitalize truncate">
                              {metaParts.join(" · ")}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getScoreBadge(
                                scorePercent
                              )}`}
                            >
                              {scorePercent}% match
                            </span>

                            {onClaimCandidate && (
                              <button
                                type="button"
                                onClick={() => onClaimCandidate(match)}
                                className="px-3 py-1 rounded-lg bg-[#45B58A] hover:bg-[#4EC497] text-[#0B120E] font-semibold text-xs transition cursor-pointer"
                              >
                                Claim
                              </button>
                            )}
                          </div>
                        </div>

                        {cleanExplanation && (
                          <p className="text-[13px] text-[#B2BEB7] leading-relaxed">
                            {cleanExplanation}
                          </p>
                        )}

                        {bars.length > 0 && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => toggleBreakdown(match.itemId)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#8F9E96] hover:text-[#45B58A] transition cursor-pointer"
                            >
                              <span>{isExpanded ? "Hide score details" : "Score details"}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Collapsible Score Breakdown */}
                    {isExpanded && bars.length > 0 && (
                      <div className="pt-3 border-t border-[#222E25] grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {bars.map((bar) => (
                          <div key={bar.key} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-[#9BA6A0]">{bar.label}</span>
                              <span className="font-semibold text-[#F3F4EF]">{bar.pct}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#1F2922] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#45B58A] transition-all duration-300"
                                style={{ width: `${bar.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Toggle for low-similarity items */}
              {lowMatches.length > 0 && likelyMatches.length > 0 && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowLowMatches((prev) => !prev)}
                    className="text-xs font-medium text-[#8F9E96] hover:text-[#F3F4EF] transition cursor-pointer"
                  >
                    {showLowMatches
                      ? "Hide low-similarity items"
                      : `Show ${lowMatches.length} lower-similarity ${
                          lowMatches.length === 1 ? "item" : "items"
                        }`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-[#2B3731] bg-[#151C19] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-[#F3F4EF] bg-[#1D2622] border border-[#2B3731] rounded-lg hover:bg-[#252B27] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
