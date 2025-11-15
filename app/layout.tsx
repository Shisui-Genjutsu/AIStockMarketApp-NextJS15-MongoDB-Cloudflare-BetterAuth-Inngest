import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ticker - AI Real-Time Stock Market App",
  description: "Track real time stock prices, alerts, and market insights",
  icons: {
    icon: [
      { url: "/assets/images/ticker-logo.png", sizes: "any" },
      { url: "/assets/images/ticker-logo.png", type: "image/png" },
    ],
    apple: [
      { url: "/assets/images/ticker-logo.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: "/assets/images/ticker-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
