import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { OpsProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
});

const body = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "Guru Nanak Ops Desk",
  description:
    "Front desk & outreach for Guru Nanak Hospital — bookings, camp follow-up, and result status.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} antialiased`}>
        <OpsProvider>
          <Shell>{children}</Shell>
        </OpsProvider>
      </body>
    </html>
  );
}
