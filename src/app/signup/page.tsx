"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setNotice("Check your email to confirm your account, then sign in.");
      }
    } catch {
      setError("Unable to create account. Please check your configuration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-4">
      <div className="w-full max-w-md rounded-xl border border-[#27272A] bg-[#111114] p-8">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#09090B]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-lg font-semibold">LectureFlow</span>
        </div>

        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Start turning lectures into lasting knowledge.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2.5 text-sm text-[#EF4444]">
            {error}
          </div>
        )}

        {notice && (
          <div className="mt-4 rounded-lg border border-[#22C55E]/40 bg-[#22C55E]/10 px-3.5 py-2.5 text-sm text-[#22C55E]">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-[#A1A1AA]">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Sharma"
              className="mt-1.5 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder-[#A1A1AA]/50 focus:border-[#A3E635] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[#A1A1AA]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              className="mt-1.5 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder-[#A1A1AA]/50 focus:border-[#A3E635] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[#A1A1AA]">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="mt-1.5 w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder-[#A1A1AA]/50 focus:border-[#A3E635] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#A3E635] px-4 py-2.5 text-sm font-semibold text-[#09090B] transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#A1A1AA]">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[#A3E635] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
