import type { Metadata } from "next";
import "./globals.css";
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export const metadata: Metadata = { title: "STRYVA — Stream Beyond Limits", description: "The creator streaming workspace. Plan, launch and understand every stream.", applicationName: "STRYVA", icons: { icon: "/stryva-mark.svg", shortcut: "/stryva-mark.svg" } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
