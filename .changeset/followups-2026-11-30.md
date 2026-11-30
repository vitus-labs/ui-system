---
"@vitus-labs/unistyle": patch
"@vitus-labs/coolgrid": patch
"@vitus-labs/kinetic": patch
"@vitus-labs/rocketstyle": patch
---

Follow-up fixes:

- **unistyle / coolgrid**: `spaceEvenly` is now mapped to `space-evenly` in `ALIGN_CONTENT_MAP_X` / `ALIGN_CONTENT_MAP_Y`. coolgrid's `contentAlignX="spaceEvenly"` (already allowed by its type) was silently ignored; Element's `alignX` / `alignY` / `content*Align*` props accept it too.
- **unistyle**: theme property types now accept values that `value()` already passed through at runtime — `var(--x)` (also for colors), `clamp()`, `min()`, `max()`, and the `ch`, `cm`, `mm`, `in`, `pt`, `pc` units.
- **kinetic**: with reduced motion, `<Stagger>` / `kinetic().stagger()` fired `onAfterLeave` after the first child left instead of after the last (every child's leave completes synchronously in one commit). It now fires once, after all children.
- **rocketstyle**: the `.attrs()` callback helpers type (`AttrsCb`) named `createElement`, but the runtime passes core's `render` as `helpers.render`. The type now matches the implementation.
