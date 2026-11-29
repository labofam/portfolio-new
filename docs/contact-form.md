# Contact form — source of truth

Supersedes the contact-form section of `COPY.md` and the "Contact form" spec in any other brief. If this file and another disagree, this file wins.

## Why it changed

The form asked for Budget and Timeline, both required. The main audience is recruiters and hiring managers. They have neither, so the form was a dead end for the people who matter most. Freelance clients are the third audience. Budget gets asked in Ammar's first reply, in conversation, not in a dropdown.

## Fields (and nothing else)

| Field | Name | Required | Notes |
|---|---|---|---|
| Topic chips | `topic` | No | Radio group. Never required, no default, no error state. |
| Name | `name` | Yes | `autocomplete="name"` |
| Email | `email` | Yes | `type="email"`, `autocomplete="email"` |
| Message | `message` | No | Textarea, `resize: vertical` |
| Honeypot | `company` | n/a | Hidden. Real people never fill it. Keep as is. |

Chip values, exactly: `Hiring` · `Project` · `Something else`.
Chip group legend: `WHAT'S THIS ABOUT` (Martian Mono uppercase, typographic apostrophe in the rendered string).

Removed for good: Budget, Timeline, Link, and the `budgets` / `timelines` arrays.

## Copy (final, do not rewrite)

- Heading: `Here's where to start.` (typographic apostrophe)
- Message label: `Message`
- Message placeholder: `A sentence or two is enough.`
- Submit: `Send`
- Under the submit button, plain selectable text, NOT a link and NOT `mailto:`:
  `Or email me directly: irfan.amar17@gmail.com`
- Success and error text: unchanged.

## Chips

Visually small pill buttons in one row. Hide the radio input, style the label.
Selected: vermilion border, ink text. Unselected: hairline border, graphite text.
Must be keyboard operable with a visible focus state, and the selected chip must be announced to screen readers (use real `input[type=radio]` in a `fieldset` with a `legend`).

## Layout

Chips full width, then Name and Email side by side on desktop, Message full width. Everything stacks on mobile. Check at 380px.

## API: `src/pages/api/contact.ts`

Change only the body and subject:
- Body lines become: `Name`, `Email`, `Topic`, `Message` (Topic empty string if none chosen).
- Subject: `${topic} — ${name}`, falling back to `Message — ${name}` when no topic was chosen.
- Validation stays name + valid email only. Message and topic are never required.
- Leave alone: `TO`, `replyTo`, honeypot check, rate limit, the Resend call, the `from` address.

## Email delivery

Resend, free plan, sender `onboarding@resend.dev`, recipient `irfan.amar17@gmail.com` (the Resend account owner's address, which the test sender requires).
Key lives in `RESEND_API_KEY`: local `.env` (already filled, gitignored) and Vercel env vars (Ammar adds it). Never print, log, commit or paste the key.

## Do not

- Add any field beyond the table above.
- Make the chips required or preselect one.
- Touch `src/scripts/contact.ts` (the overlay behaviour is correct).
- Add `mailto:` anywhere.
- Use Comic CAT for anything in the form except its heading (the `title` utility). Chips, labels, fields and buttons stay Martian Mono and Switzer.
- Change `.env`.

## Verify before reporting

1. Submit with only Name, Email, Message and no chip: must succeed.
2. Submit with a chip: subject starts with the chip value.
3. Whole form at 380px wide.
4. Chips reachable and operable by keyboard; selected state announced.
5. `npm run build` passes.
6. You cannot send a real email in your sandbox if outbound network is blocked. Say so plainly rather than claiming it was tested. Ammar tests on the deployed preview.
