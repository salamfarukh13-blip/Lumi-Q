
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";

// ==========================================
// PASSWORD STRENGTH HELPER
// ==========================================

function getPasswordStrength(password: string): number {
  let score = 0;

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  return score;
}

// ==========================================
// REGISTRATION PAGE
// ==========================================

export default function RegisterPage() {
  const router = useRouter();

  const { register, isLoading } = useAuth();

  // ========================================
  // 1. FORM STATE
  // ========================================

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [error, setError] = useState("");

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  // ========================================
  // 2. PASSWORD STRENGTH
  // ========================================

  const strength = getPasswordStrength(password);

  const strengthLabel =
    strength <= 2
      ? "Weak"
      : strength <= 3
      ? "Moderate"
      : "Strong";

  const strengthColor =
    strength <= 2
      ? "bg-red-400"
      : strength <= 3
      ? "bg-amber-400"
      : "bg-[#507655]";

  const busy = isSubmitting || isLoading;

  const inputClass =
    "w-full rounded-xl border border-[#dce5d8] " +
    "bg-white px-4 py-3 text-[#294735] " +
    "placeholder:text-[#9ba79d] outline-none " +
    "transition focus:border-[#507655] " +
    "focus:ring-2 focus:ring-[#507655]/20 " +
    "disabled:opacity-60";

  // ========================================
  // 3. FORM SUBMISSION
  // ========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validate name

    if (cleanName.length < 2 || cleanName.length > 80) {
      setError("Please enter a name between 2 and 80 characters.");
      return;
    }

    // Validate email

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    // Validate password

    if (password.length < 8 || password.length > 128) {
      setError("Your password must contain 8 to 128 characters.");
      return;
    }

    // Confirm password

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Send registration request to FastAPI

      await register({
        name: cleanName,
        email: cleanEmail,
        password,
      });

      // Registration successful:
      // AuthContext has saved the session.

      router.replace("/");
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // ========================================
  // 4. REGISTRATION INTERFACE
  // ========================================

  return (
    <main className="min-h-screen bg-[#f3f6ef] text-[#294735]">

      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-2">

        {/* LEFT SIDE - BRAND SECTION */}

        <section className="relative hidden overflow-hidden bg-[#294d38] p-12 text-white lg:flex lg:flex-col lg:justify-between">

          {/* Decorative botanical circles */}

          <div
            aria-hidden="true"
            className="absolute -right-24 -top-24 h-96 w-96 rounded-full border border-white/10"
          />

          <div
            aria-hidden="true"
            className="absolute -bottom-32 -left-32 h-[450px] w-[450px] rounded-full bg-white/5"
          />

          {/* Brand */}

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

          {/* Main brand content */}

          <div className="relative z-10 max-w-lg">

            <p className="mb-5 text-xs font-medium uppercase tracking-[0.25em] text-[#c2d6bd]">
              Intelligent skincare
            </p>

            <h1 className="text-5xl font-semibold leading-tight xl:text-6xl">
              Your skin.
              <br />
              Your journey.
              <br />
              <span className="text-[#c2d6bd]">
                Your Lumi Q.
              </span>
            </h1>

            <p className="mt-6 text-lg leading-relaxed text-white/70">
              Understand your skin, explore ingredients,
              discover personalized skincare routines and
              build healthier daily habits.
            </p>

            <div className="mt-10 space-y-4">

              {[
                "AI-assisted skin observations",
                "Personalized skincare routines",
                "Ingredient insights",
                "Track your skincare journey",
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

        {/* RIGHT SIDE - REGISTRATION FORM */}

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">

          <div className="w-full max-w-md">

            {/* Mobile branding */}

            <Link
              href="/"
              className="mb-8 flex items-center gap-2 text-3xl font-semibold text-[#294d38] lg:hidden"
            >
              Lumi Q
            </Link>

            <div className="mb-7">

              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#507655]">
                Start your journey
              </p>

              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Begin your glow journey.
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-[#748277]">
                Create your Lumi Q account and discover
                skincare that understands you.
              </p>

            </div>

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

              {/* Full name */}

              <div>

                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium"
                >
                  Full name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={80}
                  required
                  disabled={busy}
                  className={inputClass}
                />

              </div>

              {/* Email address */}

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
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={busy}
                  className={inputClass}
                />

              </div>

              {/* Password */}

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
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    disabled={busy}
                    className={`${inputClass} pr-16`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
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

                {/* Password strength indicator */}

                {password.length > 0 && (
                  <div className="mt-3">

                    <div className="flex gap-1.5">

                      {[1, 2, 3, 4, 5].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            level <= strength
                              ? strengthColor
                              : "bg-[#dce5d8]"
                          }`}
                        />
                      ))}

                    </div>

                    <p className="mt-2 text-xs text-[#748277]">
                      Password strength: {strengthLabel}
                    </p>

                  </div>
                )}

                <p className="mt-2 text-xs text-[#748277]">
                  Use at least 8 characters. A longer,
                  unique password is recommended.
                </p>

              </div>

              {/* Confirm password */}

              <div>

                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-sm font-medium"
                >
                  Confirm password
                </label>

                <div className="relative">

                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    value={confirmPassword}
                    onChange={(e) =>
                      setConfirmPassword(e.target.value)
                    }
                    placeholder="Confirm your password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    disabled={busy}
                    className={`${inputClass} pr-16`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(
                        (previous) => !previous
                      )
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#507655]"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>

                </div>

                {confirmPassword.length > 0 &&
                  password !== confirmPassword && (
                    <p className="mt-2 text-xs text-red-600">
                      Passwords do not match.
                    </p>
                  )}

                {confirmPassword.length > 0 &&
                  password === confirmPassword && (
                    <p className="mt-2 text-xs text-[#507655]">
                      ✓ Passwords match.
                    </p>
                  )}

              </div>

              {/* Submit button */}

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
                      ? "Creating your account..."
                      : "Please wait..."}
                  </>
                ) : (
                  <>
                    Create my account
                    <span aria-hidden="true">→</span>
                  </>
                )}

              </button>

            </form>

            {/* Login navigation */}

            <div className="mt-7 text-center text-sm text-[#748277]">
              Already have an account?{" "}

              <Link
                href="/login"
                className="font-semibold text-[#426b4e] hover:underline"
              >
                Sign in
              </Link>

            </div>

            <div className="mt-8 border-t border-[#dce5d8] pt-5 text-center">

              <p className="text-xs leading-relaxed text-[#748277]">
                Lumi Q provides skincare guidance and
                image-based observations, not medical
                diagnosis.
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
