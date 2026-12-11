import Link from "next/link";
import { Coffee, Instagram, Mail, MapPin, Phone, Twitter, Youtube } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-coffee-900 text-cream-100 border-t border-coffee-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-caramel/20 border border-caramel/40 flex items-center justify-center">
              <Coffee className="w-5 h-5 text-caramel-300" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-cream">The Cake World &amp; Cafe</h3>
              <p className="text-xs text-caramel-300 uppercase tracking-widest">Sadar Bazaar · Bhatapara</p>
            </div>
          </div>
          <p className="text-sm text-cream-200/80 leading-relaxed">
            Small-batch Chikmagalur Arabica, handcrafted artisan bakes, cozy garden seating, and seamless UPI dining experiences.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="w-9 h-9 rounded-xl bg-coffee-800 hover:bg-caramel hover:text-coffee-950 flex items-center justify-center transition"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Twitter"
              className="w-9 h-9 rounded-xl bg-coffee-800 hover:bg-caramel hover:text-coffee-950 flex items-center justify-center transition"
            >
              <Twitter className="w-4 h-4" />
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="w-9 h-9 rounded-xl bg-coffee-800 hover:bg-caramel hover:text-coffee-950 flex items-center justify-center transition"
            >
              <Youtube className="w-4 h-4" />
            </a>
          </div>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-caramel-300 mb-4">Explore</h4>
          <ul className="space-y-2.5 text-sm text-cream-200/80">
            <li><Link href="/menu" className="hover:text-caramel-300 transition">Interactive Menu</Link></li>
            <li><Link href="/reservations" className="hover:text-caramel-300 transition">Book a Table</Link></li>
            <li><Link href="/checkout" className="hover:text-caramel-300 transition">Online Ordering &amp; UPI</Link></li>
            <li><Link href="/#offers" className="hover:text-caramel-300 transition">Today&apos;s Special Offers</Link></li>
            <li><Link href="/account" className="hover:text-caramel-300 transition">Loyalty &amp; Account</Link></li>
            <li><Link href="/admin" className="hover:text-caramel-300 transition">Café Owner Dashboard</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-caramel-300 mb-4">Opening Hours</h4>
          <ul className="space-y-2.5 text-sm text-cream-200/80">
            <li className="flex justify-between">
              <span>Mon – Sun</span>
              <span className="font-medium text-cream">9:30 AM – 11:30 PM</span>
            </li>
            <li className="flex justify-between text-sage-300 pt-1">
              <span>Coffee &amp; Cake Happy Hour</span>
              <span className="font-medium">4:00 PM – 6:30 PM</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg font-semibold text-caramel-300 mb-4">Visit Us</h4>
          <ul className="space-y-3 text-sm text-cream-200/80">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-caramel-300 shrink-0 mt-0.5" />
              <span>Gandhi Mandir Ward, Beside Vishal Mart, Sadar Bazaar, Bhatapara, Chhattisgarh 493118</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-caramel-300 shrink-0" />
              <a
                href="https://maps.app.goo.gl/YiofkyzHAyhWyuWG9"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-caramel-300"
              >
                View on Google Maps
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-coffee-800/80 py-5 px-4 text-center text-xs text-cream-200/60">
        © {new Date().getFullYear()} The Cake World &amp; Cafe · Bhatapara, Chhattisgarh · Secured by UPI &amp; Razorpay Gateway.
      </div>
    </footer>
  );
}
