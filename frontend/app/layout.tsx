
import type { Metadata } from "next";

import "./globals.css";

import { AuthProvider } from "../context/AuthContext";

export const metadata: Metadata = {
  title: "Lumi Q | Your Personal Skincare Companion",

  description:
    "Explore skincare ingredients, build routines and understand basic image observations with Lumi Q.",

  icons: {
    icon: "/lumiq-icon.jpeg",
    shortcut: "/lumiq-icon.jpeg",
    apple: "/lumiq-icon.jpeg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
