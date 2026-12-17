"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  Tag,
} from "lucide-react";
import { StoredItemReport, CAMPUS_LOCATIONS } from "../types/item";
import { submitClaim, resolveImageUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import SafeItemImage from "./SafeItemImage";

interface ClaimModalProps {
  item: StoredItemReport | null;
  isOpen: boolean;
  onClose: () => void;
  onClaimSubmitted?: () => void;
}

export default function ClaimModal({
  item,
  isOpen,
  onClose,
  onClaimSubmitted,
}: ClaimModalProps) {
  const { user, token } = useAuth();
  const [secretAnswer, setSecretAnswer] = useState("");
  const [proofDetails, setProofDetails] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = () => {
    setSecretAnswer("");
    setProofDetails("");
    setError(null);
    setIsSuccess(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen || !item) return null;

  const getLocationName = (id?: string) => {
    if (!id) return "Sylhet";
    return CAMPUS_LOCATIONS.find((l) => l.id === id)?.name?.split(" (")[0] || id;
  };

  const rawUrl =
    (item.imageUrls && item.imageUrls.length > 0 && item.imageUrls[0]) || null;
  const imageUrl = resolveImageUrl(rawUrl);
  const locationLabel = getLocationName(item.location?.campusZone || item.campusLocation);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setError("Please sign in first to submit a claim.");
      return;
    }

    if (!secretAnswer.trim() || !proofDetails.trim()) {
      setError("Please fill in both fields before submitting.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await submitClaim(
        {
          itemId: item._id || item.id,
          secretVerificationAnswer: secretAnswer.trim(),
          proofDetails: proofDetails.trim(),
        },
        token
      );

      setIsSuccess(true);
      if (onClaimSubmitted) {
        onClaimSubmitted();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit claim.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Claim this item"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-[#1D2622] rounded-2xl border border-[#2B3731] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col text-[#F3F4EF]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2B3731] bg-[#151C19]">
          <div>
            <h3 className="font-auth-display text-lg font-bold text-[#F3F4EF] tracking-tight">
              Claim this item
            </h3>
            <p className="text-xs text-[#8F9E96] mt-0.5">
              Verify ownership before pickup
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-2 text-[#8F9E96] hover:text-[#F3F4EF] hover:bg-white/[0.06] rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {/* Compact Item Summary */}
          <div className="p-3.5 rounded-xl bg-[#151C19] border border-[#2B3731] flex items-center gap-3.5">
            <SafeItemImage
              src={imageUrl}
              alt={item.title}
              containerClassName="w-16 h-16 rounded-xl border border-[#2B3731] shrink-0 bg-[#1D2622]"
              className="w-full h-full object-cover"
              fallback={<Tag className="w-6 h-6 text-[#45B58A]" />}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#45B58A]/12 text-[#45B58A] border border-[#45B58A]/25">
                  Found
                </span>
                <span className="text-[11px] text-[#8F9E96] flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(item.dateTime).toLocaleDateString()}
                </span>
              </div>
              <h4 className="text-sm font-semibold text-[#F3F4EF] truncate">
                {item.title}
              </h4>
              <p className="text-xs text-[#8F9E96] flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-[#45B58A] shrink-0" />
                <span className="truncate">{locationLabel}</span>
              </p>
            </div>
          </div>

          {/* Success State */}
          {isSuccess ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-full bg-[#45B58A]/15 text-[#45B58A] border border-[#45B58A]/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-semibold text-[#F3F4EF]">
                Claim submitted
              </h4>
              <p className="text-[13px] text-[#9BA6A0] max-w-sm mx-auto leading-relaxed">
                Staff will review your details shortly. You can track the status under{" "}
                <strong className="text-[#F3F4EF]">My Claims</strong>.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-6 py-2 bg-[#45B58A] hover:bg-[#4EC497] text-[#0B120E] font-semibold text-xs rounded-lg transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-200 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Unique details */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[13px] font-medium text-[#F3F4EF]">
                    Identifying details
                  </label>
                  <span className="text-[11px] text-[#86928B]">Required</span>
                </div>
                <p className="text-xs text-[#8F9E96] mb-2">
                  Share private details only the owner would know (marks, contents, or case).
                </p>
                <textarea
                  required
                  rows={2}
                  value={secretAnswer}
                  onChange={(e) => setSecretAnswer(e.target.value)}
                  placeholder="e.g. Small scratch on the side, came inside a dark zip pouch"
                  className="w-full p-3 bg-[#121916] border border-white/[0.1] rounded-xl text-[13px] text-[#F3F4EF] placeholder:text-[#6F7D76] focus:outline-none focus:border-[#45B58A] focus:shadow-[0_0_0_3px_rgba(69,181,138,0.18)] transition-all"
                />
              </div>

              {/* Additional proof */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[13px] font-medium text-[#F3F4EF]">
                    Proof of ownership
                  </label>
                  <span className="text-[11px] text-[#86928B]">Required</span>
                </div>
                <p className="text-xs text-[#8F9E96] mb-2">
                  Receipt, serial number, or where and when you got it.
                </p>
                <textarea
                  required
                  rows={2}
                  value={proofDetails}
                  onChange={(e) => setProofDetails(e.target.value)}
                  placeholder="e.g. Bought from Al-Hamra last month, have receipt photo"
                  className="w-full p-3 bg-[#121916] border border-white/[0.1] rounded-xl text-[13px] text-[#F3F4EF] placeholder:text-[#6F7D76] focus:outline-none focus:border-[#45B58A] focus:shadow-[0_0_0_3px_rgba(69,181,138,0.18)] transition-all"
                />
              </div>

              {/* Privacy & Claimant Row */}
              <div className="flex items-center gap-2 text-xs text-[#86928B] pt-0.5">
                <Lock className="w-3.5 h-3.5 text-[#45B58A] shrink-0" />
                <span>
                  Private to reviewing staff
                  {user?.name ? ` · Submitting as ${user.name}` : ""}
                </span>
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#2B3731]">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-4 py-2 border border-[#2B3731] hover:bg-[#252B27] text-[#C4CBC5] hover:text-[#F3F4EF] font-medium text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#45B58A] hover:bg-[#4EC497] text-[#0B120E] font-semibold text-xs rounded-xl transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-[#0B120E]/30 border-t-[#0B120E] rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    "Submit claim"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
