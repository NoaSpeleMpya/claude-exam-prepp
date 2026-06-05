"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Flashcard } from "@/lib/flashcards";
import styles from "./FlashcardsClient.module.css";

type Result = "known" | "review";

export default function FlashcardsClient({ cards }: { cards: Flashcard[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [done, setDone] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape") { setShowHelp(false); return; }
      if (e.key === "?") { setShowHelp((v) => !v); return; }
      if (showHelp) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight" && flipped) {
        const next = [...results, "known" as Result];
        setResults(next);
        setFlipped(false);
        if (index + 1 >= cards.length) setDone(true);
        else setIndex(index + 1);
      } else if (e.key === "ArrowLeft" && flipped) {
        const next = [...results, "review" as Result];
        setResults(next);
        setFlipped(false);
        if (index + 1 >= cards.length) setDone(true);
        else setIndex(index + 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipped, index, results, cards.length, showHelp]);

  if (cards.length === 0) {
    return <p className={styles.empty}>No flashcards found for this scenario.</p>;
  }

  function mark(result: Result) {
    const next = [...results, result];
    setResults(next);
    setFlipped(false);
    if (index + 1 >= cards.length) {
      setDone(true);
    } else {
      setIndex(index + 1);
    }
  }

  function restart() {
    setIndex(0);
    setFlipped(false);
    setResults([]);
    setDone(false);
  }

  if (done) {
    const known = results.filter((r) => r === "known").length;
    const review = results.filter((r) => r === "review").length;
    return (
      <div className={styles.endScreen}>
        <h2 className={styles.endTitle}>Session Complete</h2>
        <div className={styles.endStats}>
          <div className={styles.stat}>
            <span className={styles.statNumber + " " + styles.statKnown}>{known}</span>
            <span className={styles.statLabel}>Got it</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNumber + " " + styles.statReview}>{review}</span>
            <span className={styles.statLabel}>Review again</span>
          </div>
        </div>
        <div className={styles.endActions}>
          <button className={styles.btnPrimary} onClick={restart}>
            Study Again
          </button>
          <Link href="/flashcards" className={styles.btnSecondary}>
            All Decks
          </Link>
        </div>
      </div>
    );
  }

  const card = cards[index];
  const progress = ((index) / cards.length) * 100;

  return (
    <div className={styles.container}>
      {showHelp && (
        <div className={styles.modalOverlay} onClick={() => setShowHelp(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span className={styles.modalTitle}>Keyboard Shortcuts</span>
              <button className={styles.modalClose} onClick={() => setShowHelp(false)}>✕</button>
            </div>
            <p className={styles.modalDesc}>
              Flip each card to reveal the answer, then mark it as Got It or Review Again.
              Every card is shown once - your session summary appears at the end.
            </p>
            <ul className={styles.shortcutList}>
              <li><kbd>Space</kbd><span>Flip card</span></li>
              <li><kbd>→</kbd><span>Got It</span></li>
              <li><kbd>←</kbd><span>Review Again</span></li>
            </ul>
          </div>
        </div>
      )}

      <div className={styles.progressRow}>
        <span className={styles.progressText}>
          Card {index + 1} of {cards.length}
        </span>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
        <button
          className={styles.infoBtn}
          onClick={() => setShowHelp((v) => !v)}
          aria-label="Keyboard shortcuts"
        >
          ?
        </button>
      </div>

      <button
        className={`${styles.card} ${flipped ? styles.cardFlipped : ""}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "Show front" : "Reveal answer"}
      >
        <div className={styles.cardInner}>
          <div className={styles.cardFront}>
            <span className={styles.cardSide}>Question</span>
            <p className={styles.cardText}>{card.front}</p>
            <span className={styles.cardHint}>Click to reveal</span>
          </div>
          <div className={styles.cardBack}>
            <span className={styles.cardSide}>Answer</span>
            <p className={styles.cardText}>{card.back}</p>
          </div>
        </div>
      </button>

      {flipped && (
        <div className={styles.actions}>
          <button className={styles.btnReview} onClick={() => mark("review")}>
            Review Again
          </button>
          <button className={styles.btnKnown} onClick={() => mark("known")}>
            Got It
          </button>
        </div>
      )}
    </div>
  );
}
