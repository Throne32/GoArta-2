"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

const navItems = [
  { href: "/events", label: "Events" },
  { href: "/ai-itinerary", label: "AI Itinerary" },
  { href: "/#about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const showOrganizerSetup = user?.role === "traveler";
  const fullName = [user?.fname?.trim(), user?.lname?.trim()].filter(Boolean).join(" ");
  const accountName = fullName || user?.email || "My account";
  const accountInitial = (user?.fname?.trim()?.[0] || user?.email?.[0] || "?").toUpperCase();

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand-lockup" aria-label="GoArta home">
          <span className="brand-lockup__name">GoArta</span>
          <span className="brand-lockup__place">Salcete · Divar</span>
        </Link>

        <nav className="site-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? "is-active" : ""}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          {user ? (
            <>
              <Link href="/account" className="account-chip" aria-label={`Open account for ${accountName}${fullName ? `, ${user.email}` : ""}`} title={user.email}>
                <span className="account-chip__avatar" aria-hidden="true">{accountInitial}</span>
                <span className="account-chip__text"><strong className="account-chip__desktop-name">{accountName}</strong><strong className="account-chip__mobile-name">{fullName || user.email.split("@")[0]}</strong>{fullName && <small>{user.email}</small>}</span>
              </Link>
              {(user.role === "organizer" || user.role === "admin") && <Link href="/dashboard" className="nav-pill nav-pill--quiet">Organizer Studio</Link>}
              {showOrganizerSetup && <Link href="/organizer/setup" className="nav-pill nav-pill--quiet">Become an organizer</Link>}
              {user.role === "admin" && <Link href="/admin" className="nav-pill nav-pill--quiet">Review desk</Link>}
              <button type="button" onClick={handleLogout} className="nav-pill site-header__signout">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className="nav-pill">
              Sign in <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            className="menu-button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          {user && <Link href="/account" onClick={() => setOpen(false)}>My account</Link>}
          {(user?.role === "organizer" || user?.role === "admin") && <Link href="/dashboard" onClick={() => setOpen(false)}>Organizer Studio</Link>}
          {showOrganizerSetup && <Link href="/organizer/setup" onClick={() => setOpen(false)}>Become an organizer</Link>}
          {user?.role === "admin" && <Link href="/admin" onClick={() => setOpen(false)}>Review desk</Link>}
          {!user && <Link href="/login" onClick={() => setOpen(false)}>Sign in / Create account</Link>}
          {user && <button type="button" onClick={() => { setOpen(false); void handleLogout(); }}>Sign out</button>}
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const [email, setEmail] = useState("");
  const [dispatchStatus, setDispatchStatus] = useState("");
  const subscribe = async (event: FormEvent) => {
    event.preventDefault();
    setDispatchStatus("Joining…");
    const response = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const result = await response.json();
    setDispatchStatus(response.ok ? result.message : result.error);
    if (response.ok) setEmail("");
  };
  return (
    <footer className="site-footer">
      <div className="site-footer__grid">
        <div>
          <Link href="/" className="brand-lockup brand-lockup--footer">
            <span className="brand-lockup__name">GoArta</span>
            <span className="brand-lockup__place">Living Culture of Goa</span>
          </Link>
          <p className="footer-intro">
            Thoughtful cultural journeys shaped around Goa&apos;s music, food, art,
            architecture and village traditions.
          </p>
        </div>
        <div>
          <p className="footer-label">Explore</p>
          <Link href="/events">Upcoming events</Link>
          <Link href="/ai-itinerary">Build an itinerary</Link>
          <Link href="/dashboard">Organizer Studio</Link>
        </div>
        <div>
          <p className="footer-label">GoArta</p>
          <Link href="/#about">Why GoArta</Link>
          <Link href="/login">Member access</Link>
          <Link href="/docs">API documentation</Link>
        </div>
        <div>
          <p className="footer-label">Sunday dispatch</p>
          <p className="footer-copy">A quiet note on gatherings, places and seasonal culture.</p>
          <form className="footer-form" onSubmit={subscribe}>
            <label className="sr-only" htmlFor="dispatch-email">Email address</label>
            <input id="dispatch-email" type="email" placeholder="Email address" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <button type="submit">Join</button>
          </form>
          {dispatchStatus && <small className="footer-status" role="status">{dispatchStatus}</small>}
        </div>
      </div>
      <div className="site-footer__bottom">
        <span>© {new Date().getFullYear()} GoArta</span>
        <span>Panaji · Margão · Divar</span>
      </div>
    </footer>
  );
}

