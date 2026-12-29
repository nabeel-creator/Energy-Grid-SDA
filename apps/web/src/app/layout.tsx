import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "National Energy Grid Management & Demand Response Platform",
  description:
    "Simulated academic electricity utility management platform (Project 26).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
