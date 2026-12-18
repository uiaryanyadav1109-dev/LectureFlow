"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { profileUpdateSchema, type ProfileUpdateInput } from "@/lib/validation/profile";

interface ProfileFormProps {
  email: string;
  initialFullName: string;
  initialAvatarUrl: string;
  createdAt: string;
}

export function ProfileForm({
  email,
  initialFullName,
  initialAvatarUrl,
  createdAt,
}: ProfileFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdateInput>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: initialFullName,
      avatarUrl: initialAvatarUrl,
    },
  });

  async function onSubmit(values: ProfileUpdateInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setServerError(payload?.error?.message ?? "Unable to update profile.");
        return;
      }

      toast.success("Profile updated");
      router.refresh();
    } catch {
      setServerError("Network error while updating profile.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Information</CardTitle>
        <CardDescription>
          Manage your display name and avatar. Account email is managed through Supabase Auth.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {serverError && (
          <Alert variant="danger">
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-[#FAFAFA]">
              Email address
            </label>
            <Input id="email" type="email" value={email} disabled />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="fullName" className="block text-sm font-medium text-[#FAFAFA]">
              Full name
            </label>
            <Input
              id="fullName"
              type="text"
              disabled={isSubmitting}
              placeholder="Your name"
              {...register("fullName")}
            />
            {errors.fullName && (
              <p className="text-xs text-[#EF4444]">{errors.fullName.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="avatarUrl" className="block text-sm font-medium text-[#FAFAFA]">
              Avatar URL (optional)
            </label>
            <Input
              id="avatarUrl"
              type="url"
              disabled={isSubmitting}
              placeholder="https://..."
              {...register("avatarUrl")}
            />
            {errors.avatarUrl && (
              <p className="text-xs text-[#EF4444]">{errors.avatarUrl.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="font-mono text-xs text-[#A1A1AA]">
              Member since {new Date(createdAt).toLocaleDateString()}
            </span>
            <Button type="submit" disabled={isSubmitting || !isDirty}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save profile"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
