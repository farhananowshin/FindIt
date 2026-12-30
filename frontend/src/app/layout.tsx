import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

export const metadata: Metadata = {
  title: "FindIt — Lost & Found for Sylhet",
  description:
    "Report and recover lost items across Sylhet with photo matching and verified handover.",
};

import { AuthProvider } from "../context/AuthContext";
import ScrollProgressBar from "../components/ScrollProgressBar";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${playfair.variable} h-full scroll-smooth`}
      suppressHydrationWarning
    >
      <body
        className="font-body min-h-full flex flex-col bg-[#F3F0EA] text-[#1E2420] antialiased selection:bg-[#E2F0E4] selection:text-[#0B2B1D]"
        suppressHydrationWarning
      >
        <ScrollProgressBar />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
