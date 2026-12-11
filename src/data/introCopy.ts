/**
 * Editable introductory copy revealed when the enchanted letter opens.
 * Pang can customize these lines freely without touching animation logic.
 */
export interface IntroCopy {
  salutation: string;
  headline: string;
  body: string;
  signature: string;
}

export const INTRO_COPY: IntroCopy = {
  salutation: 'To Curious Wanderers & Recruiters,',
  headline: 'Welcome to Kanlaya Academy',
  body: 'A living portfolio crafted by Kanlayanee Sangnaree (Pang) — where software engineering meets enchanted storytelling.',
  signature: '— Pang & her black cat familiar',
};
