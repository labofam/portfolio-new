/**
 * Testimonials (COPY.md §4). PLACEHOLDER content — these exist so the
 * Bench can be built and styled; they are not real quotes and must not
 * ship. Real quotes replace them one for one, three maximum.
 */
export interface Testimonial {
  quote: string;
  name: string; // Martian Mono, uppercase
  role: string;
}

export const testimonials: Testimonial[] = [
  {
    quote: "He owned the design system end to end and made it something the whole team actually used.",
    name: "PLACEHOLDER",
    role: "DESIGN MANAGER",
  },
  {
    quote: "Ammar draws, prototypes and ships. That combination is rare and it moved our team faster.",
    name: "PLACEHOLDER",
    role: "PRODUCT MANAGER",
  },
  {
    quote: "Easy to work with, and he asks the question everyone else skipped.",
    name: "PLACEHOLDER",
    role: "SENIOR DESIGNER",
  },
];
