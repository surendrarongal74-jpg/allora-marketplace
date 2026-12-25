import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "ALLORA Marketplace", description: "Discover agents, tools and workflows for ALLORA." };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }