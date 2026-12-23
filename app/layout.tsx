import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Snehal Kolhe — Full-stack Developer",
  description:
    "Snehal Kolhe is a computer engineering student and full-stack developer exploring practical web and AI-powered products.",
};

export const viewport: Viewport = {
  themeColor: "#fbf7f3",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
