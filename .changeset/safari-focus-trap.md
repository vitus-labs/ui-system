---
"@vitus-labs/elements": patch
"@vitus-labs/hooks": patch
---

Fix the focus trap in Safari (`useFocusTrap` and modal `Overlay`). Safari skips buttons and links on Tab by default, so every second Tab left the dialog. Now Tab and Shift+Tab reach every element, and a radio group counts as one stop, as in other browsers.
