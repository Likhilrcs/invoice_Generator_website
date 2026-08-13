import { Link } from "@tanstack/react-router";
import { FileText, Mail, Phone, MapPin } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-primary text-primary-foreground">
      <div className="container-x grid gap-10 py-16 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-foreground">
              <FileText className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-semibold">Bahikhata</span>
          </div>
          <p className="mt-4 text-sm text-primary-foreground/70">
            GST-compliant invoicing built for Indian businesses. Simple, fast, audit-ready.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-accent">Product</h4>
          <ul className="mt-4 space-y-2 text-sm text-primary-foreground/80">
            <li>
              <Link to="/features" className="hover:text-accent">
                Features
              </Link>
            </li>
            <li>
              <Link to="/how-it-works" className="hover:text-accent">
                How it works
              </Link>
            </li>
            <li>
              <Link to="/pricing" className="hover:text-accent">
                Pricing
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-accent">Company</h4>
          <ul className="mt-4 space-y-2 text-sm text-primary-foreground/80">
            <li>
              <Link to="/about" className="hover:text-accent">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-accent">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-accent">
            Get in touch
          </h4>
          <ul className="mt-4 space-y-3 text-sm text-primary-foreground/80">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> hello@bahikhata.in
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4" /> +91 98765 43210
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Bengaluru, India
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-primary-foreground/60 md:flex-row">
          <p>© {new Date().getFullYear()} Bahikhata Technologies Pvt. Ltd. All rights reserved.</p>
          <p>Made in India · GSTIN: 29ABCDE1234F1Z5</p>
        </div>
      </div>
    </footer>
  );
}
