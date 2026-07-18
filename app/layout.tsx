import { Fira_Code, Fira_Sans } from "next/font/google";
import "./globals.css";
import { MadeWithBadge } from "@/components/made-with-badge/made-with-badge";
import { metadata } from "@/components/root-metadata";
export { metadata }
import ServiceWorkerRegister from "./sw-register";

const firaCode = Fira_Code({
  variable: "--font-heading-raw",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const firaSans = Fira_Sans({
  variable: "--font-body-raw",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <meta name="apple-mobile-web-app-title" content="A.E.M" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className={`${firaCode.variable} ${firaSans.variable} antialiased`}>
        {children}
        <MadeWithBadge />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
