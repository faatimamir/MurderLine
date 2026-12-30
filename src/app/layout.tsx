import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MurderLine — Every suspect has a story",
  description: "An interactive voice-first detective game. Interrogate suspects, find evidence, and solve The Midnight Murder."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
