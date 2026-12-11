"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Coffee,
  Copy,
  MapPin,
  Phone,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { MenuItemCard } from "@/components/MenuItemCard";
import { SEED_COUPONS, SEED_MENU_ITEMS, SEED_REVIEWS } from "@/lib/menu-data";
import type { CouponDTO, MenuItemDTO, ReviewDTO } from "@/lib/types";
import { useApp } from "@/context/AppContext";

const GALLERY_IMAGES = [
  { src: "/images/hero-cafe.jpg", caption: "Warm Edison Espresso Bar" },
  { src: "/images/gallery-patio.jpg", caption: "Sage Garden Patio" },
  { src: "/images/category-coffee.jpg", caption: "Chikmagalur Single-Estate Brews" },
  { src: "/images/category-bakery.jpg", caption: "Morning French Butter Bakes" },
  { src: "/images/category-desserts.jpg", caption: "Artisan Cheesecakes & Waffles" },
  { src: "/images/category-healthy.jpg", caption: "Fresh Acai & Harvest Bowls" },
];

export default function HomePage() {
  const { notify } = useApp();
  const [items, setItems] = useState<MenuItemDTO[]>(SEED_MENU_ITEMS);
  const [coupons, setCoupons] = useState<CouponDTO[]>(SEED_COUPONS);
  const [reviews, setReviews] = useState<ReviewDTO[]>(SEED_REVIEWS);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Quick review submission
  const [reviewForm, setReviewForm] = useState({
    authorName: "",
    rating: 5,
    comment: "",
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.items)) setItems(d.items);
      })
      .catch(() => {});

    fetch("/api/coupons/validate")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.coupons)) setCoupons(d.coupons);
      })
      .catch(() => {});

    fetch("/api/reviews")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.reviews)) setReviews(d.reviews);
      })
      .catch(() => {});
  }, []);

  const featuredItems = items.filter((i) => i.isFeatured).slice(0, 6);
  const popularCoffees = items
    .filter((i) => i.categorySlug === "coffee" && i.isPopular)
    .slice(0, 3);
  const celebrationCakes = items
    .filter((i) => i.categorySlug === "cakes")
    .slice(0, 6);

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    notify(`Coupon ${code} copied to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewForm),
      });
      const data = await res.json();
      if (res.ok && data.review) {
        setReviews((prev) => [data.review, ...prev]);
        setReviewForm({ authorName: "", rating: 5, comment: "" });
        notify("Thank you for your review!");
      } else {
        notify(data.error || "Please fill out all fields.", "error");
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[82vh] flex items-center">
        <div className="absolute inset-0">
          <img
            src="/images/hero-cafe.jpg"
            alt="Brew & Bliss Café warm interior"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-coffee-950/90 via-coffee-900/75 to-coffee-900/35" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="max-w-2xl space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-caramel/20 border border-caramel/40 text-caramel-200 text-xs font-semibold tracking-wider uppercase backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5" />
              The Cake World &amp; Cafe · Bhatapara · Instant UPI &amp; Table Booking
            </span>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold text-cream leading-[1.12]">
              Where Every Sip{" "}
              <span className="text-caramel-300 italic">Tells a Story</span>
            </h1>

            <p className="text-base sm:text-lg text-cream-200/90 leading-relaxed max-w-xl">
              Discover exceptional coffee, delicious food, and unforgettable moments.
              Reserve your sunlit window table or order fresh bakes online with seamless UPI checkout.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/reservations"
                className="px-6 py-3.5 rounded-2xl bg-caramel hover:bg-caramel-500 text-coffee-950 font-bold text-sm inline-flex items-center gap-2 shadow-soft transition"
              >
                <CalendarDays className="w-4 h-4" />
                Book a Table
              </Link>
              <Link
                href="/menu"
                className="px-6 py-3.5 rounded-2xl bg-cream/95 hover:bg-white text-coffee-900 font-bold text-sm inline-flex items-center gap-2 shadow-soft transition"
              >
                <UtensilsCrossed className="w-4 h-4" />
                Explore Menu
              </Link>
              <Link
                href="/checkout"
                className="px-6 py-3.5 rounded-2xl border border-cream/40 bg-coffee-900/50 hover:bg-coffee-800/70 text-cream font-semibold text-sm inline-flex items-center gap-2 backdrop-blur-md transition"
              >
                Order Now
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 max-w-md text-cream-200/90">
              <div>
                <p className="font-serif text-2xl font-bold text-caramel-300">4.9★</p>
                <p className="text-xs">2,400+ Reviews</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-caramel-300">100%</p>
                <p className="text-xs">Single-Estate Arabica</p>
              </div>
              <div>
                <p className="font-serif text-2xl font-bold text-caramel-300">12 min</p>
                <p className="text-xs">Avg Fresh Prep</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. POPULAR COFFEE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
              Signature Roasts
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream mt-1">
              Popular Coffee Creations
            </h2>
          </div>
          <Link
            href="/menu?category=coffee"
            className="text-sm font-semibold text-coffee-700 dark:text-caramel-300 inline-flex items-center gap-1.5 hover:underline"
          >
            View all coffee <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {popularCoffees.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* 2B. CELEBRATION CAKES SECTION (Bhatapara Cake Shop) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
              100% Eggless &amp; Custom Designs · 0.5 Kg to 2 Kg
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream mt-1">
              Celebration &amp; Birthday Cakes
            </h2>
            <p className="text-sm text-coffee-600 dark:text-cream-200/80 mt-1">
              Same-day &amp; midnight cake delivery in Bhatapara — Black Forest, Truffle, Rasmalai, Red Velvet &amp; Photo Cakes.
            </p>
          </div>
          <Link
            href="/cakes"
            className="px-5 py-2.5 rounded-xl bg-caramel hover:bg-caramel-500 text-coffee-950 text-sm font-bold inline-flex items-center gap-2 self-start sm:self-auto transition"
          >
            Explore All Cakes <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {celebrationCakes.map((item) => (
            <MenuItemCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* 3. FEATURED MENU ITEMS */}
      <section className="bg-coffee-50/70 dark:bg-coffee-900/40 py-16 border-y border-coffee-200/50 dark:border-coffee-800/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-sage-600 dark:text-sage-300">
                Chef &amp; Barista Picks
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream mt-1">
                Featured Menu Highlights
              </h2>
            </div>
            <Link
              href="/menu"
              className="px-5 py-2.5 rounded-xl bg-coffee-700 text-cream text-sm font-semibold hover:bg-coffee-800 transition inline-flex items-center gap-2 self-start sm:self-auto"
            >
              Full 31+ Item Menu <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredItems.map((item) => (
              <MenuItemCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. TODAY'S SPECIAL OFFERS */}
      <section id="offers" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
            Brew Rewards &amp; Savings
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream mt-1">
            Today&apos;s Special Offers
          </h2>
          <p className="text-sm text-coffee-600 dark:text-cream-200/80 mt-2">
            Apply any code at checkout or earn automatic loyalty points with every UPI order.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {coupons.map((coupon) => (
            <div
              key={coupon.id}
              className="rounded-3xl p-6 bg-white dark:bg-coffee-900 border border-caramel-200 dark:border-coffee-700 shadow-card flex flex-col justify-between gap-4 relative overflow-hidden"
            >
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-sage-100 dark:bg-sage-900/40 text-sage-700 dark:text-sage-300">
                  {coupon.isBirthdayOnly
                    ? "Birthday Treat"
                    : coupon.discountType === "PERCENTAGE"
                    ? `${coupon.discountValue}% OFF`
                    : `₹${coupon.discountValue} OFF`}
                </span>
                <h3 className="font-serif text-lg font-bold text-coffee-800 dark:text-cream">
                  {coupon.title}
                </h3>
                <p className="text-xs text-coffee-600 dark:text-cream-200/75 leading-relaxed">
                  {coupon.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopyCoupon(coupon.code)}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-caramel-400 bg-caramel-50/70 dark:bg-coffee-800 text-coffee-800 dark:text-caramel-300 text-xs font-bold flex items-center justify-between hover:bg-caramel-100 dark:hover:bg-coffee-700 transition"
              >
                <span className="font-mono tracking-wider">{coupon.code}</span>
                {copiedCode === coupon.code ? (
                  <Check className="w-4 h-4 text-sage-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ABOUT US */}
      <section
        id="about"
        className="bg-coffee-800 text-cream py-16 border-y border-coffee-700"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="relative rounded-3xl overflow-hidden shadow-2xl h-80 sm:h-96">
            <img
              src="/images/gallery-patio.jpg"
              alt="Brew & Bliss Café garden patio"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-5">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-300">
              Our Craft &amp; Philosophy
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
              Roasted in Small Batches, Crafted for Slow Conversations
            </h2>
            <p className="text-sm sm:text-base text-cream-200/85 leading-relaxed">
              At Brew &amp; Bliss Café, every bean is ethically sourced from shade-grown estates in Chikmagalur, paired with European-style laminated pastries baked fresh at 6:00 AM daily. Whether you&apos;re working from our sunlit window lounge or celebrating over cheesecake on the sage garden patio, we make hospitality effortless.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-coffee-900/60 border border-coffee-700">
                <Coffee className="w-5 h-5 text-caramel-300 mb-2" />
                <p className="font-semibold text-sm">12 Interactive Tables</p>
                <p className="text-xs text-cream-200/70">Indoor, Patio, Window &amp; Couple nooks</p>
              </div>
              <div className="p-4 rounded-2xl bg-coffee-900/60 border border-coffee-700">
                <Sparkles className="w-5 h-5 text-sage-300 mb-2" />
                <p className="font-semibold text-sm">Loyalty &amp; Birthday Perks</p>
                <p className="text-xs text-cream-200/70">Earn points on every order</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CAFÉ GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
            Visual Diary
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-coffee-800 dark:text-cream mt-1">
            Inside Brew &amp; Bliss Café
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {GALLERY_IMAGES.map((img) => (
            <div
              key={img.caption}
              className="group relative rounded-3xl overflow-hidden h-48 sm:h-64 shadow-card"
            >
              <img
                src={img.src}
                alt={img.caption}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-coffee-950/75 via-transparent to-transparent flex items-end p-4">
                <p className="text-cream text-xs sm:text-sm font-semibold">
                  {img.caption}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. CUSTOMER REVIEWS */}
      <section className="bg-coffee-50/70 dark:bg-coffee-900/40 py-16 border-y border-coffee-200/50 dark:border-coffee-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
                  Community Love
                </span>
                <h2 className="font-serif text-3xl font-bold text-coffee-800 dark:text-cream mt-1">
                  What Our Guests Say
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {reviews.slice(0, 4).map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/60 dark:border-coffee-800 shadow-card space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-caramel-500">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      {rev.isVerified && (
                        <span className="text-[11px] font-semibold text-sage-600 dark:text-sage-300 bg-sage-50 dark:bg-sage-900/30 px-2.5 py-0.5 rounded-full">
                          Verified Guest
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-coffee-700 dark:text-cream-200 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                    <p className="text-xs font-bold text-coffee-800 dark:text-caramel-300">
                      — {rev.authorName}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Leave a Review Form */}
            <form
              onSubmit={handleReviewSubmit}
              className="p-6 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200 dark:border-coffee-800 shadow-soft space-y-4 self-start"
            >
              <h3 className="font-serif text-xl font-bold text-coffee-800 dark:text-cream">
                Share Your Experience
              </h3>
              <div>
                <label className="block text-xs font-semibold mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={reviewForm.authorName}
                  onChange={(e) =>
                    setReviewForm((f) => ({ ...f, authorName: e.target.value }))
                  }
                  placeholder="e.g., Priya Nair"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Rating</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, rating: star }))}
                      className="p-1.5 rounded-lg hover:bg-coffee-100 dark:hover:bg-coffee-800"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewForm.rating
                            ? "fill-caramel-400 text-caramel-500"
                            : "text-coffee-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Review</label>
                <textarea
                  required
                  rows={3}
                  value={reviewForm.comment}
                  onChange={(e) =>
                    setReviewForm((f) => ({ ...f, comment: e.target.value }))
                  }
                  placeholder="Tell us about your coffee, meal, or table booking..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-coffee-50 dark:bg-coffee-800 border border-coffee-200 dark:border-coffee-700 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-3 rounded-xl bg-coffee-700 hover:bg-coffee-800 text-cream text-sm font-semibold transition"
              >
                {submittingReview ? "Posting..." : "Submit Review"}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 8. OPENING HOURS & LOCATION WITH GOOGLE MAPS */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          <div className="p-8 rounded-3xl bg-white dark:bg-coffee-900 border border-coffee-200/70 dark:border-coffee-800 shadow-card flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-600 dark:text-caramel-300">
                Visit The Cake World &amp; Cafe
              </span>
              <h2 className="font-serif text-3xl font-bold text-coffee-800 dark:text-cream">
                Opening Hours &amp; Location
              </h2>
              <div className="space-y-3 text-sm text-coffee-700 dark:text-cream-200">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-caramel-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">The Cake World &amp; Cafe</p>
                    <p className="text-coffee-600 dark:text-cream-300/80">
                      Gandhi Mandir Ward, Beside Vishal Mart, Sadar Bazaar, Bhatapara, Chhattisgarh 493118
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-caramel-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p><strong>Monday – Sunday:</strong> 9:30 AM – 11:30 PM</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-caramel-600 shrink-0" />
                  <span>Sadar Bazaar, Bhatapara · Walk-in, Takeaway &amp; Table Reservations</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/reservations"
                className="px-5 py-3 rounded-xl bg-coffee-700 hover:bg-coffee-800 text-cream text-sm font-semibold transition"
              >
                Reserve a Table
              </Link>
              <a
                href="https://maps.app.goo.gl/YiofkyzHAyhWyuWG9"
                target="_blank"
                rel="noreferrer"
                className="px-5 py-3 rounded-xl border border-coffee-300 dark:border-coffee-600 text-sm font-semibold hover:bg-coffee-100 dark:hover:bg-coffee-800 transition"
              >
                Open in Google Maps
              </a>
            </div>
          </div>

          <div className="rounded-3xl overflow-hidden border border-coffee-200 dark:border-coffee-800 shadow-card min-h-[340px]">
            <iframe
              title="The Cake World & Cafe Bhatapara Location"
              src="https://www.google.com/maps?q=21.7355733,81.9431445&z=17&output=embed"
              className="w-full h-full min-h-[340px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
