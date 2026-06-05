"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./layout.module.css";

const TABS = [
  { label: "Scenarios", href: "/quiz/scenarios" },
  { label: "Domains", href: "/quiz/domains" },
  { label: "Practice Exam", href: "/quiz/exam" },
];

export default function QuizTabs() {
  const pathname = usePathname();
  return (
    <nav className={styles.tabs}>
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={`${styles.tab}${pathname === tab.href ? " " + styles.tabActive : ""}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
