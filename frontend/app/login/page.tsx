
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";

// ==========================================
// LOGIN PAGE
// ==========================================

export default function LoginPage() {
  const router = useRouter();

  const { login, isLoading } = useAuth();

  // ========================================
  // 1. FORM STATE
  // ========================================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] = useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const busy = isSubmitting || isLoading;

  const inputClass =
    "w-full rounded-xl border border-[#dce5d8] " +
    "bg-white px-4 py-3 text-[#294735] " +
    "placeholder:text-[#9ba79d] outline-none " +
    "transition focus:border-[#507655] " +
    "focus:ring-2 focus:ring-[#507655]/20 " +
    "disabled:opacity-60";

  // ========================================
  // 2. LOGIN FORM SUBMISSION
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    setError("");

    const cleanEmail = email.trim().toLowerCase();

    // Validate email

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    // Validate password

    if (!password || password.length > 128) {
      setError("Please enter a valid password.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Authenticate using FastAPI

      await login({
        email: cleanEmail,
        password,
      });

      // Navigate to dashboard

      router.replace("/");

    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "";

      if (message === "Failed to fetch") {
        setError(
          "Unable to connect to Lumi Q. Please check whether the backend is running."
        );
      } else {
        setError(
          message ||
          "Unable to sign in. Please try again."
        );
      }

    } finally {
      setIsSubmitting(false);
    }
  }

  // ========================================
  // 3. LOGIN INTERFACE
  // ========================================

  return (
    <main className="min-h-screen bg-[#f3f6ef] text-[#294735]">

      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-2">

        {/* LEFT SIDE - BRANDING */}

        <section className="relative hidden overflow-hidden bg-[#294d38] p-12 text-white lg:flex lg:flex-col lg:justify-between">

          {/* Decorative elements */}

          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 h-96 w-96 rounded-full border border-white/10"
          />

          <div
            aria-hidden="true"
            className="absolute -bottom-32 -left-32 h-[450px] w-[450px] rounded-full bg-white/5"
          />

          {/* Lumi Q brand */}

          <Link
            href="/"
            className="relative z-10 flex items-center gap-3"
          >

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">

              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-7 w-7"
                aria-hidden="true"
              >
                <path d="M20 4C9 4 4 9 4 15c0 3 2 5 5 5 6 0 11-5 11-16Z" />
                <path d="M4 20 15 9" />
              </svg>

            </div>

            <span className="text-3xl font-semibold tracking-tight">
              Lumi Q
            </span>

          </Link>

          {/* Brand content */}

          <div className="relative z-10 max-w-lg">

            <p className="mb-5 text-xs font-medium uppercase tracking-[0.25em] text-[#c2d6bd]">
              Intelligent skincare
            </p>

            <h1 className="text-5xl font-semibold leading-tight xl:text-6xl">
              A little care.
              <br />
              Every day.
              <br />

              <span className="text-[#c2d6bd]">
                A healthier glow.
              </span>

            </h1>

            <p className="mt-6 text-lg leading-relaxed text-white/70">
              Continue exploring your skin,
              discovering ingredients and building
              skincare habits with Lumi Q.
            </p>

            <div className="mt-10 space-y-4">

              {[
                "AI-assisted skin observations",
                "Personalized skincare routines",
                "Explore skincare ingredients",
                "Build consistent daily habits",
              ].map((feature) => (

                <div
                  key={feature}
                  className="flex items-center gap-3"
                >

                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-[#c2d6bd]">
                    ✓
                  </span>

                  <span className="text-sm text-white/85">
                    {feature}
                  </span>

                </div>

              ))}

            </div>

          </div>

          <p className="relative z-10 text-sm text-white/50">
            Skincare powered by curiosity and care.
          </p>

        </section>

        {/* RIGHT SIDE - LOGIN FORM */}

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">

          <div className="w-full max-w-md">

            {/* Mobile branding */}

            <Link
              href="/"
              className="mb-8 block text-3xl font-semibold text-[#294d38] lg:hidden"
            >
              Lumi Q
            </Link>

            {/* Welcome message */}

            <div className="mb-8">

              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#507655]">
                Welcome back
              </p>

              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Continue your glow journey.
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#748277]">
                Sign in to your personalized
                skincare companion.
              </p>

            </div>

            {/* LOGIN FORM */}

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              {/* Error message */}

              {error && (

                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </div>

              )}

              {/* Email field */}

              <div>

                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={busy}
                  className={inputClass}
                />

              </div>

              {/* Password field */}

              <div>

                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium"
                >
                  Password
                </label>

                <div className="relative">

                  <input
                    id="password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    disabled={busy}
                    className={`${inputClass} pr-16`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#507655]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

              </div>

              {/* Login button */}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#426b4e] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#34563e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#426b4e] disabled:cursor-not-allowed disabled:opacity-60"
              >

                {busy ? (

                  <>
                    <span
                      aria-hidden="true"
                      className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white"
                    />

                    {isSubmitting
                      ? "Signing in..."
                      : "Please wait..."}
                  </>

                ) : (

                  <>
                    Sign in
                    <span aria-hidden="true">→</span>
                  </>

                )}

              </button>

            </form>

            {/* Registration link */}

            <div className="mt-7 text-center text-sm text-[#748277]">

              New to Lumi Q?{" "}

              <Link
                href="/register"
                className="font-semibold text-[#426b4e] hover:underline"
              >
                Create an account
              </Link>

            </div>

            {/* Footer */}

            <div className="mt-8 border-t border-[#dce5d8] pt-5 text-center">

              <p className="text-xs leading-relaxed text-[#748277]">
                Lumi Q provides skincare guidance
                and image-based observations,
                not medical diagnosis.
              </p>

              <Link
                href="/"
                className="mt-4 inline-block text-xs font-medium text-[#507655] hover:underline"
              >
                ← Back to Lumi Q
              </Link>

            </div>

          </div>

        </section>

      </div>

    </main>
  );
}
