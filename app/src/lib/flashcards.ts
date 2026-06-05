import rawData from "@/data/flashcards.json";

export interface Flashcard {
  id: string;
  scenario: string;
  front: string;
  back: string;
}

export function getFlashcardsByScenario(scenario: string): Flashcard[] {
  return (rawData as Flashcard[]).filter((card) => card.scenario === scenario);
}
