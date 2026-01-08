import type { Metadata } from "next";
import { League_Spartan } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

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
      <body
        className={`${leagueSpartan.variable} antialiased`}
        style={{
          backgroundImage: "url('/assets/triangle.png')",
          backgroundSize: 100,
          backgroundRepeat: "repeat",
        }}
      >
        <ThemeProvider>
          <div className="font-sans">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
