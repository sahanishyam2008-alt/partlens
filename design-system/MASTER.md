# PartLens design system

## Intent
A procurement workspace for reviewing evidence and making cost assumptions explicit. Use restrained hierarchy, dense readable tables, and the 3D model as a task surface. Avoid marketing slogans, ornamental gradients, tiny uppercase body text, and decorative animation.

## Brand direction
User requested Kearney purple and black. Accent: #7823DC. Near-black #111111, slate #1E1E1E, white #FFFFFF, and lighter purple #C8A2FF for readable text on dark surfaces. This is a hackathon visual adaptation, not an official Kearney product or logo reproduction.

Reference: https://www.siegelgale.com/case-study/kearney/ describes Kearney's white/slate foundation with purple highlights. Public color reference: https://brandfetch.com/kearney.com. Exact official brand-guideline compliance has not been independently certified.

## Skill application
Applied installed UI UX Pro Max accessibility, typography, semantic-token, SVG-icon, reduced-motion and Three.js orbit guidance. Its design-system searches returned an off-topic Enterprise Gateway marketing layout twice; that layout and suggested blue palette were not adopted. The verified minimal/Swiss dashboard direction and explicit user palette govern this implementation.

## Tokens and hierarchy
One stylesheet (`dist/styles.css`) owns surfaces, semantic colors, spacing, radii, type and interaction states. System sans-serif; tabular financial figures; 14px desktop body, 16px mobile forms; 12px minimum secondary copy. Title 28px, section headings 20px. 4/8px spacing rhythm. 40px desktop controls, 44px touch controls. Surface hierarchy uses borders, not stacked glow effects.

## Interaction rules
- Native buttons, labels and inputs; visible focus; text status labels as well as color.
- Assembly/model controls expose pressed state. Table rows use real buttons.
- Camera preset, incremental rotation and zoom controls complement drag orbit.
- Auto rotation is opt-in, pausable, and stops on focus, hidden state and reduced motion.
- Camera/explosion transitions respect reduced motion; fan animation is decorative and removed.
- 3D rendering pauses offscreen and skips unchanged frames; no per-frame layout reads.
- Preserve synthetic data notices, source lineage, rejected records and cost uncertainty.

## Checks
Verify text contrast, 375px/768px/1440px layouts, long part identifiers, focused controls, selected states, modal dismissal, camera controls and financial invariants. Do not claim formal WCAG certification from these checks.

## Frontend refinement
Keep the purple/black identity. Use an open, horizontal procurement workbench rather than a sidebar and repeated cards. The explorer joins a neutral 3D stage to a charcoal component inspector. Reconciliation pairs a ledger with an evidence sheet; suppliers use a full-width ledger; configuration pairs a two-column option form with an itemized cost estimate; sourcing uses a compact assumptions form and open result sheet. Purple marks selection, key actions and financial results. No decorative UI gradients or animation. Screen artwork is flat black with a purple rule. Keep original data, source lineage, calculations, approval rules, storage and all controls.
