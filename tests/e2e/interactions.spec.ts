import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

test.describe("LectureFlow Interaction & Responsiveness Audit", () => {
  test("landing page has zero dead links, working FAQ accordions, and valid CTAs", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Turn every lecture into lasting knowledge."
    );

    // Ensure no placeholder href="#" links exist
    const deadLinks = await page.locator('a[href="#"]').count();
    expect(deadLinks).toBe(0);

    // Expand and collapse FAQ item
    const firstFaq = page.locator("details").first();
    await expect(firstFaq).not.toHaveAttribute("open", "");
    await firstFaq.locator("summary").click();
    await expect(firstFaq).toHaveAttribute("open", "");
    await firstFaq.locator("summary").click();
    await expect(firstFaq).not.toHaveAttribute("open", "");

    // Verify Start learning CTA navigates cleanly
    const startLink = page.getByRole("link", { name: /Start learning/i }).first();
    await expect(startLink).toHaveAttribute("href", "/signup");

    expect(errors).toEqual([]);
  });

  test("auth pages support password visibility toggle, validation, and navigation", async ({
    page,
  }) => {
    await page.goto("/login");

    const passwordInput = page.locator('input[name="password"]');
    const toggleBtn = page.getByRole("button", { name: /Show password/i });
    await expect(passwordInput).toHaveAttribute("type", "password");
    await toggleBtn.click();
    await expect(passwordInput).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: /Hide password/i }).click();
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Submit empty login form to trigger Zod validation
    await page.getByRole("button", { name: /Sign in/i }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();

    // Navigate to Forgot Password
    await page.getByRole("link", { name: /Forgot password/i }).click();
    await expect(page).toHaveURL(/\/forgot-password/);

    // Navigate to Sign Up
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: /Create your account/i })).toBeVisible();
  });

  test("protected routes redirect unauthenticated users to /login", async ({ page }) => {
    const protectedRoutes = [
      "/dashboard",
      "/lectures",
      "/flashcards",
      "/quizzes",
      "/tutor",
      "/revision",
      "/analytics",
      "/memory",
      "/settings",
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  for (const vp of VIEWPORTS) {
    test(`responsive layout at ${vp.name} has zero horizontal overflow and working mobile nav`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");

      const hasHorizontalOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(hasHorizontalOverflow).toBe(false);

      if (vp.width < 768) {
        const menuBtn = page.getByRole("button", { name: /Open menu/i });
        await expect(menuBtn).toBeVisible();
        await menuBtn.click();
        await expect(page.getByRole("link", { name: /Sign in/i }).last()).toBeVisible();
      }
    });
  }
});
