import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ITDA Meet",
  description: "A WebRTC video conference frontend for host rooms and invite links.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
