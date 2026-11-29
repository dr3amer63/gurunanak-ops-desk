import type { Metadata } from "next";
import { Roboto, Yantramanav } from "next/font/google";
import "./globals.css";

const body = Roboto({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "700"],
});

const display = Yantramanav({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "700", "900"],
});

export const metadata: Metadata = {
  title: "Guru Nanak Ops Desk | Guru Nanak Hospital",
  description:
    "Front desk & outreach for Guru Nanak Ramgarhia Sikh Hospital — bookings, camp follow-up, and result status.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${display.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
