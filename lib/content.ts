import raw from "@/content/birthday.json";

export type PhotoContent = {
  id: string;
  src: string;
  title: string;
  date: string;
  text: string;
  accent: string;
};

export type LetterContent = {
  eyebrow: string;
  title: string;
  salutation: string;
  paragraphs: string[];
  signoff: string;
  signature: string;
};

export type BirthdayContent = {
  site: { title: string; description: string };
  recipient: { name: string };
  sender: { name: string };
  intro: { eyebrow: string; title: string; line: string; cta: string };
  guide: { line: string };
  photos: PhotoContent[];
  letter: LetterContent;
  ending: { eyebrow: string; greeting: string; message: string; signoff: string };
};

/**
 * The single source of truth for every word and photo in the experience.
 * Swap the values in `content/birthday.json` and the 3D scene follows automatically.
 */
export const content = raw as BirthdayContent;

/** Replace {name} / {sender} tokens inside copy strings. */
export function fillTemplate(
  template: string,
  vars: { name?: string; sender?: string } = {},
): string {
  return template
    .replaceAll("{name}", vars.name ?? content.recipient.name)
    .replaceAll("{sender}", vars.sender ?? content.sender.name);
}

export const photoCount = content.photos.length;