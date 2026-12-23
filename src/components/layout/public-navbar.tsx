"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useTheme } from "@/components/providers/theme-provider";
import { Button } from "@/components/ui/button";

export function PublicNavbar() {
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="SkillBridge LMS Home">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex" aria-label="Main navigation">
          <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
            Home
          </Link>
          <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
            About Platform
          </Link>
          <Link href="/support" className="text-muted-foreground hover:text-foreground transition-colors">
            Help & Support
          </Link>
          <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
            Privacy
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle dark or light mode"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button asChild variant="default">
            <Link href="/login">Portal Login</Link>
          </Button>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t bg-background px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium">
            <Link href="/" onClick={() => setOpen(false)} className="py-1.5">
              Home
            </Link>
            <Link href="/about" onClick={() => setOpen(false)} className="py-1.5">
              About Platform
            </Link>
            <Link href="/support" onClick={() => setOpen(false)} className="py-1.5">
              Help & Support
            </Link>
            <Link href="/privacy" onClick={() => setOpen(false)} className="py-1.5">
              Privacy Policy
            </Link>
            <div className="flex items-center justify-between pt-2 border-t">
              <Button type="button" variant="outline" size="sm" onClick={toggleTheme}>
                {theme === "dark" ? "Light Mode" : "Dark Mode"}
              </Button>
              <Button asChild size="sm">
                <Link href="/login">Portal Login</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <BrandLogo />
          <p className="mt-2 max-w-md text-xs text-muted-foreground">
            Privacy-first Career Development Skills (CDS) platform for Class 6 to Class 12 students.
            Zero advertising, zero behavioral tracking, school-isolated academic records.
          </p>
        </div>
        <div className="flex flex-wrap gap-5 text-sm text-muted-foreground">
          <Link href="/about" className="hover:text-foreground">
            About
          </Link>
          <Link href="/privacy" className="hover:text-foreground">
            Privacy Policy
          </Link>
          <Link href="/support" className="hover:text-foreground">
            Help & Support
          </Link>
          <Link href="/login" className="hover:text-foreground">
            Login
          </Link>
        </div>
      </div>
    </footer>
  );
}
