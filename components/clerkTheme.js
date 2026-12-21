"use client";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { dark } from "@clerk/themes";

/** Makes Clerk's screens (account menu, profile, sign-in) follow the site's light/dark switch. */
export function useClerkAppearance(elements) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";

  return {
    baseTheme: isDark ? dark : undefined,
    variables: {
      colorPrimary: "#5048e5", // same as --primary in globals.css
      borderRadius: "0.75rem",
      colorTextOnPrimaryBackground: "#ffffff",
      ...(isDark && { colorBackground: "#0f1738", colorInputBackground: "#1a2450" }), // same as --card and --ice
    },
    elements: {
      footerActionLink: "text-indigo-600 dark:text-indigo-300 font-semibold",
      ...elements,
    },
  };
}
