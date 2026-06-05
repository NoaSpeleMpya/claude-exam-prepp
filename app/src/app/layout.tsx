import type { Metadata } from "next";
import Nav from "@/components/Nav/Nav";
import styles from "./layout.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Claude Certified Architect Certification Exam Prep",
  description:
    "Interactive study tools for the Claude Certified Architect - Foundations exam",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className={styles.container}>{children}</main>
      </body>
    </html>
  );
}
