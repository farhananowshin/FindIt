"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Lock,
  KeyRound,
  User,
  MapPin,
  Calendar,
  RefreshCw,
  Search,
  AlertTriangle,
  Check,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
  QrCode,
  MessageSquare,
  Tag,
} from "lucide-react";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import AuthModal from "../../components/AuthModal";
import QrCodeModal from "../../components/QrCodeModal";
import AnonymousChatModal from "../../components/AnonymousChatModal";
import SafeItemImage from "../../components/SafeItemImage";
import { useAuth } from "../../context/AuthContext";
import {
  fetchAdminClaims,
  updateClaimStatus,
  fetchClaimAiExplanation,
  resolveImageUrl,
  ClaimAiExplanationResponse,
} from "../../services/api";
import {
  Claim,
  StoredItemReport,
  UserProfile,
  formatSylhetLocation,
  formatItemCategory,
  formatMatchExplanation,
} from "../../types/item";

export default function AdminDashboardPage() {
  const { user, token, isLoading: authLoading } = useAuth();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [isFetchingClaims, setIsFetchingClaims] = useState(false);
  const isLoading = authLoading || isFetchingClaims;
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("pending");
  const [searchQuery, setSearchQuery] = useState("");

  // Action modal state
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);
  const [actionNotes, setActionNotes] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [qrModalItem, setQrModalItem] = useState<StoredItemReport | null>(null);
  const [chatModalClaim, setChatModalClaim] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Per-claim match breakdown state
  const [aiExplanations, setAiExplanations] = useState<{
    [claimId: string]: ClaimAiExplanationResponse | null;
  }>({});
  const [loadingAi, setLoadingAi] = useState<{ [claimId: string]: boolean }>({});
  const [expandedAi, setExpandedAi] = useState<{ [claimId: string]: boolean }>({});

  const toggleAiExplanation = async (claimId: string) => {
    if (expandedAi[claimId]) {
      setExpandedAi((prev) => ({ ...prev, [claimId]: false }));
      return;
    }
    setExpandedAi((prev) => ({ ...prev, [claimId]: true }));
    if (aiExplanations[claimId] || !token) return;

    setLoadingAi((prev) => ({ ...prev, [claimId]: true }));
    try {
      const data = await fetchClaimAiExplanation(claimId, token);
      setAiExplanations((prev) => ({ ...prev, [claimId]: data }));
    } catch (err: unknown) {
      console.warn("Match explanation fetch fallback:", err);
    } finally {
      setLoadingAi((prev) => ({ ...prev, [claimId]: false }));
    }
  };

  const loadClaims = useCallback(async () => {
    if (!token || user?.role !== "admin") return;

    setIsFetchingClaims(true);
    setError(null);
    try {
      const result = await fetchAdminClaims(token);
      setClaims(result.data || []);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load claims.";
      setError(message);
    } finally {
      setIsFetchingClaims(false);
    }
  }, [token, user]);

  useEffect(() => {
    if (!authLoading && token && user?.role === "admin") {
      const timer = setTimeout(() => {
        void loadClaims();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [authLoading, token, user, loadClaims]);

  const getLocationName = (locId: string) => {
    return formatSylhetLocation(locId);
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "N/A";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const openActionModal = (claim: Claim, type: "approve" | "reject") => {
    setSelectedClaim(claim);
    setActionType(type);
    setActionNotes(
      type === "approve"
        ? "Ownership verified. Ready for pickup at the Sylhet collection point."
        : "Provided details did not match the item record."
    );
    setActionError(null);
  };

  const closeActionModal = () => {
    setSelectedClaim(null);
    setActionType(null);
    setActionNotes("");
    setActionError(null);
  };

  const handleConfirmAction = async () => {
    if (!selectedClaim || !actionType || !token) return;

    setIsSubmittingAction(true);
    setActionError(null);

    const claimId =
      selectedClaim._id || (selectedClaim as unknown as { id: string }).id;

    try {
      await updateClaimStatus(
        claimId,
        actionType === "approve" ? "approved" : "rejected",
        actionNotes.trim(),
        token
      );

      setSuccessBanner(
        actionType === "approve"
          ? `Claim #${claimId.slice(-6).toUpperCase()} approved. Item marked as claimed.`
          : `Claim #${claimId.slice(-6).toUpperCase()} rejected.`
      );

      setTimeout(() => setSuccessBanner(null), 5000);

      closeActionModal();
      loadClaims();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to update claim status.";
      setActionError(message);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const filteredClaims = claims.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const claimant = typeof c.claimantId === "object" ? c.claimantId : null;
    const item =
      typeof c.itemId === "object" ? (c.itemId as StoredItemReport) : null;

    const claimantName = claimant?.name?.toLowerCase() || "";
    const claimantEmail = claimant?.email?.toLowerCase() || "";
    const claimantIdNum = claimant?.studentId?.toLowerCase() || "";
    const itemTitle = item?.title?.toLowerCase() || "";
    const claimNotes = c.proofDetails?.toLowerCase() || "";

    return (
      claimantName.includes(query) ||
      claimantEmail.includes(query) ||
      claimantIdNum.includes(query) ||
      itemTitle.includes(query) ||
      claimNotes.includes(query)
    );
  });

  const pendingCount = claims.filter((c) => c.status === "pending").length;
  const approvedCount = claims.filter((c) => c.status === "approved").length;
  const rejectedCount = claims.filter((c) => c.status === "rejected").length;

  return (
    <div className="min-h-screen flex flex-col bg-[#151C19] text-[#F3F4EF]">
      <Navbar onOpenAuth={() => setAuthModalOpen(true)} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 page-enter space-y-6">
        {/* Clean Workspace Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#242D26]">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="font-auth-display text-2xl sm:text-3xl font-bold text-[#F3F4EF] tracking-tight">
                Claim Reviews
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1D2622] text-[#45B58A] border border-[#2B3731]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#45B58A]" />
                Sylhet Admin
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#8F9E96]">
              Verify ownership answers, inspect proof, and approve item handovers.
            </p>
          </div>

          {user?.role === "admin" && (
            <button
              onClick={loadClaims}
              disabled={isLoading}
              className="interactive-pill inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#2B3731] bg-[#1D2622] hover:border-[#45B58A]/45 text-xs font-semibold text-[#F3F4EF] self-start sm:self-auto disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#45B58A] ${
                  isLoading ? "animate-spin" : ""
                }`}
              />
              <span>Refresh</span>
            </button>
          )}
        </header>

        {/* Minimal Interactive Metric Strip */}
        {user?.role === "admin" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                id: "all" as const,
                label: "Total Claims",
                count: claims.length,
                accent: "text-[#F3F4EF]",
                dot: "bg-[#8F9E96]",
              },
              {
                id: "pending" as const,
                label: "Pending",
                count: pendingCount,
                accent: "text-amber-300",
                dot: "bg-amber-400",
              },
              {
                id: "approved" as const,
                label: "Approved",
                count: approvedCount,
                accent: "text-[#45B58A]",
                dot: "bg-[#45B58A]",
              },
              {
                id: "rejected" as const,
                label: "Rejected",
                count: rejectedCount,
                accent: "text-rose-300",
                dot: "bg-rose-400",
              },
            ].map((kpi, idx) => {
              const isSelected = statusFilter === kpi.id;
              return (
                <button
                  key={kpi.id}
                  type="button"
                  onClick={() => setStatusFilter(kpi.id)}
                  style={{ animationDelay: `${idx * 50}ms` }}
                  className={`animate-linear-up linear-card text-left rounded-2xl p-4 border cursor-pointer transition-all ${
                    isSelected
                      ? "bg-[#1D2622] border-[#45B58A]/50 shadow-sm"
                      : "bg-[#18201C] border-[#242D26] hover:border-[#2B3731] hover:bg-[#1D2622]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#8F9E96]">
                      {kpi.label}
                    </span>
                    <span className={`w-1.5 h-1.5 rounded-full ${kpi.dot}`} />
                  </div>
                  <div
                    className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${kpi.accent}`}
                  >
                    {kpi.count}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Success Toast Banner */}
        {successBanner && (
          <div className="p-3.5 rounded-xl bg-[#1D2622] border border-[#45B58A]/40 text-[#45B58A] text-xs font-medium flex items-center justify-between animate-slide-down">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successBanner}</span>
            </div>
            <button
              onClick={() => setSuccessBanner(null)}
              className="p-1 text-[#8F9E96] hover:text-[#F3F4EF] rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Auth Gate */}
        {authLoading ? (
          <div className="rounded-2xl bg-[#1D2622] border border-[#2B3731] p-12 text-center space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-[#45B58A] mx-auto" />
            <p className="text-xs font-medium text-[#8F9E96]">
              Checking session...
            </p>
          </div>
        ) : !user ? (
          <div className="rounded-2xl bg-[#1D2622] border border-[#2B3731] p-10 text-center max-w-md mx-auto space-y-4">
            <div className="w-11 h-11 bg-[#141B17] text-[#45B58A] border border-[#2B3731] rounded-xl flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-auth-display text-lg font-bold text-[#F3F4EF]">
                Admin sign in required
              </h2>
              <p className="text-xs text-[#8F9E96]">
                Sign in with an admin account to review ownership claims.
              </p>
            </div>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="interactive-pill inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#45B58A] hover:bg-[#4ed09e] text-[#111714] font-semibold text-xs cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          </div>
        ) : user.role !== "admin" ? (
          <div className="rounded-2xl bg-[#1D2622] border border-rose-900/40 p-10 text-center max-w-md mx-auto space-y-4">
            <div className="w-11 h-11 bg-rose-950/30 text-rose-400 border border-rose-900/40 rounded-xl flex items-center justify-center mx-auto">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-auth-display text-lg font-bold text-[#F3F4EF]">
                Admin access only
              </h2>
              <p className="text-xs text-[#8F9E96]">
                Signed in as <strong className="text-[#F3F4EF]">{user.email}</strong> (member). Only admins can review claims.
              </p>
            </div>
            <Link
              href="/"
              className="interactive-pill inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#141B17] border border-[#2B3731] hover:border-[#45B58A]/40 text-xs font-semibold text-[#F3F4EF]"
            >
              Back to Home
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Toolbar: Tabs & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="inline-flex items-center p-1 rounded-xl bg-[#111714] border border-[#242D26] overflow-x-auto">
                {(["all", "pending", "approved", "rejected"] as const).map(
                  (tab) => (
                    <button
                      key={tab}
                      onClick={() => setStatusFilter(tab)}
                      className={`interactive-pill px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        statusFilter === tab
                          ? "bg-[#1D2622] text-[#F3F4EF] border border-[#2B3731] shadow-xs"
                          : "text-[#8F9E96] hover:text-[#F3F4EF]"
                      }`}
                    >
                      <span>{tab}</span>
                      {tab === "pending" && pendingCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#45B58A]/15 text-[#45B58A]">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  )
                )}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-3.5 h-3.5 text-[#7A857C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search claimant, email, or item..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#2B3731] text-xs bg-[#111714] text-[#F3F4EF] placeholder:text-[#6E7870] focus:outline-none focus:border-[#45B58A] transition"
                />
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-800/50 text-rose-300 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Claims List */}
            {isLoading ? (
              <div className="rounded-2xl bg-[#1D2622] border border-[#2B3731] p-12 text-center space-y-2.5">
                <RefreshCw className="w-6 h-6 animate-spin text-[#45B58A] mx-auto" />
                <p className="text-xs text-[#8F9E96]">Loading claims...</p>
              </div>
            ) : filteredClaims.length === 0 ? (
              <div className="rounded-2xl bg-[#1D2622] border border-[#2B3731] p-12 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#45B58A] mx-auto" />
                <h3 className="text-sm font-semibold text-[#F3F4EF]">
                  No {statusFilter === "all" ? "" : statusFilter} claims
                </h3>
                <p className="text-xs text-[#8F9E96]">
                  {statusFilter === "pending"
                    ? "All incoming ownership claims have been reviewed."
                    : "Try switching tabs or clearing your search filter."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredClaims.map((claim, index) => {
                  const claimId =
                    claim._id || (claim as unknown as { id: string }).id;
                  const item =
                    typeof claim.itemId === "object" && claim.itemId
                      ? (claim.itemId as StoredItemReport)
                      : null;
                  const claimant =
                    typeof claim.claimantId === "object" && claim.claimantId
                      ? (claim.claimantId as UserProfile)
                      : null;

                  const rawUrl =
                    (item?.imageUrls &&
                      item.imageUrls.length > 0 &&
                      item.imageUrls[0]) ||
                    (item?.images &&
                      item.images.length > 0 &&
                      item.images[0].previewUrl) ||
                    null;
                  const imageUrl = resolveImageUrl(rawUrl);

                  const isApproved = claim.status === "approved";
                  const isRejected = claim.status === "rejected";

                  return (
                    <article
                      key={claimId}
                      style={{ animationDelay: `${(index % 8) * 50}ms` }}
                      className="animate-linear-up rounded-2xl bg-[#1D2622] border border-[#2B3731] hover:border-[#36443A] transition-colors overflow-hidden"
                    >
                      {/* Top Strip: Item Thumbnail + Summary + Status + Quick Tools */}
                      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#242D26]">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#141B17] border border-[#2B3731] shrink-0">
                            <SafeItemImage
                              src={imageUrl}
                              alt={item?.title || "Claimed item"}
                              containerClassName="w-full h-full"
                              className="w-full h-full object-cover"
                              fallback={
                                <div className="w-full h-full flex items-center justify-center">
                                  <Tag className="w-4 h-4 text-[#45B58A]" />
                                </div>
                              }
                            />
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                                  isApproved
                                    ? "bg-[#45B58A]/15 text-[#45B58A] border border-[#45B58A]/30"
                                    : isRejected
                                    ? "bg-rose-950/40 text-rose-300 border border-rose-800/40"
                                    : "bg-amber-950/40 text-amber-300 border border-amber-800/40"
                                }`}
                              >
                                {isApproved ? (
                                  <CheckCircle2 className="w-3 h-3" />
                                ) : isRejected ? (
                                  <XCircle className="w-3 h-3" />
                                ) : (
                                  <Clock className="w-3 h-3" />
                                )}
                                {claim.status}
                              </span>
                              <span className="text-[11px] text-[#7A857C] font-mono">
                                #{claimId.slice(-6).toUpperCase()}
                              </span>
                              <span className="text-[11px] text-[#7A857C]">
                                · {formatDate(claim.createdAt)}
                              </span>
                            </div>

                            <h2 className="text-sm sm:text-base font-semibold text-[#F3F4EF] truncate">
                              {item?.title ||
                                (claim.itemId
                                  ? `Item #${String(claim.itemId)}`
                                  : "Removed Item Report")}
                            </h2>

                            {item && (
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#8F9E96]">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-[#45B58A]" />
                                  {getLocationName(
                                    item.location?.campusZone ||
                                      item.campusLocation
                                  )}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {formatDate(item.dateTime)}
                                </span>
                                <span className="text-[#7A857C]">
                                  {formatItemCategory(item.category)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Utility Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                          {item && (
                            <button
                              type="button"
                              onClick={() => setQrModalItem(item)}
                              className="interactive-pill px-2.5 py-1.5 rounded-lg bg-[#141B17] hover:border-[#45B58A]/40 border border-[#2B3731] text-[#D8E4DC] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#45B58A]" />
                              <span>QR Tag</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setChatModalClaim({
                                id: claimId,
                                title:
                                  item?.title ||
                                  `Claim #${claimId.slice(-6).toUpperCase()}`,
                              })
                            }
                            className="interactive-pill px-2.5 py-1.5 rounded-lg bg-[#141B17] hover:border-[#45B58A]/50 border border-[#2B3731] text-[#45B58A] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Chat</span>
                          </button>
                        </div>
                      </div>

                      {/* Middle Content: Claimant + Side-by-Side Verification */}
                      <div className="p-4 sm:p-5 space-y-4">
                        {/* Claimant Metadata Strip */}
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#8F9E96] px-3 py-2 rounded-xl bg-[#141B17] border border-[#242D26]">
                          <span className="inline-flex items-center gap-1.5 text-[#F3F4EF] font-medium">
                            <User className="w-3.5 h-3.5 text-[#45B58A]" />
                            {claimant?.name || `User #${String(claim.claimantId)}`}
                          </span>
                          {claimant?.email && <span>{claimant.email}</span>}
                          {claimant?.phone && <span>{claimant.phone}</span>}
                          {claimant?.studentId && (
                            <span className="font-mono text-[11px] text-[#A9B0AA]">
                              ID: {claimant.studentId}
                            </span>
                          )}
                        </div>

                        {/* Secret Verification Comparison */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="rounded-xl bg-[#141B17] border border-[#242D26] border-l-2 border-l-[#45B58A] p-3.5 space-y-1.5">
                            <span className="text-[11px] font-semibold text-[#45B58A] flex items-center gap-1.5">
                              <Lock className="w-3 h-3" />
                              Report Secret Detail
                            </span>
                            <p className="text-xs text-[#E3E7E2] leading-relaxed">
                              {item?.secretVerificationDetail || (
                                <span className="italic text-[#7A857C]">
                                  No secret detail recorded on report.
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="rounded-xl bg-[#141B17] border border-[#242D26] p-3.5 space-y-1.5">
                            <span className="text-[11px] font-semibold text-[#C4CBC5] flex items-center gap-1.5">
                              <KeyRound className="w-3 h-3 text-[#45B58A]" />
                              Claimant Answer
                            </span>
                            <p className="text-xs text-[#F3F4EF] leading-relaxed font-medium">
                              {claim.secretVerificationAnswer}
                            </p>
                          </div>
                        </div>

                        {claim.proofDetails && (
                          <div className="rounded-xl bg-[#141B17] border border-[#242D26] p-3.5 space-y-1">
                            <span className="text-[11px] font-semibold text-[#8F9E96] block">
                              Additional Proof
                            </span>
                            <p className="text-xs text-[#D8E4DC] leading-relaxed whitespace-pre-wrap">
                              {claim.proofDetails}
                            </p>
                          </div>
                        )}

                        {/* Match Score Breakdown */}
                        {item && (
                        <div className="rounded-xl bg-[#141B17] border border-[#242D26] px-3.5 py-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-3.5 h-3.5 text-[#45B58A]" />
                              <span className="text-xs font-medium text-[#C4CBC5]">
                                Match Breakdown
                              </span>
                              {aiExplanations[claimId] && (
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#45B58A]/15 text-[#45B58A]">
                                  {aiExplanations[claimId]!.matchScore}%
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleAiExplanation(claimId)}
                              className="interactive-pill inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#45B58A] hover:bg-[#1D2622] cursor-pointer"
                            >
                              {loadingAi[claimId] ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : expandedAi[claimId] ? (
                                <>
                                  <span>Hide</span>
                                  <ChevronUp className="w-3 h-3" />
                                </>
                              ) : (
                                <>
                                  <span>View Score</span>
                                  <ChevronDown className="w-3 h-3" />
                                </>
                              )}
                            </button>
                          </div>

                          {expandedAi[claimId] && (
                            <div className="mt-3 pt-3 border-t border-[#242D26] space-y-3 animate-slide-down">
                              {loadingAi[claimId] ? (
                                <div className="py-3 text-center text-xs text-[#8F9E96] flex items-center justify-center gap-2">
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#45B58A]" />
                                  <span>Loading match factors...</span>
                                </div>
                              ) : aiExplanations[claimId] ? (
                                (() => {
                                  const ai = aiExplanations[claimId]!;
                                  return (
                                    <div className="space-y-3">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <span className="font-semibold text-[#F3F4EF]">
                                          Overall Score:{" "}
                                          <span className="text-[#45B58A]">
                                            {ai.matchScore}%
                                          </span>
                                        </span>
                                        <span className="text-[11px] text-[#8F9E96]">
                                          {formatMatchExplanation(ai.explanation)}
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                                        {[
                                          {
                                            label: "Photo",
                                            key: "visual",
                                            score: ai.subScores?.visual ?? null,
                                          },
                                          {
                                            label: "Description",
                                            key: "textual",
                                            score: ai.subScores?.textual ?? null,
                                          },
                                          {
                                            label: "Location",
                                            key: "location",
                                            score: ai.subScores?.location ?? null,
                                          },
                                          {
                                            label: "Time",
                                            key: "time",
                                            score: ai.subScores?.time ?? null,
                                          },
                                          {
                                            label: "Attributes",
                                            key: "attribute",
                                            score:
                                              ai.subScores?.attribute ?? null,
                                          },
                                        ].map((f) => (
                                          <div
                                            key={f.key}
                                            className="p-2.5 rounded-lg bg-[#1D2622] border border-[#2B3731] space-y-1.5"
                                          >
                                            <div className="flex items-center justify-between text-[11px]">
                                              <span className="text-[#A9B0AA]">
                                                {f.label}
                                              </span>
                                              <span className="text-[#45B58A] font-semibold tabular-nums">
                                                {f.score !== null
                                                  ? `${f.score}%`
                                                  : "N/A"}
                                              </span>
                                            </div>
                                            <div className="w-full bg-[#111714] h-1 rounded-full overflow-hidden">
                                              <div
                                                className="h-full bg-[#45B58A] transition-all"
                                                style={{
                                                  width: `${f.score || 0}%`,
                                                }}
                                              />
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()
                              ) : (
                                <p className="text-xs text-[#8F9E96] py-2 text-center">
                                  Detailed match score unavailable for this claim.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                        )}
                      </div>

                      {/* Bottom Footer: Direct Actions or Status */}
                      <div className="px-4 sm:px-5 py-3 bg-[#18201C] border-t border-[#242D26] flex flex-wrap items-center justify-between gap-3">
                        {claim.status === "pending" ? (
                          <>
                            <span className="text-[11px] text-[#8F9E96]">
                              Pending staff review
                            </span>
                            <div className="flex items-center gap-2 ml-auto">
                              <button
                                type="button"
                                onClick={() => openActionModal(claim, "reject")}
                                className="interactive-pill px-3.5 py-1.5 rounded-lg border border-[#2B3731] bg-[#1D2622] hover:border-rose-800/60 hover:text-rose-300 text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Reject</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openActionModal(claim, "approve")}
                                className="interactive-pill px-4 py-1.5 rounded-lg bg-[#45B58A] hover:bg-[#4ed09e] text-[#111714] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Approve Claim</span>
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-xs flex items-center gap-2">
                              {isApproved ? (
                                <CheckCircle2 className="w-4 h-4 text-[#45B58A] shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                              )}
                              <span
                                className={
                                  isApproved
                                    ? "font-medium text-[#45B58A]"
                                    : "font-medium text-rose-300"
                                }
                              >
                                {isApproved ? "Approved" : "Rejected"}
                              </span>
                              {claim.reviewNotes && (
                                <span className="text-[#8F9E96] truncate max-w-md">
                                  · &ldquo;{claim.reviewNotes}&rdquo;
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#7A857C]">
                              {formatDate(claim.reviewedAt)}
                            </span>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </main>

      <QrCodeModal
        isOpen={Boolean(qrModalItem)}
        onClose={() => setQrModalItem(null)}
        item={qrModalItem}
      />

      {chatModalClaim && token && (
        <AnonymousChatModal
          isOpen={Boolean(chatModalClaim)}
          onClose={() => setChatModalClaim(null)}
          claimId={chatModalClaim.id}
          itemTitle={chatModalClaim.title}
          token={token}
          currentUserRole="admin"
        />
      )}

      {/* Review Decision Modal */}
      {selectedClaim && actionType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm modal-backdrop-in">
          <div className="bg-[#1D2622] rounded-2xl max-w-md w-full p-5 shadow-2xl border border-[#2B3731] space-y-4 text-[#F3F4EF] modal-panel-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#242D26]">
              <div className="flex items-center gap-2.5">
                {actionType === "approve" ? (
                  <div className="p-1.5 bg-[#45B58A]/15 text-[#45B58A] rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="p-1.5 bg-rose-950/40 text-rose-400 rounded-lg">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                )}
                <h3 className="font-auth-display text-base font-bold text-[#F3F4EF]">
                  {actionType === "approve" ? "Approve Claim" : "Reject Claim"}
                </h3>
              </div>
              <button
                onClick={closeActionModal}
                className="p-1 rounded-lg text-[#8F9E96] hover:text-[#F3F4EF] hover:bg-[#253027] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionError && (
              <div className="p-3 bg-rose-950/40 border border-rose-800/50 text-rose-300 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <p className="text-xs text-[#8F9E96] leading-relaxed">
              {actionType === "approve"
                ? "Approving marks this item as claimed and notifies the user with your pickup note."
                : "Rejecting leaves the item open so other claimants can submit a claim."}
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#C4CBC5]">
                Note for Claimant <span className="text-[#45B58A]">*</span>
              </label>
              <textarea
                rows={3}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="Add pickup instructions or reason..."
                className="w-full px-3 py-2 rounded-xl border border-[#2B3731] bg-[#141B17] text-xs text-[#F3F4EF] placeholder:text-[#6E7870] focus:outline-none focus:border-[#45B58A] leading-relaxed"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeActionModal}
                disabled={isSubmittingAction}
                className="interactive-pill px-3.5 py-2 rounded-xl text-xs font-medium text-[#8F9E96] hover:text-[#F3F4EF] hover:bg-[#253027] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                disabled={isSubmittingAction || !actionNotes.trim()}
                className={`interactive-pill px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ${
                  actionType === "approve"
                    ? "bg-[#45B58A] hover:bg-[#4ed09e] text-[#111714]"
                    : "bg-rose-600 hover:bg-rose-500 text-white"
                }`}
              >
                {isSubmittingAction ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : actionType === "approve" ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm Approval</span>
                  </>
                ) : (
                  <>
                    <X className="w-3.5 h-3.5" />
                    <span>Confirm Rejection</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab="login"
      />

      <Footer />
    </div>
  );
}
