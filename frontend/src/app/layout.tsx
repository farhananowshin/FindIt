import type { Metadata } from "next";
import { Inter, Bricolage_Grotesque, Hanken_Grotesk } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bricolage",
});

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hanken",
});

export const metadata: Metadata = {
  title: "FindIt — Smart Lost & Found Matching Platform | Sylhet",
  description:
    "AI-powered lost and found matching and verification platform for Sylhet. Matches lost and found items by photo, description, location, time, and details with staff-verified ownership handover.",
};

import { AuthProvider } from "../context/AuthContext";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${bricolage.variable} ${hanken.variable} h-full scroll-smooth`}
      suppressHydrationWarning
    >
      <body
        className="font-auth-body min-h-full flex flex-col bg-[#151C19] text-[#F3F4EF] antialiased selection:bg-[#45B58A] selection:text-[#151C19]"
        suppressHydrationWarning
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
