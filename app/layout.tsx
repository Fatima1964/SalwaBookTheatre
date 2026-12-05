import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Dangerous Forest | Storybook Reciter",
  description: "Read The Dangerous Forest, explore its four illustrated pages, and record the author's narration.",
  icons: { icon: "/favicon.svg" }
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>{children}</body></html>;
}
