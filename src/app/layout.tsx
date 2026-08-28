import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BetIQ — AI Sports Intelligence | Don't Guess. Analyze.",
    template: "%s · BetIQ",
  },
  description:
    "BetIQ combines football data, statistical models and AI to help you understand matches, probability and risk before making your own decision. Kenya-first. M-PESA.",
  keywords: [
    "football analysis", "sports intelligence", "Kenya", "AI football",
    "match predictions", "M-PESA", "statistics",
  ],
  openGraph: {
    title: "BetIQ — Don't Guess. Analyze.",
    description:
      "AI Sports Intelligence for African football fans. Data → Models → Probability → Risk → Intelligence.",
    siteName: "BetIQ",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0F1E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body>{children}</body>
    </html>
  );
}
