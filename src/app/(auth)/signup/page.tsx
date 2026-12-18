"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { AuthCard } from "@/components/auth/auth-card";
import { PasswordInput } from "@/components/auth/password-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { signUpSchema, type SignUpInput } from "@/lib/validation/auth";

export default function SignUpPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [successEmail, setSuccessEmail] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  async function onSubmit(values: SignUpInput) {
    setServerError(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes("already registered")) {
          setServerError(
            "An account with this email already exists. Try signing in or resetting your password."
          );
        } else {
          setServerError("Unable to create your account right now. Please try again.");
        }
        return;
      }

      // If email confirmation is disabled in project settings, session exists immediately.
      if (data.session && data.user?.email_confirmed_at) {
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setSuccessEmail(values.email);
    } catch {
      setServerError("Network or configuration error. Please try again.");
    }
  }

  if (successEmail) {
    return (
      <AuthCard
        title="Check your email"
        description="Verify your email address to activate your LectureFlow workspace."
        footer={
          <>
            Already verified?{" "}
            <Link href="/login" className="font-medium text-[#A3E635] hover:underline">
              Sign in
            </Link>
          </>
        }
      >
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>
            We sent a verification link to <span className="font-medium">{successEmail}</span>.
            Please open the link in your inbox before signing in.
          </AlertDescription>
        </Alert>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Create your account"
      description="Start turning lectures into structured study kits."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-[#A3E635] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {serverError && (
        <Alert variant="danger">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="block text-sm font-medium text-[#FAFAFA]">
            Full name
          </label>
          <Input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Aarav Sharma"
            disabled={isSubmitting}
            {...register("fullName")}
          />
          {errors.fullName && (
            <p className="text-xs text-[#EF4444]">{errors.fullName.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-[#FAFAFA]">
            Email address
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            disabled={isSubmitting}
            {...register("email")}
          />
          {errors.email && <p className="text-xs text-[#EF4444]">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-[#FAFAFA]">
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Min 8 chars, letters & numbers"
            disabled={isSubmitting}
            {...register("password")}
          />
          {errors.password && (
            <p className="text-xs text-[#EF4444]">{errors.password.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-[#FAFAFA]">
            Confirm password
          </label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            disabled={isSubmitting}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-[#EF4444]">{errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="flex items-start gap-2.5 text-xs text-[#A1A1AA]">
            <input
              type="checkbox"
              disabled={isSubmitting}
              className="mt-0.5 h-4 w-4 rounded border-[#27272A] bg-[#18181B] accent-[#A3E635]"
              {...register("acceptTerms")}
            />
            <span>
              I agree to the LectureFlow Terms of Service and Privacy Policy for storing my
              account and study workspace data.
            </span>
          </label>
          {errors.acceptTerms && (
            <p className="text-xs text-[#EF4444]">{errors.acceptTerms.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>
    </AuthCard>
  );
}
