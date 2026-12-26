import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kcrafts Studio | Handmade Purses, Keytags & Custom Crafts",
  description:
    "Carefully created with love for you. Explore cute handmade female purses, charming keytags, and bespoke custom designs in pink, purple, and white.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-[var(--font-nunito)] antialiased selection:bg-pink-200 selection:text-purple-900">
        {children}
      </body>
    </html>
  );
}
