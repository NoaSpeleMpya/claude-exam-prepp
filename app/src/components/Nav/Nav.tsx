"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Nav.module.css";

const LINKS = [
  { href: "/summary", label: "Overview" },
  { href: "/quiz", label: "Quizzes" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/statistics", label: "Statistics" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        Claude Certified Architect Certification Exam Prep
      </Link>
      <nav className={styles.nav}>
        {LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className={`${styles.link} ${pathname.startsWith(href) ? styles.active : ""}`}
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
