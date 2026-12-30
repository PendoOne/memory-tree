export type Stage = "intro" | "awakening" | "exploring" | "finale";

export type ModalState =
  | { type: "photo"; index: number }
  | { type: "letter" }
  | { type: "wish" }
  | { type: "ending" }
  | null;

/** A mutable value shared between React state and GSAP / useFrame loops. */
export type AnimatedNumber = { current: { value: number } };
