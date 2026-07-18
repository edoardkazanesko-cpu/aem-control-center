import { Metadata } from "next";

export const metadata: Metadata = {
  title: "A.E.M Control Center",
  description: "GPS attendance tracking — clock-in/out with location, worker map, and offline support for field construction teams.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black",
    title: "A.E.M",
  },
  openGraph: {
    title: "A.E.M Control Center",
    description: "GPS attendance tracking — clock-in/out with location for field teams.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "A.E.M Control Center",
    description: "GPS attendance tracking — clock-in/out with location for field teams.",
  },
};
