"use client";

import Link from "next/link";
import { trackLandingCta, type LandingCtaName } from "@/lib/landing-analytics";

interface LandingTrackedLinkProps {
  href: string;
  eventName: LandingCtaName;
  location: string;
  className?: string;
  children: React.ReactNode;
  external?: boolean;
}

export function LandingTrackedLink({
  href,
  eventName,
  location,
  className,
  children,
  external = false,
}: LandingTrackedLinkProps) {
  if (external || href.startsWith("#")) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={() => trackLandingCta(eventName, location)}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link
      href={href}
      onClick={() => trackLandingCta(eventName, location)}
      className={className}
    >
      {children}
    </Link>
  );
}
