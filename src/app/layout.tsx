import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { AuthProvider } from "@/lib/auth";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav, Topbar } from "@/components/layout/topbar";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--ff-display", display: "swap", weight: ["500", "600", "700", "800"] });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--ff-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--ff-mono", display: "swap", weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: "For Timepass — Stock Market Tracker", template: "%s · For Timepass" },
  description: "Track Indian & global markets, manage your portfolio and watchlist, and read the latest financial news.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1116" },
  ],
};

// Apply saved theme before first paint to avoid a flash.
const themeScript = `(function(){try{var s=JSON.parse(localStorage.getItem('ftp.settings.v1')||'{}');var t=s.theme||'light';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">
        <AuthProvider>
        <StoreProvider>
          <Sidebar />
          <div className="lg:pl-[248px]">
            <Topbar />
            <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12">{children}</main>
          </div>
          <BottomNav />
        </StoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
