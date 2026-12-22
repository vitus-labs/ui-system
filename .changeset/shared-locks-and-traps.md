---
"@vitus-labs/hooks": patch
"@vitus-labs/elements": patch
"@vitus-labs/core": patch
---

Fix hooks and `Overlay` that disagreed with each other or with their callers:

- `useScrollLock` and modal `Overlay`s share one lock. Closing them out of order unlocked the page under an open modal and then left it unscrollable.
- `useFocusTrap` and modal `Overlay`s share one stack. A modal opened from a trapped container pinned Tab to its first control, and closing the outer one first moved focus out of the open modal.
- `useControllableState`: when a controlled parent rejects a change, the next functional update starts from the real value.
- `useDebouncedCallback`: `flush()` runs a call that the callback itself scheduled.
- `throttle` / `useThrottledCallback`: an overdue trailing call no longer delivers older arguments after newer ones, a call made by the trailing invocation is not lost, and setting the system clock back does not block calls.
- `Overlay` with `openOn="hover"` closes when the pointer left before React rendered it.
- `Overlay` keeps `id`, `role`, `aria-modal`, `aria-haspopup`, `aria-describedby` and `ref` set on the trigger and content elements. `<div role="listbox">` lost its role.
- `Overlay` positions content once on open. It was measured before `position` was applied, which flipped the alignment and back.
