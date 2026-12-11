"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Coffee, KeyRound, Mail, Phone, ShieldCheck, UserPlus } from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, notify } = useApp();

  const [mode, setMode] = useState<"login" | "register" | "otp">("login");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Email/Password state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [birthday, setBirthday] = useState("");

  // OTP state
  const [otpPhone, setOtpPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [sandboxOtpHint, setSandboxOtpHint] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, phone: phone || undefined, birthday: birthday || undefined };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Authentication failed.");
        return;
      }

      await refreshUser();
      notify(`Welcome${data.user?.name ? `, ${data.user.name}` : ""}!`);
      router.push(data.user?.role === "ADMIN" ? "/admin" : "/account");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to send OTP.");
        return;
      }
      setOtpSent(true);
      if (data.devSandboxOtp) {
        setSandboxOtpHint(data.devSandboxOtp);
      }
      notify("6-digit OTP sent to your mobile!");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone, otp: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "OTP verification failed.");
        return;
      }
      await refreshUser();
      notify("Signed in via Mobile OTP!");
      router.push("/account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-soft space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-coffee-700 text-caramel-300 flex items-center justify-center mx-auto">
            <Coffee className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-3xl font-bold text-coffee-800 dark:text-cream">
            Welcome to Brew &amp; Bliss
          </h1>
          <p className="text-xs text-coffee-500 dark:text-cream-300/75">
            Track orders, manage table bookings, and earn loyalty rewards on every sip.
          </p>
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-coffee-100 dark:bg-coffee-800">
          {[
            { id: "login", label: "Email Login", icon: Mail },
            { id: "otp", label: "Mobile OTP", icon: Phone },
            { id: "register", label: "Sign Up", icon: UserPlus },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id as "login" | "register" | "otp");
                  setErrorMsg(null);
                }}
                className={`py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  mode === tab.id
                    ? "bg-coffee-700 text-cream shadow-sm"
                    : "text-coffee-700 dark:text-cream-200"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 text-xs">
            {errorMsg}
          </div>
        )}

        {mode === "otp" ? (
          !otpSent ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Indian Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={otpPhone}
                  onChange={(e) => setOtpPhone(e.target.value)}
                  placeholder="9876543210 or +919876543210"
                  className="w-full px-4 py-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-bold text-sm transition"
              >
                {loading ? "Sending OTP..." : "Send 6-Digit OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {sandboxOtpHint && (
                <div className="p-3 rounded-xl bg-caramel-50 dark:bg-coffee-800 border border-caramel-300 text-xs text-coffee-800 dark:text-caramel-300">
                  <strong>Sandbox Dev OTP:</strong>{" "}
                  <span className="font-mono font-bold">{sandboxOtpHint}</span> (SMS provider not configured)
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Enter 6-Digit OTP sent to {otpPhone}
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full px-4 py-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-center font-mono text-lg tracking-widest"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-bold text-sm transition"
              >
                {loading ? "Verifying..." : "Verify & Sign In"}
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleEmailAuth} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ananya Iyer"
                  className="w-full px-4 py-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-4 py-3 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
              />
            </div>

            {mode === "register" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile (Optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Birthday (For 30% Off)</label>
                  <input
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-coffee-700 hover:bg-coffee-800 text-cream font-bold text-sm transition"
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Sign In"
                : "Create Café Account"}
            </button>
          </form>
        )}

        {/* Google OAuth */}
        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-coffee-200 dark:border-coffee-700" />
          <span className="shrink mx-3 text-[11px] uppercase text-coffee-400">or</span>
          <div className="flex-grow border-t border-coffee-200 dark:border-coffee-700" />
        </div>

        <a
          href="/api/auth/google"
          className="w-full py-3 rounded-2xl border border-coffee-300 dark:border-coffee-700 hover:bg-coffee-50 dark:hover:bg-coffee-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition"
        >
          <ShieldCheck className="w-4 h-4 text-sage-600" />
          Continue with Google
        </a>

        {/* Demo Accounts Helper */}
        <div className="p-4 rounded-2xl bg-coffee-50 dark:bg-coffee-800/70 border border-coffee-200/70 dark:border-coffee-700 space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-coffee-800 dark:text-caramel-300">
            <KeyRound className="w-3.5 h-3.5" />
            Demo Sandbox Accounts
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setEmail("aarav@brewandbliss.in");
                setPassword("BlissCustomer@2026");
              }}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-700 hover:border-caramel font-medium"
            >
              Fill Customer Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setEmail("admin@brewandbliss.in");
                setPassword("BlissAdmin@2026");
              }}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-700 hover:border-caramel font-medium"
            >
              Fill Admin Owner Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
