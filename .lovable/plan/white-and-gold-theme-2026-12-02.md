# White and Gold Theme

## Goal
Apply a consistent white-and-gold visual theme across the public menu, loading screen, account forms, student profile, learning dashboard, and Ask Adjutant while preserving existing behavior and imagery.

## Approach
- Update the shared semantic theme tokens so the app and UI components use white surfaces, gold accents, and readable neutral text in both theme modes.
- Restyle the RMACTS app stylesheet consistently, including navigation, dashboard, materials, profile steps, forms, and loading animation.
- Adjust the photo overlay to remain legible without the current navy cast, then run focused tests and check the preview.

## Technical details
- Keep color definitions centralized in `src/styles.css` and use those tokens throughout `src/rmacts/style.css`.
- Preserve the existing operations-room background, login flows, menu behavior, and assistant behavior.
