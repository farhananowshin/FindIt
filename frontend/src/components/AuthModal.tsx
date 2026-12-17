"use client";

import React, { useState, useEffect } from "react";
import { X, AlertCircle, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: { type?: string; message?: string }) => void;
          }) => GoogleTokenClient;
        };
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: (
            momentListener?: (notification: {
              isNotDisplayed: () => boolean;
              isSkippedMoment: () => boolean;
              isDismissedMoment: () => boolean;
              getDismissedReason: () => string;
            }) => void
          ) => void;
          renderButton: (parent: HTMLElement, options: object) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: "login" | "register";
}

const INPUT_CLASS =
  "w-full h-11 px-3.5 bg-[#121916] border border-white/[0.11] rounded-xl text-[14px] text-[#F3F4EF] placeholder:text-[#6F7D76] focus:outline-none focus:border-[#45B58A] focus:shadow-[0_0_0_3px_rgba(69,181,138,0.18)] transition-all duration-200";

export default function AuthModal({ isOpen, onClose, defaultTab = "login" }: AuthModalProps) {
  const { login, register, googleLogin } = useAuth();
  const [tab, setTab] = useState<"login" | "register">(defaultTab);

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Sync tab & reset alerts when modal opens
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setTab(defaultTab);
      setError(null);
      setSuccessMsg(null);
      setPassword("");
      setIsGoogleLoading(false);
    }
  }

  // Close modal with Escape key
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  // Dynamically load Google Identity Services (GIS) client script
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (document.getElementById("google-gsi-client")) return;

    const script = document.createElement("script");
    script.id = "google-gsi-client";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, []);

  if (!isOpen) return null;

  const resetAlerts = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const clearAllFields = () => {
    setEmail("");
    setPassword("");
    setName("");
    setStudentId("");
    setPhone("");
    setShowLoginPassword(false);
    setShowRegisterPassword(false);
    setShowOptionalFields(false);
    resetAlerts();
  };

  const handleCloseModal = () => {
    setPassword("");
    setIsGoogleLoading(false);
    resetAlerts();
    onClose();
  };

  const handleTabChange = (newTab: "login" | "register") => {
    resetAlerts();
    setPassword("");
    setTab(newTab);
  };

  const handleGoogleSignIn = () => {
    resetAlerts();

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!googleClientId) {
      setError("Google Sign-In is not configured on this server.");
      return;
    }

    if (!window.google?.accounts) {
      setError("Google Sign-In is still loading. Please wait a second and try again.");
      return;
    }

    setIsGoogleLoading(true);

    if (window.google.accounts.oauth2) {
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: "openid email profile",
          callback: async (tokenResponse) => {
            if (tokenResponse.error) {
              setIsGoogleLoading(false);
              if (tokenResponse.error !== "popup_closed_by_user") {
                setError(tokenResponse.error_description || "Google sign-in was canceled.");
              }
              return;
            }

            if (tokenResponse.access_token) {
              try {
                await googleLogin({ accessToken: tokenResponse.access_token });
                setSuccessMsg("Signed in with Google!");
                setTimeout(() => {
                  clearAllFields();
                  onClose();
                }, 450);
              } catch (err: unknown) {
                const message =
                  err instanceof Error ? err.message : "Failed to authenticate with Google.";
                setError(message);
              } finally {
                setIsGoogleLoading(false);
              }
            } else {
              setIsGoogleLoading(false);
            }
          },
          error_callback: (err) => {
            setIsGoogleLoading(false);
            if (err?.type === "popup_failed_to_open") {
              setError("Google Sign-In popup was blocked. Please allow popups and try again.");
            } else if (err?.type !== "popup_closed") {
              setError(err?.message || "Google sign-in could not be completed.");
            }
          },
        });

        tokenClient.requestAccessToken({ prompt: "select_account" });
        return;
      } catch (err) {
        console.error("Error launching Google OAuth2 token client:", err);
      }
    }

    if (window.google.accounts.id) {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) {
            setError("Google sign-in failed. Please try again.");
            setIsGoogleLoading(false);
            return;
          }
          try {
            await googleLogin({ credential: response.credential });
            setSuccessMsg("Signed in with Google!");
            setTimeout(() => {
              clearAllFields();
              onClose();
            }, 450);
          } catch (err: unknown) {
            const message =
              err instanceof Error ? err.message : "Failed to authenticate with Google.";
            setError(message);
          } finally {
            setIsGoogleLoading(false);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      });

      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          setIsGoogleLoading(false);
          setError("Google Sign-In popup was blocked. Please allow popups or use email.");
        }
      });
      return;
    }

    setIsGoogleLoading(false);
    setError("Google Sign-In is unavailable. Please try again or use email.");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setIsLoading(true);
    try {
      await login({ email: cleanEmail, password });
      setSuccessMsg("Signed in!");
      setTimeout(() => {
        clearAllFields();
        onClose();
      }, 450);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid email or password.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetAlerts();

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);
    try {
      await register({
        name: cleanName,
        email: cleanEmail,
        password,
        studentId: studentId.trim(),
        phone: phone.trim(),
      });
      setSuccessMsg("Account created!");
      setTimeout(() => {
        clearAllFields();
        onClose();
      }, 450);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Registration failed.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const isLoginTab = tab === "login";

  const googleLogo = (
    <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );

  return (
    <div
      onClick={handleCloseModal}
      className="auth-modal-root auth-backdrop-in font-auth-body fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#090D0B]/80 backdrop-blur-md overflow-y-auto"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isLoginTab ? "Sign in" : "Create account"}
        onClick={(e) => e.stopPropagation()}
        className="auth-modal-in relative w-full max-w-[820px] max-h-[92vh] overflow-y-auto md:overflow-hidden md:min-h-[560px] bg-[#1D2622] rounded-2xl border border-white/[0.09] shadow-[0_30px_80px_-18px_rgba(0,0,0,0.88)] flex flex-col md:flex-row text-left text-[#F3F4EF]"
      >
        {/* Top Specular Edge */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#45B58A]/40 to-transparent pointer-events-none z-30" />

        {/* Close Button */}
        <button
          type="button"
          onClick={handleCloseModal}
          className="absolute top-4 right-4 z-40 p-2 text-[#9BA6A0] hover:text-[#F3F4EF] bg-[#121815]/60 hover:bg-[#252B27] border border-white/[0.08] rounded-lg backdrop-blur-sm transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* ======================================================== */}
        {/* LEFT PANE: Sign In                                       */}
        {/* ======================================================== */}
        <div
          className={`w-full md:w-1/2 px-7 py-8 sm:px-10 sm:py-9 flex flex-col justify-between bg-[#1D2622] transition-opacity duration-300 ${
            !isLoginTab ? "md:opacity-0 md:pointer-events-none md:invisible" : "opacity-100 visible"
          } ${isLoginTab ? "block" : "hidden md:flex"}`}
        >
          <div key={isLoginTab ? "login-active" : "login-idle"} className="auth-form-up">
            <h3 className="font-auth-display text-[26px] leading-tight font-bold text-[#F3F4EF] tracking-tight pr-8 md:pr-0">
              Sign in
            </h3>
            <p className="text-[14px] text-[#9BA6A0] mt-1.5">
              Welcome back to FindIt.
            </p>

            {/* Mobile Switcher */}
            <div className="flex md:hidden p-1 mt-5 bg-[#121916] rounded-xl border border-white/[0.08]">
              <button
                type="button"
                onClick={() => handleTabChange("login")}
                className={`flex-1 py-2 text-[13px] font-medium rounded-lg transition cursor-pointer ${
                  tab === "login" ? "bg-[#45B58A] text-[#0B120E]" : "text-[#9BA6A0]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("register")}
                className={`flex-1 py-2 text-[13px] font-medium rounded-lg transition cursor-pointer ${
                  tab === "register" ? "bg-[#45B58A] text-[#0B120E]" : "text-[#9BA6A0]"
                }`}
              >
                Create account
              </button>
            </div>

            {error && isLoginTab && (
              <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-200 text-[13px]">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && isLoginTab && (
              <div className="mt-4 flex items-center gap-2.5 p-3 rounded-xl bg-[#45B58A]/10 border border-[#45B58A]/35 text-[#45B58A] text-[13px] font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Google Sign-In */}
            <div className="mt-6">
              <button
                type="button"
                disabled={isGoogleLoading || isLoading}
                onClick={handleGoogleSignIn}
                className="group w-full h-11 px-4 bg-[#161E1A] hover:bg-[#212C26] hover:-translate-y-0.5 active:translate-y-0 border border-white/[0.14] hover:border-white/[0.24] rounded-xl text-[14px] font-medium text-[#F3F4EF] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_2px_8px_rgba(0,0,0,0.28)] transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {isGoogleLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#45B58A]/30 border-t-[#45B58A] rounded-full animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span className="transition-transform duration-200 group-hover:scale-105">
                      {googleLogo}
                    </span>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 border-t border-white/[0.08]" />
                <span className="text-[12px] text-[#86928B]">or</span>
                <div className="flex-1 border-t border-white/[0.08]" />
              </div>
            </div>

            {/* Email & Password */}
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#D0D7D3] mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[13px] font-medium text-[#D0D7D3]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="text-[12px] font-medium text-[#45B58A] hover:underline cursor-pointer transition"
                  >
                    {showLoginPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  type={showLoginPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className={INPUT_CLASS}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || isGoogleLoading}
                className="w-full h-11 px-4 mt-1 bg-[#45B58A] hover:bg-[#4EC497] hover:-translate-y-0.5 active:translate-y-0 text-[#0B120E] font-semibold text-[14px] rounded-xl shadow-[0_6px_20px_-6px_rgba(69,181,138,0.45)] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#0B120E]/30 border-t-[#0B120E] rounded-full animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>
          </div>

          {/* Demo Accounts */}
          <div className="pt-4 mt-5 border-t border-white/[0.08]">
            <p className="text-[12px] text-[#86928B] mb-2.5">
              Quick demo login
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  resetAlerts();
                  setEmail("admin@campus.edu");
                  setPassword("AdminSecure2026!");
                }}
                className="h-9 px-3 rounded-lg bg-[#121916] hover:bg-[#222C26] border border-white/[0.1] text-[13px] font-medium text-[#D0D7D3] transition cursor-pointer"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAlerts();
                  setEmail("tanvir.syl@gmail.com");
                  setPassword("Student2026!");
                }}
                className="h-9 px-3 rounded-lg bg-[#121916] hover:bg-[#222C26] border border-white/[0.1] text-[13px] font-medium text-[#D0D7D3] transition cursor-pointer"
              >
                Member
              </button>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* RIGHT PANE: Create Account                               */}
        {/* ======================================================== */}
        <div
          className={`w-full md:w-1/2 md:max-h-[92vh] md:overflow-y-auto px-7 py-8 sm:px-10 sm:py-8 flex flex-col justify-between bg-[#1D2622] transition-opacity duration-300 ${
            isLoginTab ? "md:opacity-0 md:pointer-events-none md:invisible" : "opacity-100 visible"
          } ${!isLoginTab ? "block" : "hidden md:flex"}`}
        >
          <div key={!isLoginTab ? "reg-active" : "reg-idle"} className="auth-form-up">
            <h3 className="font-auth-display text-[26px] leading-tight font-bold text-[#F3F4EF] tracking-tight pr-8">
              Create account
            </h3>
            <p className="text-[14px] text-[#9BA6A0] mt-1.5">
              Join FindIt to post or claim items.
            </p>

            {/* Mobile Switcher */}
            <div className="flex md:hidden p-1 mt-5 bg-[#121916] rounded-xl border border-white/[0.08]">
              <button
                type="button"
                onClick={() => handleTabChange("login")}
                className={`flex-1 py-2 text-[13px] font-medium rounded-lg transition cursor-pointer ${
                  tab === "login" ? "bg-[#45B58A] text-[#0B120E]" : "text-[#9BA6A0]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => handleTabChange("register")}
                className={`flex-1 py-2 text-[13px] font-medium rounded-lg transition cursor-pointer ${
                  tab === "register" ? "bg-[#45B58A] text-[#0B120E]" : "text-[#9BA6A0]"
                }`}
              >
                Create account
              </button>
            </div>

            {error && !isLoginTab && (
              <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-200 text-[13px]">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && !isLoginTab && (
              <div className="mt-4 flex items-center gap-2.5 p-3 rounded-xl bg-[#45B58A]/10 border border-[#45B58A]/35 text-[#45B58A] text-[13px] font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Google Sign-Up */}
            <div className="mt-5">
              <button
                type="button"
                disabled={isGoogleLoading || isLoading}
                onClick={handleGoogleSignIn}
                className="group w-full h-11 px-4 bg-[#161E1A] hover:bg-[#212C26] hover:-translate-y-0.5 active:translate-y-0 border border-white/[0.14] hover:border-white/[0.24] rounded-xl text-[14px] font-medium text-[#F3F4EF] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_2px_8px_rgba(0,0,0,0.28)] transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
              >
                {isGoogleLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#45B58A]/30 border-t-[#45B58A] rounded-full animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span className="transition-transform duration-200 group-hover:scale-105">
                      {googleLogo}
                    </span>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-3 my-3.5">
                <div className="flex-1 border-t border-white/[0.08]" />
                <span className="text-[12px] text-[#86928B]">or</span>
                <div className="flex-1 border-t border-white/[0.08]" />
              </div>
            </div>

            {/* Clean Register Form */}
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-[13px] font-medium text-[#D0D7D3] mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-[13px] font-medium text-[#D0D7D3] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[13px] font-medium text-[#D0D7D3]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className="text-[12px] font-medium text-[#45B58A] hover:underline cursor-pointer transition"
                  >
                    {showRegisterPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  type={showRegisterPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className={INPUT_CLASS}
                />
                <p className="text-[12px] text-[#86928B] mt-1">
                  At least 6 characters
                </p>
              </div>

              {/* Optional Phone Number */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowOptionalFields(!showOptionalFields)}
                  className="text-[12px] text-[#9BA6A0] hover:text-[#45B58A] flex items-center gap-1 cursor-pointer transition"
                >
                  {showOptionalFields ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>Phone number (optional)</span>
                </button>

                {showOptionalFields && (
                  <div className="mt-2">
                    <input
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01711-000000"
                      className="w-full h-10 px-3.5 bg-[#121916] border border-white/[0.11] rounded-xl text-[13px] text-[#F3F4EF] placeholder:text-[#6F7D76] focus:outline-none focus:border-[#45B58A] focus:shadow-[0_0_0_3px_rgba(69,181,138,0.18)] transition-all"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading || isGoogleLoading}
                className="w-full h-11 px-4 mt-1 bg-[#45B58A] hover:bg-[#4EC497] hover:-translate-y-0.5 active:translate-y-0 text-[#0B120E] font-semibold text-[14px] rounded-xl shadow-[0_6px_20px_-6px_rgba(69,181,138,0.45)] transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-[#0B120E]/30 border-t-[#0B120E] rounded-full animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <span>Create account</span>
                )}
              </button>
            </form>
          </div>

          <p className="text-[12px] text-[#86928B] text-center pt-4 mt-3 md:hidden">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => handleTabChange("login")}
              className="text-[#45B58A] font-medium hover:underline cursor-pointer"
            >
              Sign in
            </button>
          </p>
        </div>

        {/* ======================================================== */}
        {/* SLIDING PANEL (DESKTOP)                                  */}
        {/* ======================================================== */}
        <div
          className={`hidden md:flex absolute top-0 bottom-0 left-0 w-1/2 z-20 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isLoginTab ? "translate-x-full" : "translate-x-0"
          }`}
        >
          <div className="w-full h-full px-10 py-10 flex flex-col justify-between items-center text-center text-[#F3F4EF] relative overflow-hidden border-x border-white/[0.07] bg-[#121815]">
            {/* Calm ambient Sylhet cityscape motion */}
            <img
              src="/images/sylhet_city_hero.jpg"
              alt=""
              aria-hidden="true"
              className="auth-backdrop-drift absolute inset-0 w-full h-full object-cover object-center opacity-25 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#121815]/85 via-[#121815]/65 to-[#121815]/95 pointer-events-none" />

            {/* Top Location Pill */}
            <div className="relative z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#151C19]/80 border border-white/[0.1] backdrop-blur-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#45B58A] animate-pulse" />
              <span className="text-[12px] font-medium text-[#D0D7D3]">FindIt · Sylhet</span>
            </div>

            {/* Center Editorial Copy & Switch Action */}
            <div key={tab} className="relative z-10 w-full max-w-[265px] space-y-6 my-auto">
              <div className="space-y-2.5">
                {isLoginTab ? (
                  <>
                    <h4 className="auth-panel-step-1 font-auth-display text-[26px] leading-tight font-bold text-[#F3F4EF] tracking-tight">
                      New to FindIt?
                    </h4>
                    <p className="auth-panel-step-2 text-[14px] text-[#B2BEB7] leading-relaxed">
                      Post lost or found items and find matches across Sylhet.
                    </p>
                  </>
                ) : (
                  <>
                    <h4 className="auth-panel-step-1 font-auth-display text-[26px] leading-tight font-bold text-[#F3F4EF] tracking-tight">
                      Have an account?
                    </h4>
                    <p className="auth-panel-step-2 text-[14px] text-[#B2BEB7] leading-relaxed">
                      Sign in to check your posts, claims, and matches.
                    </p>
                  </>
                )}
              </div>

              <div className="auth-panel-step-3">
                {isLoginTab ? (
                  <button
                    type="button"
                    onClick={() => handleTabChange("register")}
                    className="w-full h-11 px-5 rounded-xl bg-[#151C19]/75 hover:bg-[#1D2622] hover:-translate-y-0.5 active:translate-y-0 border border-white/[0.16] hover:border-[#45B58A]/50 text-[#F3F4EF] font-medium text-[14px] transition-all duration-200 cursor-pointer backdrop-blur-sm"
                  >
                    Create account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleTabChange("login")}
                    className="w-full h-11 px-5 rounded-xl bg-[#151C19]/75 hover:bg-[#1D2622] hover:-translate-y-0.5 active:translate-y-0 border border-white/[0.16] hover:border-[#45B58A]/50 text-[#F3F4EF] font-medium text-[14px] transition-all duration-200 cursor-pointer backdrop-blur-sm"
                  >
                    Sign in
                  </button>
                )}
              </div>
            </div>

            <div className="relative z-10 text-[12px] text-[#86928B]">
              Sylhet Community Network
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
