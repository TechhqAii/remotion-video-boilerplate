import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Remotion Video Studio",
  description: "Programmatic video generation with Claude AI + Remotion",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-gray-950 text-white min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
