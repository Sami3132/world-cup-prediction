"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DevCredit } from "@/components/ui/dev-credit";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import Image from "next/image";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [sent, setSent] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  // Forward a `?redirect=/path` (e.g. from an invite link) through the auth
  // callback so the user lands back where they started after signing in.
  const redirectTo =
    typeof window !== "undefined" ? buildCallbackUrl() : undefined;

  async function onSubmit({ email }: FormValues) {
    setAuthError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) setAuthError(error.message);
    else setSent(email);
  }

  async function signInWithGoogle() {
    setAuthError(null);
    setGoogleLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        // Always show Google's account chooser so the user can pick / switch
        // accounts, instead of silently reusing the active Google session.
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) {
      setAuthError(error.message);
      setGoogleLoading(false);
    }
    // On success the browser is redirected to Google.
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-content flex-col justify-center px-5 pb-10 pt-safe">
      {/* Brand */}
      <div className="mb-10 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl">
          <Image
            src="/FIFA-2026-World-Cup-White-Logo.png"
            alt="World Cup logo"
            width={512}
            height={512}
            className="h-full w-full object-contain"
            priority
          />
        </div>
        <h1 className="font-condensed text-4xl font-extrabold uppercase tracking-tight">
          Welcome
        </h1>
        <p className="mt-1.5 text-sm text-t2">
          Sign in to predict the World Cup 2026.
        </p>
      </div>

      {sent ? (
        <div className="rounded-3xl border border-border-s bg-surface p-6 text-center shadow-glow-green">
          <CheckCircleIcon className="mx-auto h-12 w-12 text-accent" />
          <h2 className="mt-3 font-condensed text-2xl font-bold uppercase tracking-tight">
            Check your inbox
          </h2>
          <p className="mt-2 text-sm text-t2">
            We sent a magic sign-in link to{" "}
            <span className="font-semibold text-text">{sent}</span>. Tap it to
            continue.
          </p>
          <button
            onClick={() => setSent(null)}
            className="mt-5 text-sm font-medium text-accent hover:underline"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <>
          {/* Google */}
          <Button
            variant="ghost"
            fullWidth
            loading={googleLoading}
            onClick={signInWithGoogle}
          >
            <GoogleIcon />
            Continue with Google
          </Button>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium uppercase tracking-widest text-t3">
              or
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          {/* Magic link */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <Input
              label="Email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Button type="submit" fullWidth loading={isSubmitting}>
              Send Email Verification
            </Button>
          </form>

          {authError && (
            <p role="alert" className="mt-3 text-center text-sm text-danger">
              {authError}
            </p>
          )}

          <p className="mt-6 text-center text-xs leading-relaxed text-t3">
            No account needed — signing in creates one. You can pick a username
            next.
          </p>
        </>
      )}

      <DevCredit className="mt-10" />
    </div>
  );
}

/** Build the auth-callback URL, preserving a safe in-app `redirect` target. */
function buildCallbackUrl(): string {
  const base = `${window.location.origin}/auth/callback`;
  const redirect = new URLSearchParams(window.location.search).get("redirect");
  return redirect && redirect.startsWith("/")
    ? `${base}?redirect=${encodeURIComponent(redirect)}`
    : base;
}

/** Google "G" logo (brand asset, not an emoji). */
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}
