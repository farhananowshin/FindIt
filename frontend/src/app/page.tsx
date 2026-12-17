"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Navbar from "../components/Navbar";
import ItemUploadForm from "../components/ItemUploadForm";
import RecentItemsList from "../components/RecentItemsList";
import AdminPreview from "../components/AdminPreview";
import WeightsModal from "../components/WeightsModal";
import MatchesModal from "../components/MatchesModal";
import AuthModal from "../components/AuthModal";
import ClaimModal from "../components/ClaimModal";
import ProposalModal from "../components/ProposalModal";
import HowItWorksModal from "../components/HowItWorksModal";
import HowItWorksSection from "../components/HowItWorksSection";
import SearchModal from "../components/SearchModal";
import Footer from "../components/Footer";
import { SAMPLE_CAMPUS_ITEMS } from "../data/sampleItems";
import { StoredItemReport, ReportType } from "../types/item";
import { fetchItems } from "../services/api";
import {
  Sparkles,
  ArrowRight,
  MapPin,
  Database,
  Lock,
  ShieldCheck,
  Search,
  ChevronDown,
} from "lucide-react";

export default function Home() {
  const [items, setItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);
  const [isWeightsOpen, setIsWeightsOpen] = useState(false);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isProposalOpen, setIsProposalOpen] = useState(false);
  const [selectedLostItem, setSelectedLostItem] = useState<StoredItemReport | null>(null);
  const [claimItem, setClaimItem] = useState<StoredItemReport | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<"login" | "register">("login");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);

  // Active view tab: "feed" (items & map) | "report" (upload form) | "admin" (preview)
  const [activeTab, setActiveTab] = useState<"feed" | "report" | "admin">("feed");
  const [reportFormType, setReportFormType] = useState<ReportType>("lost");
  const [feedViewMode, setFeedViewMode] = useState<"grid" | "map">("grid");

  // Category & search filter sync with feed
  const [heroCategory, setHeroCategory] = useState("all");
  const [feedTypeFilter, setFeedTypeFilter] = useState<"all" | "lost" | "found">("all");
  const [heroSearch, setHeroSearch] = useState("");
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  // Open report form directly when navigated with ?report=lost or ?report=found
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const reportParam = params.get("report");
    if (reportParam === "lost" || reportParam === "found") {
      const timer = window.setTimeout(() => {
        setReportFormType(reportParam);
        setActiveTab("report");
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  // Global Ctrl+K / Cmd+K listener to open Search modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const contentRef = useRef<HTMLDivElement>(null);

  // Manual refresh handler
  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const dbItems = await fetchItems();
      if (dbItems && dbItems.length > 0) {
        setItems(dbItems);
      }
      setIsLive(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to connect to backend server.";
      setError(message);
      setIsLive(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load on mount
  useEffect(() => {
    let ignore = false;
    fetchItems()
      .then((dbItems) => {
        if (!ignore) {
          if (dbItems && dbItems.length > 0) {
            setItems(dbItems);
          }
          setIsLive(true);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          const message =
            err instanceof Error ? err.message : "Failed to connect to backend server.";
          setError(message);
          setIsLive(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  const handleReportCreated = (newReport: StoredItemReport) => {
    setItems((prev) => [newReport, ...prev]);
    setIsLive(true);
    // Keep ItemUploadForm mounted so user sees their confirmation receipt & match CTA
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (id: string) => {
    if (id === "report-form") {
      setActiveTab("report");
    } else if (id === "map" || id === "map-view") {
      setActiveTab("feed");
      setFeedViewMode("map");
    } else if (id === "recent-items") {
      setActiveTab("feed");
      setFeedViewMode("grid");
    } else if (id === "how-it-works") {
      setActiveTab("feed");
    } else if (id === "admin-preview") {
      setActiveTab("admin");
    }
    setTimeout(() => {
      const targetId = (id === "map" || id === "map-view") ? "recent-items" : id;
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      } else {
        contentRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    }, 80);
  };

  const handleOpenLostReport = () => {
    setReportFormType("lost");
    setActiveTab("report");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenFoundReport = () => {
    setReportFormType("found");
    setActiveTab("report");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };



  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#F3F4EF] selection:bg-[#45B58A] selection:text-[#151C19]">
      {/* Navigation Header */}
      <Navbar
        onOpenWeights={() => setIsWeightsOpen(true)}
        onOpenHowItWorks={() => setIsHowItWorksOpen(true)}
        onOpenProposal={() => setIsProposalOpen(true)}
        onOpenSearch={() => setIsSearchModalOpen(true)}
        onNavigateSection={scrollToSection}
        onOpenAuth={(tab) => {
          setAuthModalTab(tab);
          setAuthModalOpen(true);
        }}
      />

      {/* Hero Section: Centered, Focused Sylhet Lost & Found Network (Visible on Feed Tab) */}
      {activeTab === "feed" && (
        <section className="relative min-h-[580px] sm:min-h-[640px] lg:min-h-[calc(100vh-3.75rem)] flex flex-col justify-center overflow-hidden py-20 lg:py-24 bg-[#151C19]">
          {/* Sylhet Cityscape Skyline Backdrop */}
          <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
            <img
              src="/images/sylhet_city_hero.jpg"
              alt="Sylhet Keane Bridge Cityscape"
              className="hero-backdrop-drift w-full h-full object-cover object-center opacity-70"
            />
            {/* Center Radial Spotlight Scrim: keeps Keane Bridge visible while giving text 10/10 contrast */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_66%_56%_at_50%_50%,rgba(14,20,17,0.82)_0%,rgba(17,24,21,0.48)_58%,rgba(21,28,25,0.86)_100%)]" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#151C19]/55 via-transparent to-[#151C19]" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[380px] rounded-full bg-[#45B58A]/12 blur-[130px]" />
          </div>

          <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="hero-word-reveal">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121916]/75 border border-white/[0.12] backdrop-blur-md text-[11px] font-semibold uppercase tracking-[0.14em] text-[#45B58A] shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#45B58A] animate-pulse" />
                <span>Sylhet Lost &amp; Found Network</span>
              </span>
            </div>

            <h1 className="font-auth-display text-5xl sm:text-6xl lg:text-[4.75rem] font-bold tracking-tight leading-[1.05] text-balance text-[#F3F4EF] select-none drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
              <span className="hero-word-reveal">Lost it?</span>{" "}
              <span className="relative inline-block hero-findit-reveal group">
                <span className="hero-findit-shimmer inline-block transition-transform duration-200 group-hover:-translate-y-0.5">
                  FindIt.
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 210 14"
                  fill="none"
                  className="absolute left-0 -bottom-2 sm:-bottom-2.5 w-full h-3 sm:h-3.5 pointer-events-none drop-shadow-[0_2px_10px_rgba(69,181,138,0.45)]"
                >
                  <path
                    d="M3 10.5C58 2.5 148 2 207 9.5"
                    stroke="#45B58A"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    className="hero-findit-underline"
                  />
                </svg>
              </span>
            </h1>

            <p className="text-base sm:text-[17px] text-[#D0D7D3] max-w-xl mx-auto leading-relaxed hero-sub-reveal drop-shadow-[0_1px_12px_rgba(0,0,0,0.5)]">
              Report lost or found belongings across Sylhet and discover verified AI-assisted matches.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2 hero-cta-reveal">
              <button
                type="button"
                onClick={handleOpenFoundReport}
                className="linear-btn-primary px-7 py-3.5 rounded-xl text-[15px] cursor-pointer"
              >
                Report Found Item
              </button>
              <button
                type="button"
                onClick={handleOpenLostReport}
                className="px-7 py-3.5 rounded-xl text-[15px] font-semibold text-[#F3F4EF] bg-[#151C19]/75 hover:bg-[#1D2622]/95 border border-white/[0.2] hover:border-[#45B58A]/55 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_16px_rgba(0,0,0,0.35)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                Report Lost Item
              </button>
            </div>
          </div>

          {/* Subtle Bottom Scroll Cue */}
          <button
            type="button"
            onClick={() => scrollToSection("how-it-works")}
            aria-label="Scroll down to learn how it works"
            className="hero-scroll-cue hidden sm:inline-flex items-center gap-1.5 absolute bottom-6 left-1/2 -translate-x-1/2 z-10 px-3 py-1.5 text-xs font-medium text-[#A9B0AA] hover:text-[#F3F4EF] transition cursor-pointer"
          >
            <span>Explore items</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#45B58A]" />
          </button>
        </section>
      )}

      {/* 3-Step Interactive How It Works Section */}
      {activeTab === "feed" && (
        <HowItWorksSection
          onOpenReport={(type) => {
            if (type === "lost") handleOpenLostReport();
            else handleOpenFoundReport();
          }}
          onExploreFeed={() => scrollToSection("recent-items")}
        />
      )}

      {/* Main Content Area */}
      <main ref={contentRef} className="flex-1 pb-20 pt-10 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Tab 1: Live Feed and Map */}
          {activeTab === "feed" && (
            <div id="recent-items" className="animate-in fade-in duration-200">
              <RecentItemsList
                items={items}
                isLoading={isLoading}
                error={error}
                onRefresh={handleRefresh}
                isLive={isLive}
                onFindMatches={(item) => setSelectedLostItem(item)}
                onClaimItem={(item) => setClaimItem(item)}
                externalSearch={heroSearch}
                externalCategory={heroCategory}
                externalType={feedTypeFilter}
                externalViewMode={feedViewMode}
              />
            </div>
          )}

          {/* Tab 2: Item Upload Form */}
          {activeTab === "report" && (
            <div id="report-form" className="animate-in fade-in duration-200 space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#252B27] border border-[#383E39] rounded-2xl">
                <h2 className="text-sm font-semibold text-[#F3F4EF]">
                  {reportFormType === "lost" ? "Lost Item Report" : "Found Item Report"}
                </h2>
                <button
                  onClick={() => setActiveTab("feed")}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#F3F4EF] bg-[#151C19] border border-[#383E39] hover:bg-[#252B27] transition cursor-pointer"
                >
                  &larr; Back to Items Feed
                </button>
              </div>

              <ItemUploadForm
                initialType={reportFormType}
                onReportCreated={handleReportCreated}
                onFindMatches={(item) => setSelectedLostItem(item)}
                onBackToFeed={() => {
                  setActiveTab("feed");
                  setTimeout(() => {
                    contentRef.current?.scrollIntoView({ behavior: "smooth" });
                  }, 80);
                }}
                onRequireAuth={() => {
                  setAuthModalTab("login");
                  setAuthModalOpen(true);
                }}
                onTypeChange={(type) => setReportFormType(type)}
              />
            </div>
          )}

          {/* Tab 3: Admin & Verification Preview */}
          {activeTab === "admin" && (
            <div id="admin-preview" className="animate-in fade-in duration-200 space-y-4">
              <div className="flex items-center justify-between p-4 bg-[#252B27] text-[#F3F4EF] rounded-2xl border border-[#383E39]">
                <div>
                  <h2 className="text-sm font-semibold text-[#F3F4EF]">
                    Verification &amp; Recovery Management Portal
                  </h2>
                  <p className="text-xs text-[#A9B0AA]">
                    Review incoming claims, inspect match confidence scores, and verify legitimate ownership.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("feed")}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#F3F4EF] bg-[#151C19] border border-[#383E39] hover:bg-[#252B27] transition cursor-pointer"
                >
                  &larr; Back to Items Feed
                </button>
              </div>

              <AdminPreview />
            </div>
          )}
        </div>
      </main>

      {/* Weights and Formulation Modal */}
      <WeightsModal
        isOpen={isWeightsOpen}
        onClose={() => setIsWeightsOpen(false)}
      />

      {/* Public Civic How It Works Guide */}
      <HowItWorksModal
        isOpen={isHowItWorksOpen}
        onClose={() => setIsHowItWorksOpen(false)}
        onOpenReport={(type) => {
          if (type === "lost") handleOpenLostReport();
          else handleOpenFoundReport();
        }}
        onBrowseFeed={() => {
          setActiveTab("feed");
          setTimeout(() => {
            contentRef.current?.scrollIntoView({ behavior: "smooth" });
          }, 80);
        }}
      />

      {/* Project Proposal & Features Modal (Academic / Defense Specs) */}
      <ProposalModal
        isOpen={isProposalOpen}
        onClose={() => setIsProposalOpen(false)}
      />

      {/* Explainable Matches Modal */}
      <MatchesModal
        lostItem={selectedLostItem}
        isOpen={Boolean(selectedLostItem)}
        onClose={() => setSelectedLostItem(null)}
        onClaimCandidate={(candidate) => {
          const existing = items.find((it) => (it._id || it.id) === candidate.itemId);
          const fallbackItem: StoredItemReport = {
            id: candidate.itemId,
            _id: candidate.itemId,
            reportType: "found",
            title: candidate.title,
            category: candidate.category as StoredItemReport["category"],
            brand: candidate.brand || "",
            primaryColor: candidate.primaryColor || "",
            secondaryColor: "",
            campusLocation: candidate.campusZone,
            specificLocation: candidate.specificLocation,
            dateTime: candidate.dateTime,
            description: candidate.explanation || "",
            images: [],
            imageUrls: candidate.imageUrls || [],
            createdAt: candidate.dateTime,
            status: "open",
          };
          setSelectedLostItem(null);
          setClaimItem(existing || fallbackItem);
        }}
      />

      {/* User Authentication Modal (Login / Register) */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultTab={authModalTab}
      />

      {/* Confidential Ownership Claim Modal */}
      <ClaimModal
        item={claimItem}
        isOpen={Boolean(claimItem)}
        onClose={() => setClaimItem(null)}
        onClaimSubmitted={() => {
          handleRefresh();
        }}
      />

      {/* Dedicated Linear-Style Search & Discovery Modal */}
      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        items={items}
        onFindMatches={(item) => setSelectedLostItem(item)}
        onClaimItem={(item) => setClaimItem(item)}
        onApplySearch={(query, type, cat) => {
          setHeroSearch(query);
          setFeedTypeFilter(type);
          setHeroCategory(cat);
          setActiveTab("feed");
          setFeedViewMode("grid");
          setTimeout(() => {
            document.getElementById("recent-items")?.scrollIntoView({ behavior: "smooth" });
          }, 60);
        }}
      />

      {/* Platform Footer */}
      <Footer
        onOpenProposal={() => setIsProposalOpen(true)}
        onOpenWeights={() => setIsWeightsOpen(true)}
      />
    </div>
  );
}
