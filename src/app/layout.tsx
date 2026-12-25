import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { GoogleAnalytics } from "@next/third-parties/google";
import { PwaRegister } from "@/components/pwa-register";
import { AuthEventTracker } from "@/components/analytics/auth-event-tracker";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Orbits",
  description:
    "The operating layer for product teams to manage the work that doesn't fit cleanly into JIRA.",
  icons: {
    icon: "/icon-512.png",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    title: "Orbits",
    statusBarStyle: "black-translucent",
  },
};

// PWA installability (spec: Android/iOS "Add to Home Screen"): theme color
// drives the OS status bar / task-switcher chrome around the app once
// installed; kept in sync with the (only) light-theme background token.
export const viewport: Viewport = {
  themeColor: "#f8fafc",
};

// GA4 Measurement ID for the "Orbits app" web stream. This is a public
// identifier (it ships to every browser), so it lives in code rather than a
// secret. Only loaded in production builds so local dev doesn't pollute the
// real numbers. The marketing site (myorbits.in) uses this same ID so a
// visitor's website -> app journey is one session.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID ?? "G-ZP5NH2XXCC";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <TooltipProvider delay={200}>{children}</TooltipProvider>
        <Toaster position="bottom-right" />
        <PwaRegister />
        <AuthEventTracker />
      </body>
      {process.env.NODE_ENV === "production" && <GoogleAnalytics gaId={GA_MEASUREMENT_ID} />}
    </html>
  );
}
