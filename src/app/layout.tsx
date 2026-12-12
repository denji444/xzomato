import type { Metadata } from "next";
import { CartProvider } from "@/components/CartProvider";
import SiteHeader from "@/components/SiteHeader";
import "leaflet/dist/leaflet.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "xzomato — good food, close by",
  description: "Discover Lahore's best local restaurants and get your favourites delivered.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body><CartProvider><SiteHeader />{children}<footer className="site-footer"><span className="brand">xzomato<span>.</span></span><span>Made for good food moments, right here in Lahore.</span></footer></CartProvider></body>
    </html>
  );
}
