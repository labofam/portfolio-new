# Design audit — ammar portfolio

Reviewed from nine desktop screenshots, 28 November 2026. Visual and content only. Interaction, motion and mobile not assessed.

---

## Verdict

This is not AI slop. That needs saying first, because the rest of this document is a list of problems and it would be easy to read it as a verdict on the whole.

Against the sixteen most-cited markers of generated design, the site avoids nearly all of them. No purple, no gradient anywhere, no permanent dark mode, no Inter, no glass cards, no bento grid, no emoji icons, no rounded corners, no drop shadows, no icon-topped feature triples. The mono uppercase label voice is consistent across every view. The type scale is confident. The accent is used once per screen and it means something. Button radius is zero, which is a deliberate choice almost nobody makes.

The character cannot be generated and visibly was not. That alone puts the site outside the category.

The problems are different, and most of them come from the same root: **the world is not holding together.** The pieces are correct individually and they are not yet in the same space.

---

## Severity one: the concept is not yet working

### 1. The poses are missing

Across six stations the character is the identical standing figure. Same weight on the same foot, same arms, same angle. At the bench he stands. At the workbench he stands. At the door he stands.

This is the single most important finding. The whole premise is a character who responds and belongs to each place. A figure repeated six times without variation is not a character, it is a sticker. Worse, a repeated identical element across sections is itself one of the patterns that reads as generated, because it signals that nothing was decided per instance.

**Fix:** the station poses are not a polish pass, they are the concept. Until they exist the mechanic is not built. Even one pose per station at rough quality would change the read entirely. Start with the bench, because sitting is the clearest departure from standing and proves the idea in one drawing.

### 2. The ground line is gone

A single hairline running the length of the page was specified as the spine, the thing that makes vertical scroll read as a horizontal world. It is visible in only one view, the Trail, where it appears as a curved hill.

In every other view the character's feet end in nothing, the desk legs end in nothing, and the door sits on no floor. Their vertical positions also differ from view to view, so they are not standing on a common plane even implicitly.

**Fix:** restore the continuous hairline and align every object and the character to it. This is one CSS rule and it will do more for the composition than any other single change on this list.

### 3. One empty frame where three thumbnails were specified

Each station shows a single large outlined rectangle, roughly a third of the viewport wide and very tall, with a caption inside it at the bottom left.

Two problems. The quantity is wrong, and the shape is the most frequently cited marker of generated design: a thin grey box drawn around content. An empty one at this size dominates the view.

**Fix:** three thumbnails at a smaller size, and no container. Let the image sit directly on the porcelain with the title in mono beneath it, outside the image. While images are missing, use a filled block at the right ratio rather than an outline, so the placeholder reads as absence rather than as a styled frame.

---

## Severity two: the Scandinavian standard

### 4. The emptiness is not working as negative space

Every view has roughly forty percent of its vertical height unoccupied in the middle. Text sits at the top edge, figures at the bottom, nothing between.

This is the distinction that matters here. Negative space as material means space that is placed, held in tension by what surrounds it. What is on screen now is space that nobody assigned. A Nordic eye reads the first as generosity and the second as an unfinished layout.

**Fix:** stop using full viewport height per station. Compress each to roughly seventy percent and cluster the content so the type, the object, the character and the thumbnails occupy one band together. The openness should come from the horizontal travel, not from vertical gaps.

### 5. The character and the objects are not in the same place

At the workbench there is a visible gap of several hundred pixels between the character and the desk. At the shelf, the bench and the door the same. He is near the object, never at it.

A person at a desk stands close enough to touch it. The gap is the main reason the composition reads as three separate elements rather than one scene.

**Fix:** close the distance. He should overlap the object's footprint, even standing. This costs nothing and does not wait for poses.

### 6. Two drawing systems that do not yet share a space

The objects are flat orthographic line. The character is a textured figure with shading and volume. That contrast was the intention and it is right, but it only works if the two agree about scale, ground and viewing angle. At present the desk reads as a diagram of a desk while the figure reads as a person, and they are in different projections.

**Fix:** align them on the ground line first and check the proportions against the figure. Klint's method applies here literally: measure. A desk surface sits a little above the wrist of a standing adult. Check each object against the figure and adjust the drawing, not the figure.

### 7. Contrast on secondary text looks likely to fail

The mono context lines beneath the frames and the station subtitles appear considerably lighter than the body text. On a light ground they look as though they may fall under the 4.5:1 minimum.

In the Nordic market this is not a refinement. Universal design is a legal requirement in Norway, enforced by a regulator, and the companies you are aiming at have rebuilt entire design systems to meet it. A portfolio that fails contrast is making a statement about the designer.

**Fix:** measure every text colour against the porcelain ground and correct anything under 4.5:1. If a line has to be quiet, make it smaller rather than lighter.

---

## Severity three: details and defaults

### 8. Straight apostrophe in the hero

"what's" uses a vertical typewriter apostrophe rather than a typographic one. At that display size it is visible, and it is the kind of default that signals nobody set the type.

### 9. The sneakers carry a recognisable three-stripe mark

The shoes read clearly as a specific brand. On a character presented as your own work this is both a trademark question and a small contradiction of the claim that everything here is original.

**Fix:** redraw the shoe with your own detail. Two minutes of drawing, and it removes the only element of the figure that is not yours.

### 10. The contact form defaults to the lowest budget bracket

Budget shows "Under 3,000 EUR" and Timeline shows "Now" as pre-selected values. Every inquiry is therefore anchored at the bottom of your range before the person has thought about it, and you lose the signal entirely, because you cannot tell a deliberate answer from an untouched default.

**Fix:** both fields start empty with a neutral prompt and are required.

### 11. Small defaults left in place

The textarea shows the browser resize handle. The Trail call to action uses an arrow glyph. The thumbnail caption sits inside the frame rather than beneath it. None of these matters alone; together they are the texture of something not finished by hand.

---

## Content

### 12. "2M+ USERS" does not belong in that line

The eyebrow reads: `DESIGN SYSTEMS · GENAI · 2M+ USERS · ILLUSTRATION`.

Three of those are things you do. One is a claim about how impressive you are. In a list, that is a category error, and a Swiss or Nordic reader notices the inconsistency before they notice the number.

It is also the one piece of copy on the site that sells rather than states. Janteloven is not a rule you need to obey, but it does describe how that line will be received in Oslo or Copenhagen.

**Fix:** replace it with a fourth capability. `DESIGN SYSTEMS · GENAI · MOTION · ILLUSTRATION` holds the line and loses nothing, because scale belongs in the work itself where it can be shown rather than asserted.

### 13. "Systems, not screens" uses a flagged construction

The "not X, but Y" pattern appears roughly three times more often in generated text than in human writing. "Systems, not screens" is the compressed form of it.

It also breaks across two lines awkwardly in the current layout, landing on "Systems," then "not screens."

**Fix:** state it plainly. "Enterprise software, built as systems." Or simply "Enterprise software."

### 14. The about paragraph contains a triad

"emergency response, public health, finance" is a three-item list, which appears about four times more often in generated text. I wrote that paragraph, so this one is mine to own.

It is defensible, because those are genuinely three domains and the sentence is true. But if you want the paragraph to carry no tells at all, two domains and a specific detail will read more human than three in a row.

### 15. "AI in the loop" is mild jargon

"Work made with AI in the loop" is the one station line that uses a phrase from the industry rather than plain language. Everything else on the site is plain, which makes this one stand out.

**Fix:** "Work I made with AI." Shorter, plainer, and it puts you in the sentence.

---

## What to do first

In order, because the first three change how everything else reads:

1. Restore the ground line and align every element to it
2. Close the gap between the character and each station object
3. Draw one station pose, the bench, and see whether the concept lands
4. Three thumbnails, no outline container
5. Compress the vertical height of each station
6. Measure and fix text contrast
7. Fix the eyebrow line, the "not X but Y" construction, and the apostrophe
8. Clear the form defaults

Items 1, 2, 4, 5, 6, 7 and 8 are build instructions and can go to Claude Code as a batch. Item 3 is yours and is the one that matters most.
