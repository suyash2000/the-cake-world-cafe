import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { CartDrawer } from "@/components/CartDrawer";
import { Footer } from "@/components/Footer";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Cake World & Cafe | Artisan Coffee, Cakes, Table Booking & UPI Ordering",
  description:
    "Where Every Sip Tells a Story. Visit The Cake World & Cafe at Sadar Bazaar, Bhatapara (Chhattisgarh) for specialty coffee, fresh cakes, table reservations, and instant UPI ordering.",
  keywords: [
    "The Cake World and Cafe",
    "The Cake World & Cafe Bhatapara",
    "Cafe Table Booking Bhatapara",
    "Online Food Ordering UPI",
    "Artisan Bakery Chhattisgarh",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased min-h-screen flex flex-col selection:bg-caramel-200 selection:text-coffee-900">
        <AppProvider>
          <Navbar />
          <main className="flex-1 pb-20 md:pb-0">{children}</main>
          <Footer />
          <MobileBottomNav />
          <CartDrawer />
        </AppProvider>
      </body>
    </html>
  );
}
