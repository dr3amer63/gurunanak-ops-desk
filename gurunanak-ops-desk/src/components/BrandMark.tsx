import Link from "next/link";

type BrandMarkProps = {
  href?: string;
  size?: "sm" | "md";
  light?: boolean;
};

export function BrandMark({ href = "/", size = "md", light = false }: BrandMarkProps) {
  return (
    <Link
      href={href}
      className={`brand-logo ${size === "sm" ? "brand-logo-sm" : ""}`}
      aria-label="Guru Nanak Hospital Ops Desk"
    >
      <img
        src={light ? "/logo-light.png" : "/hospital-logo.png"}
        alt="Guru Nanak Ramgarhia Sikh Hospital"
        width={188}
        height={63}
      />
    </Link>
  );
}
