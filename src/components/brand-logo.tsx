import Image from "next/image";

interface BrandLogoProps {
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function BrandLogo({
  className = "h-8 w-auto object-contain",
  sizes = "160px",
  priority = false,
}: BrandLogoProps) {
  return (
    <>
      <Image
        src="/logo.png"
        alt="Usaha Pintar OS"
        width={640}
        height={146}
        sizes={sizes}
        className={`brand-logo-light ${className}`}
        priority={priority}
      />
      <Image
        src="/logo-dark.png"
        alt="Usaha Pintar OS"
        width={640}
        height={145}
        sizes={sizes}
        className={`brand-logo-dark ${className}`}
        priority={priority}
      />
    </>
  );
}
