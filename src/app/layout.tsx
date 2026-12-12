import type { Metadata } from "next";
import "./globals.css";
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export const metadata: Metadata = { title: "ZYVORYN — Creator Streaming Platform", description: "Your creator command centre for live streaming, scheduling, channel connections and analytics.", applicationName: "ZYVORYN", icons: { icon: "/zyvoryn-original.svg", shortcut: "/zyvoryn-original.svg" } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
