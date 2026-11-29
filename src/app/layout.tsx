import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import GlobalInputFixes from "@/components/GlobalInputFixes";
import { DialogHost } from "@/components/ui/ConfirmDialog";
import SchoolTabBranding from "@/components/SchoolTabBranding";
import { apiUrlForHost } from "@/lib/getApiUrl";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * Each school's domain shows its own name in the browser tab and its own logo
 * as the tab icon. The school info is cached for 10 minutes; if the API can't
 * be reached the generic title is used.
 */
export async function generateMetadata(): Promise<Metadata> {
  const fallback: Metadata = { title: "School Portal", description: "School Management System" };
  try {
    const host = (await headers()).get("host") || "";
    if (!host) return fallback;
    const api = apiUrlForHost(host);
    const res = await fetch(`${api}/api/school/info/`, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return fallback;
    const body = await res.json();
    const info = body?.data ?? body;
    const name: string = (info?.name || "").trim();
    if (!name) return fallback;
    const logo: string = info?.logo ? (String(info.logo).startsWith("http") ? info.logo : `${api}${info.logo}`) : "";
    const pretty = name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
    return {
      title: { default: `${pretty} Portal`, template: `%s | ${pretty}` },
      description: info?.motto || `${pretty} school portal`,
      ...(logo ? { icons: { icon: logo, shortcut: logo, apple: logo } } : {}),
    };
  } catch {
    return fallback;
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          <GlobalInputFixes />
          <DialogHost />
          <SchoolTabBranding />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}