import { describe, expect, it } from "vitest";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
} from "@/lib/validation/auth";
import { profileUpdateSchema } from "@/lib/validation/profile";

describe("signUpSchema", () => {
  it("accepts valid registration data", () => {
    const result = signUpSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password1",
      confirmPassword: "Password1",
      acceptTerms: true,
    });
    expect(result.success).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    const result = signUpSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "Password1",
      confirmPassword: "Password2",
      acceptTerms: true,
    });
    expect(result.success).toBe(false);
  });

  it("rejects weak password or unchecked terms", () => {
    const result = signUpSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      password: "short",
      confirmPassword: "short",
      acceptTerms: false,
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires valid email and non-empty password", () => {
    expect(loginSchema.safeParse({ email: "bad-email", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "user@example.com", password: "secret" }).success).toBe(
      true
    );
  });
});

describe("forgotPasswordSchema & resetPasswordSchema", () => {
  it("validates recovery email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "user@example.com" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "invalid" }).success).toBe(false);
  });

  it("validates matching strong reset passwords", () => {
    expect(
      resetPasswordSchema.safeParse({ password: "NewPassword1", confirmPassword: "NewPassword1" })
        .success
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({ password: "NewPassword1", confirmPassword: "Mismatch1" })
        .success
    ).toBe(false);
  });
});

describe("profileUpdateSchema", () => {
  it("accepts valid fullName and https avatarUrl", () => {
    const result = profileUpdateSchema.safeParse({
      fullName: "Maya Verma",
      avatarUrl: "https://example.com/avatar.png",
    });
    expect(result.success).toBe(true);
  });

  it("rejects non-https avatarUrl", () => {
    const result = profileUpdateSchema.safeParse({
      fullName: "Maya Verma",
      avatarUrl: "javascript:alert(1)",
    });
    expect(result.success).toBe(false);
  });
});
