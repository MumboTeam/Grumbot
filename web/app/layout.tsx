import type { Metadata } from "next";
import { League_Spartan } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import Navigation from "./components/Navigation";
import PageTransition from "./components/PageTransition";
import Background from "./components/Background";
import { RootProvider } from "fumadocs-ui/provider/next";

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
  openGraph: {
    type: "website",
    url: "https://grum.bot.nu/",
    title: "Grumbot",
    description: "Multi-purpose bot for the Mumbo Jumbo Discord.",
    images: [
      {
        url: "https://grum.bot.nu/assets/grumbot.png",
      },
    ],
  },
  twitter: {
    card: "summary",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={leagueSpartan.variable} suppressHydrationWarning>
      <body className="bg-background font-sans text-foreground antialiased">
        <ThemeProvider attribute="class">
          <RootProvider theme={{ enabled: false }}>
            <Background />
            <div className="flex h-dvh">
              <Navigation />
              <main className="absolute inset-0 grow max-md:mt-16 md:ml-56">
                <PageTransition>{children}</PageTransition>
              </main>
            </div>
          </RootProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
