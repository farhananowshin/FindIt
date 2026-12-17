"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Menu,
  X,
  Search,
  LogOut,
  User as UserIcon,
  Shield,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import SearchModal from "./SearchModal";
import AuthModal from "./AuthModal";
import MatchesModal from "./MatchesModal";
import ClaimModal from "./ClaimModal";
import { SAMPLE_CAMPUS_ITEMS } from "../data/sampleItems";
import { StoredItemReport } from "../types/item";
import { fetchItems } from "../services/api";

interface NavbarProps {
  onOpenWeights?: () => void;
  onOpenProposal?: () => void;
  onOpenHowItWorks?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onOpenAuth?: (tab: "login" | "register") => void;
  onOpenSearch?: () => void;
}

export default function Navbar({
  onNavigateSection,
  onOpenAuth,
  onOpenSearch,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const [searchItems, setSearchItems] = useState<StoredItemReport[]>(SAMPLE_CAMPUS_ITEMS);
  const [hasFetchedSearchItems, setHasFetchedSearchItems] = useState(false);
  const [internalAuthOpen, setInternalAuthOpen] = useState(false);
  const [internalAuthTab, setInternalAuthTab] = useState<"login" | "register">("login");
  const [searchMatchItem, setSearchMatchItem] = useState<StoredItemReport | null>(null);
  const [searchClaimItem, setSearchClaimItem] = useState<StoredItemReport | null>(null);

  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleOpenSearch = () => {
    if (onOpenSearch) {
      onOpenSearch();
      return;
    }
    setInternalSearchOpen(true);
    if (!hasFetchedSearchItems) {
      setHasFetchedSearchItems(true);
      fetchItems()
        .then((data) => {
          if (data && data.length > 0) setSearchItems(data);
        })
        .catch(() => {
          // Keep local sample items fallback when offline
        });
    }
  };

  const handleOpenAuth = (tab: "login" | "register") => {
    if (onOpenAuth) {
      onOpenAuth(tab);
      return;
    }
    setInternalAuthTab(tab);
    setInternalAuthOpen(true);
  };

  // Fallback Ctrl+K / Cmd+K shortcut on pages without a custom SearchModal
  useEffect(() => {
    if (onOpenSearch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setInternalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenSearch]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    if (pathname === "/" && onNavigateSection) {
      onNavigateSection(id);
    } else {
      router.push(`/#${id}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#2B3731] bg-[#151C19]/85 backdrop-blur-xl animate-slide-down transition-all duration-300">
      {/* Ultra-subtle specular hairline along top border with emerald shimmer */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#45B58A]/25 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex items-center justify-between h-16 sm:h-[68px]">
          {/* Logo / Branding + Live Status Indicator */}
          <div className="flex items-center gap-3.5 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#151C19] border border-[#2B3731] text-[#45B58A] group-hover:border-[#45B58A]/60 group-hover:scale-105 transition-all shadow-xs">
                <Compass className="w-[18px] h-[18px]" />
              </div>
              <div className="flex items-center">
                <span className="font-auth-display text-[21px] font-bold tracking-tight text-[#F3F4EF]">
                  Find<span className="text-[#45B58A]">It</span>
                </span>
              </div>
            </Link>

            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-wider uppercase bg-[#151C19] text-[#8F9E96] border border-[#2B3731]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#45B58A] animate-pulse" />
              <span>SYLHET</span>
            </div>
          </div>

          {/* Desktop Navigation Links — Centered at xl+ to prevent overlap with signed-in actions on 1024-1279px */}
          <nav className="hidden md:flex xl:absolute xl:left-1/2 xl:-translate-x-1/2 items-center gap-1 lg:gap-2.5 xl:gap-6">
            <Link
              href="/explore"
              className={`px-3 xl:px-4 py-2 text-[14px] xl:text-[15px] font-medium rounded-xl transition-colors whitespace-nowrap ${
                pathname === "/explore"
                  ? "text-[#F3F4EF] bg-white/[0.08]"
                  : "text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05]"
              }`}
            >
              Explore Items
            </Link>

            {user?.role !== "admin" && (
              <button
                onClick={() => scrollTo("how-it-works")}
                className="px-3 xl:px-4 py-2 text-[14px] xl:text-[15px] font-medium text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                How It Works
              </button>
            )}

            <Link
              href="/map"
              className={`px-3 xl:px-4 py-2 text-[14px] xl:text-[15px] font-medium rounded-xl transition-colors whitespace-nowrap ${
                pathname === "/map"
                  ? "text-[#F3F4EF] bg-white/[0.08]"
                  : "text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05]"
              }`}
            >
              Map
            </Link>

            {/* Citizen Protected Nav Links */}
            {user && user.role !== "admin" && (
              <Link
                href="/my-claims"
                className={`px-3 xl:px-4 py-2 text-[14px] xl:text-[15px] font-medium rounded-xl transition-colors whitespace-nowrap ${
                  pathname === "/my-claims"
                    ? "text-[#F3F4EF] bg-white/[0.08]"
                    : "text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05]"
                }`}
              >
                My Claims
              </Link>
            )}

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 px-3 xl:px-4 py-2 text-[14px] font-semibold text-[#45B58A] bg-[#45B58A]/15 hover:bg-[#45B58A]/25 rounded-xl transition border border-[#45B58A]/35 whitespace-nowrap"
              >
                <Shield className="w-4 h-4 text-[#45B58A]" />
                Admin Dashboard
              </Link>
            )}
          </nav>

          {/* Right Status Indicator & Auth Actions */}
          <div className="hidden sm:flex items-center gap-2 lg:gap-3 xl:gap-4 shrink-0">
            <button
              type="button"
              onClick={handleOpenSearch}
              className="p-2.5 text-[#C4CBC5] hover:text-[#45B58A] hover:bg-[#1D2622] rounded-xl transition cursor-pointer flex items-center justify-center group"
              title="Search items (Ctrl + K)"
              aria-label="Search"
            >
              <Search className="w-[19px] h-[19px] group-hover:scale-110 transition-transform" />
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                {/* In-App Notification Bell */}
                <NotificationBell />

                <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1D2622] border border-[#2B3731] rounded-xl text-xs font-semibold text-[#F3F4EF]">
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-4 h-4 rounded-full object-cover border border-[#45B58A]/50 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserIcon className="w-3.5 h-3.5 text-[#45B58A]" />
                  )}
                  <span className="max-w-[115px] xl:max-w-[170px] truncate font-medium">{user.name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                      user.role === "admin"
                        ? "bg-[#45B58A]/20 text-[#45B58A] border border-[#45B58A]/40"
                        : "bg-[#28322A] text-[#45B58A] border border-[#45B58A]/30"
                    }`}
                  >
                    {user.role === "admin" ? "ADMIN" : "MEMBER"}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-[#A9B0AA] hover:text-rose-400 hover:bg-[#1D2622] rounded-xl transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => handleOpenAuth("login")}
                  className="px-4 py-2 text-[14px] lg:text-[15px] font-medium text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
                <button
                  onClick={() => handleOpenAuth("register")}
                  className="inline-flex items-center justify-center px-4 xl:px-5 py-2.5 text-[14px] font-semibold text-[#0B120E] bg-[#45B58A] hover:bg-[#4ed09e] rounded-xl shadow-sm hover:shadow-[0_0_18px_rgba(69,181,138,0.35)] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  Create Account
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu button & search */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              onClick={handleOpenSearch}
              className="p-2 rounded-xl text-[#C4CBC5] hover:text-[#45B58A] hover:bg-[#1D2622] transition cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            {user && <NotificationBell />}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#A9B0AA] hover:text-[#F3F4EF] hover:bg-[#252B27] transition"
              aria-label="Toggle mobile menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile dropdown drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#383E39] bg-[#151C19] p-4 space-y-3 animate-in slide-in-from-top-2 duration-150">
          <div className="pt-2 space-y-1">
            <Link
              href="/explore"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full px-3 py-2 text-[13px] font-medium text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05] rounded-lg text-left transition"
            >
              Explore Items
            </Link>

            {user?.role !== "admin" && (
              <button
                onClick={() => scrollTo("how-it-works")}
                className="block w-full px-3 py-2 text-[13px] font-medium text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05] rounded-lg text-left transition"
              >
                How It Works
              </button>
            )}

            <Link
              href="/map"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full px-3 py-2 text-[13px] font-medium text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05] rounded-lg text-left transition"
            >
              Map
            </Link>

            {user && user.role !== "admin" && (
              <Link
                href="/my-claims"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full px-3 py-2 text-[13px] font-medium text-[#B2BEB7] hover:text-[#F3F4EF] hover:bg-white/[0.05] rounded-lg text-left transition"
              >
                My Claims
              </Link>
            )}

            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center gap-2 px-3 py-2 text-[13px] font-semibold text-[#45B58A] hover:bg-[#45B58A]/10 rounded-lg text-left transition"
              >
                <Shield className="w-4 h-4 text-[#45B58A]" />
                Admin Dashboard
              </Link>
            )}
          </div>

          {user ? (
            <div className="pt-3 border-t border-[#2B3731] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-[#45B58A]/50 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#1D2622] border border-[#2B3731] flex items-center justify-center shrink-0">
                    <UserIcon className="w-3.5 h-3.5 text-[#45B58A]" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F3F4EF] truncate">{user.name}</p>
                  <p className="text-[10px] font-semibold uppercase text-[#45B58A]">
                    {user.role === "admin" ? "ADMIN" : "MEMBER"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-950/40 hover:bg-rose-950/70 border border-rose-900/50 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="pt-3 border-t border-[#2B3731] flex items-center gap-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAuth("login");
                }}
                className="flex-1 py-2 text-center text-xs font-semibold text-[#B2BEB7] bg-[#1D2622] hover:bg-[#252B27] rounded-xl border border-[#2B3731]"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAuth("register");
                }}
                className="flex-1 py-2 text-center text-xs font-bold text-[#151C19] bg-[#45B58A] hover:bg-[#4EC497] rounded-xl"
              >
                Create Account
              </button>
            </div>
          )}
        </div>
      )}

      {!onOpenSearch && (
        <>
          <SearchModal
            isOpen={internalSearchOpen}
            onClose={() => setInternalSearchOpen(false)}
            items={searchItems}
            onFindMatches={(item) => setSearchMatchItem(item)}
            onClaimItem={(item) => setSearchClaimItem(item)}
            onApplySearch={(q) => {
              router.push(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
            }}
          />
          <MatchesModal
            isOpen={!!searchMatchItem}
            onClose={() => setSearchMatchItem(null)}
            lostItem={searchMatchItem}
            onClaimCandidate={(candidate) => {
              setSearchMatchItem(null);
              const found =
                searchItems.find((i) => (i._id || i.id) === candidate.itemId) ||
                ({
                  id: candidate.itemId,
                  _id: candidate.itemId,
                  title: candidate.title,
                  description: candidate.explanation || "",
                  category: (candidate.category as StoredItemReport["category"]) || "other",
                  brand: candidate.brand,
                  primaryColor: candidate.primaryColor,
                  secondaryColor: "None",
                  campusLocation: candidate.campusZone,
                  specificLocation: candidate.campusZone,
                  dateTime: candidate.dateTime,
                  imageUrls: candidate.imageUrls || [],
                  images: [],
                  reportType: "found",
                  type: "found",
                  status: candidate.status || "open",
                  reporterName: "Sylhet Reporter",
                  contactEmail: "",
                  createdAt: candidate.dateTime || new Date().toISOString(),
                } as StoredItemReport);
              setSearchClaimItem(found);
            }}
          />
          <ClaimModal
            item={searchClaimItem}
            isOpen={!!searchClaimItem}
            onClose={() => setSearchClaimItem(null)}
          />
        </>
      )}

      {!onOpenAuth && (
        <AuthModal
          isOpen={internalAuthOpen}
          onClose={() => setInternalAuthOpen(false)}
          defaultTab={internalAuthTab}
        />
      )}
    </header>
  );
}
