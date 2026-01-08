import type { Metadata } from "next";
import { League_Spartan } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import Navigation from "./components/Navigation";
import PageTransition from "./components/PageTransition";
import Background from "./components/Background";

const leagueSpartan = League_Spartan({
  variable: "--font-league-spartan",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    template: "%s - Grumbot",
    default: "Grumbot",
  },
  description: "Multi-purpose bot for the Mumbo Jumbo Discord.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${leagueSpartan.variable} antialiased`}>
        <ThemeProvider>
          <Background />
          <div className="font-sans flex h-dvh">
            <div className="fixed w-56 h-full py-10">
              <Navigation />
            </div>
            <main className="grow ml-56">
              <PageTransition>{children}</PageTransition>
            </main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
