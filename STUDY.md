# Vegan filter study — how the study site works

Participant link: `https://tomvetr.github.io/VF/study.html` (version 2: balanced block allocation, survey `klBC2e`).

Version 1 (each participant randomised independently in the browser, survey `9fCd5d`) stays available unchanged at `https://tomvetr.github.io/VF/study_v1.html`.

Demo for screen recordings: `https://tomvetr.github.io/VF/demo.html` (not part of the study). It opens on a short grocery list (vegan bread, vegan cookies, vegan burger, carrots, potatoes) and then shows only the store with the vegan filter. A slim bar on top shows only the shopping list, with a tick on each item once it is in the cart; there is no store name, timer or mistake count. Press Z to make the vegan filter glow (not while typing in the search box). Self-playing mode for recordings: open `demo.html?auto=1` and press P (or add `&delay=3` to start after 3 seconds). A simulated cursor then plays the whole scenario. It searches "vegan bread" (no products found), then "bread", taps a non-vegan bread ("This item is not vegan."), makes the filter glow, turns the filter on and adds a vegan bread. It then finds the other four items, faster, and checks out. The real mouse pointer is hidden meanwhile. The run takes about 45 seconds; `&speed=1.5` makes it about 30. A non-vegan product shows "This item is not vegan." A search containing the word "vegan" (e.g. "vegan bread") finds nothing, because product names don't say vegan. Checkout ends with "Done!" and "Shop again". Nothing is saved, so each reload starts afresh. Add `?lang=zh` or `?lang=he` for Chinese or Hebrew.

Version 2 needs a small database for the shared counter: see `ALLOCATION_SETUP.md`. Until it is set up, the page works but each browser draws its own configuration (`alloc=local`).

Optional link settings:

| Setting | Example | Effect |
|---|---|---|
| `lang` | `?lang=zh` / `?lang=he` | Interface language (default English) |
| `PROLIFIC_PID`, `STUDY_ID`, `SESSION_ID` | added by Prolific | Kept for the whole session and passed on to the survey. `PROLIFIC_PID` is the participant ID; without Prolific the website creates one starting with `gen_` |
| `pid` | `?pid=12345` | Optional: used as `PROLIFIC_PID` when there is no Prolific ID (e.g. simulated participants) |
| `group` | `?group=A` | Force a group (testing only: the configuration is then drawn in the browser, `alloc=local`) |
| `reset` | `?reset=1` | Starts the study over on this device (clears saved progress). Counts as a test session. |
| `test` | `?test=1` | Test session: the configuration comes from the separate test pool, never the live one. Also shows a "Skip store" button in the bottom corner that jumps to the next store. |

Live or test: a session is live only when it carries a real Prolific ID (24 hexadecimal characters) and none of `test`, `reset` or `group`. Everything else is a test session and never uses up live configurations.

Flow: intro → three stores (plain, vegan filter, and either label or category), each with its own shopping list, in the store order and list order the allocation assigns → one question after each store → redirect to the Zoho survey.

During a task, adding any non-vegan product is refused with a "Not vegan" message and counts as a mistake; adding a vegan product that is not on the list is refused with a message that points to the list (which flashes). A store ends when the participant presses Checkout. When all four items are found, a message tells them to press Checkout; if they press it earlier, they are asked to confirm.

- Group A: plain store, vegan filter, vegan label (small tag on the product page).
- Group B: plain store, vegan filter, extra green "Plant-based" department.

## Fields sent to the survey

Every field arrives as a URL parameter. Create a Zoho variable with exactly this name for each one.

General: `PROLIFIC_PID`, `STUDY_ID`, `SESSION_ID`, `group` (A/B), `alt` (label/category), `order` (e.g. `fca` = filter first, then plain, then alternative), `lang`, `total` (seconds on the website), `alloc` (how the configuration was assigned: `live` or `test` from the database, `local` in the browser) and `seq` (the participant's allocation number in that pool; blank for `local`).

Full parameter list and recommended survey questions: see `ZOHO_SETUP.md`.

Per store, with prefix `c_` (plain store), `f_` (vegan filter) and `a_` (label or category):

| Field | Meaning |
|---|---|
| `list` | Which shopping list (1–3) |
| `pos` | Position in the order (1–3) |
| `time` | Seconds from entering the store until Checkout |
| `clicks` | Clicks during the task |
| `pages` | Product pages opened |
| `search` | Searches made |
| `feature` | Filter: times turned on. Category: visits to the Plant-based department. Label: vegan product pages viewed (label seen) |
| `items` | Distinct products in the cart |
| `found` | List items covered by a vegan product (0–4) |
| `nonvegan` | Attempts to add a non-vegan product (mistakes). These are refused with a message, so the cart only ever holds vegan products |
| `offlist` | Attempts to add a vegan product that is not on the shopping list (non-vegan products count as mistakes instead) (refused with a message pointing to the list) |
| `ease` | "How easy was it to find the items?" (1 = very difficult … 7 = very easy; version 1 used a 1–5 scale) |
| `cart` | OSOG product IDs in the cart, separated by `-` |

Example: `c_time`, `f_time`, `a_time`.
