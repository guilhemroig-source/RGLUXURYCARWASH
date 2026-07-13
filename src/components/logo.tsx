import Image from "next/image";
import Link from "next/link";

type Props = {
  /** Hauteur du logo en px (défaut 44) */
  size?: number;
  /** Pastille blanche derrière le logo (pour fonds sombres) */
  badge?: boolean;
  /** Lien cliquable (href) */
  href?: string;
  className?: string;
};

export function Logo({ size = 44, badge = false, href, className = "" }: Props) {
  const img = (
    <Image
      src="/logo.jpg"
      alt="RG Luxury Car Wash"
      width={600}
      height={600}
      priority
      style={{ height: size, width: "auto" }}
      className="object-contain"
    />
  );

  const content = badge ? (
    <span className="inline-flex items-center justify-center bg-white rounded-xl p-1.5 shadow-sm">
      {img}
    </span>
  ) : (
    img
  );

  if (href) {
    return (
      <Link href={href} className={`inline-flex items-center ${className}`}>
        {content}
      </Link>
    );
  }
  return <span className={`inline-flex items-center ${className}`}>{content}</span>;
}
