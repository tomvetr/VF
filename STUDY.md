# Vegan filter study — how the study site works

Participant link: `https://tomvetr.github.io/VF/study.html` (version 2: balanced block allocation, survey `yjBCG6`).

Version 1 (each participant randomised independently in the browser, survey `9fCd5d`) stays available unchanged at `https://tomvetr.github.io/VF/study_v1.html`.

Demo for screen recordings: `https://tomvetr.github.io/VF/demo.html` (not part of the study). It opens on a short grocery list (vegan bread, vegan cookies, vegan burger) and then shows only the store with the vegan filter. A slim bar on top shows only the shopping list, with a tick on each item once it is in the cart; there is no store name, timer or mistake count. Press Z to make the vegan filter glow (not while typing in the search box). Press X to clear the search box and start typing a new search. Press R to restart: the cart is emptied, the filter turned off, the page goes back to Home and the grocery list appears again (refreshing the page does the same). Self-playing mode for recordings: open `demo.html?auto=1` and press P (or add `&delay=3`). A simulated cursor moves at human pace and types one letter at a time. It searches "vegan bread" (nothing), circles in annoyance, then searches "bread". It opens Bunny Bread and double-clicks "whey" in the ingredients, then does the same for "milk" in Arnold Whole Grains. The filter glows and is switched on ("The entire supermarket is now vegan! 🌱"). The rest of the list is searched by keyboard and clicked, confetti celebrates the full cart, and Checkout ends on "Done!". About 60 seconds; `&speed=1.3` is faster. The real pointer is hidden meanwhile. The demo catalogue differs slightly from the study (set in `build_osog.py`, demo only): searching "cookie" with the filter on finds exactly 5 vegan cookies (Enjoy Life ×2, Back to Nature ×2, Archway Gingersnap), and "burger" finds 6 vegan burgers, including Beyond Meat Beast Burger and Amy's California Veggie Burger. All demo products and photos come from the OSOG catalogue.

Version 2 uses a small database (Supabase) for the shared allocation counter only (the backup of the survey data is switched off): see `DATABASE_SETUP.md`. Until it is set up, or when it does not answer within 5 seconds, each browser draws its own configuration (`alloc=local`), with no error screen. A daily GitHub job keeps the free project from pausing.

## Settings page (`mod.html`)

`https://tomvetr.github.io/VF/mod.html` (not linked from the site, `noindex`) changes three settings, stored in `config.json` at the repository root:

| Setting | `config.json` | Default | Effect |
|---|---|---|---|
| Clickable shopping list | `listClick` | `false` | On: the items of the shopping list in the task bar are buttons; clicking one searches for the item in the participant's language (Vegan milk → "milk"), and the click counts as a search (`_search`). Clicking the item whose results are already shown shows them again from the top. Off: the list is a reminder only. Never clickable during the guide. |
| Quick guide | `guide` | `true` | Optional: on, a "Guide" button next to the timer in every store opens the quick guide; the timer stops, the cart is kept, and the participant returns to the same page. Not recorded. Off: no button. |
| Follow-up survey link | `survey` | `https://survey.zohopublic.eu/zs/yjBCG6` | Where the study sends participants at the end, with all the data as parameters (joined with `&` if the link already has a `?`). Must start with `https://`; anything else is ignored and the default is used. |
| Study database | `db` (`url`, `key`) | empty | The Supabase project URL and its public (publishable / anon) key, for the allocation. A secret or service_role key is ignored by the study and refused by the settings page, which also refuses to save a database that does not answer `vf_status`. |

- study.html reads `config.json` on every load (bypassing caches, up to 5 s). On a first visit the consent screen shows at once while the settings load in the background. The allocation is asked for only after "I agree" (nothing goes to the database before consent); the consent screen stays up to 0.6 s while it arrives, then "Preparing the study…" appears (a returning participant sees it if loading takes longer than 0.6 s). At the end of the third store the slot is marked finished; unfinished slots are given to the next participant after 40 minutes (see DATABASE_SETUP.md). If it is missing or unreadable, the defaults apply. Opened as a local file, it always uses the defaults.
- `listClick` and `guide` are saved with the session when it starts: a participant keeps the settings they started with, even after a reload. The survey link is read on every load.
- In a link, `listclick=0/1` and `guide=0/1` override `config.json` (e.g. `study.html?test=1&reset=1&listclick=1&guide=0`); the settings page's "Try these settings" button opens such a link.
- Saving: the page writes `config.json` through the GitHub API to the branch GitHub Pages serves the site from (`claude/vegan-filter-prototype-9uw7pq`), then copies it to `main`, with a fine-grained token (only `tomvetr/VF`, Contents: read and write) that the researcher pastes; it is kept only in that browser. The page then waits until the site serves the new file (usually about a minute). Without a token, the page shows the JSON to paste into `config.json` on GitHub. It also lists the change history of `config.json` (dates of every change), the participant and test links, the study design, the 53 survey variable names and tips for reading the data.
- The settings a participant had are not sent to the survey; use the change history to match them by date.
- Because the settings page commits to both branches, fetch and merge them before pushing changes made elsewhere.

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

Flow: intro (short; the details are on the Additional information page) → the stores. Optional quick visual guide: a Guide button next to the timer in each store opens it (the timer stops, the participant's cart is kept, and afterwards they are back on the same page; the button can be switched off on the settings page). The guide has a practice shopping list of one item, "Vegan pasta" (on no real list), in 4 stages. Each stage plays its own short animation and then waits: nothing moves on by itself; Next or → goes to the next stage, Back or ← to the one before, and each stage starts from the same scene whichever way you arrive (Back replays it). 1. Your shopping list: only the words "Vegan shopping list: Vegan pasta" are highlighted (not the whole row with the timer and mistakes). 2. Search for the item: a cursor clicks the search box, "pasta" (意大利面, פסטה) is typed, a second later Enter is pressed (an Enter key pops up) and the results appear (the search box stays highlighted, not the results). 3. Check the ingredients: the first result, Bechtle egg pasta ("Durum Wheat Semolina, Eggs."), is highlighted; a second later the cursor clicks it, its product window opens, and a second later "Eggs" is highlighted (it pops twice, then blinks very mildly) with a red line: this pasta contains eggs, so it is not vegan. 4. Add a vegan product: the cursor closes the window, the second result is highlighted and a second later clicked, Alma's organic farfalle ("Organic Whole Wheat Durum Semolina."), two seconds later its ingredients turn green with "No animal ingredients: this pasta is vegan", and the cursor clicks Add to cart, which turns green and says "✓ Added"; the stage ends there, with the product window still open (the list is not highlighted again); ends on "Got it". In the guide the pasta search shows the pasta shelf with these two products first. On Next from stage 3, the egg pasta window and the box stay exactly where they are (stages 3 and 4 share one box size and place). The guide box stays in one place for the whole stage and keeps one size (room is kept for its status line): at the start of each stage it is put where it covers nothing the stage highlights or clicks (the list, the search box, the product picture), first choice just under the shopping list; only its pointer moves: a white triangle from the box's edge to the highlight's edge, which stretches (and widens a little) when the highlight moves farther away during a stage, and is not drawn when the highlight touches the box. Product windows open in the free space above or below the box (on phones the picture shrinks if needed, and the ingredient list is always in view). Short screens get a more compact box. With a keyboard the box says in grey "Press → for next" (← in Hebrew); it is hidden on touch screens. The store is dimmed around a highlighted spotlight and a "Skip guide" link; nothing on the page can be clicked meanwhile; the guide's practice cart is emptied when the guide ends, and the participant's own cart comes back. Everywhere except the demo: every button looks pushed in when it is clicked (mouse, touch or keyboard; Enter in the search box pushes the Search button, and the guide's cursor clicks do the same), and a product window's "Add to cart" turns green and says "✓ Added" (✓ 已加入, ✓ נוסף) once the product is really in the cart; a blocked add (not vegan, or not on the list) leaves it as it was, and it goes back to "Add to cart" if the product is taken out → three stores (plain, vegan filter, and either label or category), each with its own shopping list, in the store order and list order the allocation assigns (the shopping list is not highlighted again when the first store starts; the vegan filter or Plant-based category still glows briefly in its store; when every item on the list is in the cart, Checkout glows, and again every 6 seconds until it is clicked; it stops if an item is taken out and starts again when the list is complete) → one question after each store → redirect to the Zoho survey.

Phones (up to 760 px wide, study only, not the demo): the task bar's first line is one row: "1/3", a short store name (Regular store, Vegan filter, Vegan labels, Vegan category; the explanation is on the store's start screen), the timer, mistakes and the Guide button. Once the participant scrolls down (past 90 px) only the shopping list stays; the first line comes back near the top (under 20 px). The home page's categories are one row that scrolls sideways; the tab bar is 44 px; the Checkout bar holds only Checkout (no language menu; it is on the start screens).

During a task, adding any non-vegan product is refused with a "Not vegan" message and counts as a mistake; adding a vegan product that is not on the list is refused with a message that points to the list (which flashes). A store ends when the participant presses Checkout. When all four items are found, a message tells them to press Checkout and the Checkout button glows 3 times; if they press it earlier, they are asked to confirm, and the timer is paused while that question is open (the recorded time leaves it out). By default the shopping list in the task bar is a reminder only: its items cannot be clicked (with the "Clickable shopping list" setting on, clicking an item searches for it; see Settings page).

- Group A: plain store, vegan filter, vegan label (small tag on the product page).
- Group B: plain store, vegan filter, extra green "Plant-based" department.

Shopping lists and store: every list has one plant-based item with 4 vegan options, one plant-based item with 8, and two other items with 8 each, so the three lists offer the same amount of choice. Each item has 5 non-vegan products for every vegan one (8 vegan + 40 non-vegan, or 4 + 20). The exceptions are burgers and chocolate milk, with 19 non-vegan each: that is every non-vegan burger and chocolate milk in the product database.

| List | Plant-based, 8 vegan | Plant-based, 4 vegan | Other items, 8 vegan each |
|---|---|---|---|
| 1 | milk (plain plant milks: almond, soy, coconut, cashew, hemp) | sausage | bread, chocolate |
| 2 | burger | yogurt | cookies, cereal |
| 3 | ice cream (dairy-free frozen desserts) | chocolate milk | crackers, granola bar |

- Each list is shown in the same fixed order for everyone: the plant-based item with 8 options first, the one with 4 options second, then the other two (list 1: milk, sausage, bread, chocolate; list 2: burger, yogurt, cookies, cereal; list 3: ice cream, chocolate milk, crackers, granola bar). Which list goes with which store is balanced by the allocation.

- An item counts any product of its kind (e.g. any yogurt counts as yogurt). Milk and chocolate milk are separate items: chocolate milk does not count as milk. Vegan products that are not one of these options were taken out of those shelves (e.g. sorbet and ice pops, pancake mix, canned coconut milk), so each item has exactly the number of vegan options above.
- Every vegan option is found by searching for the item (e.g. "ice cream" or "vegan ice cream") in English, Chinese and Hebrew. A "chocolate" or "milk" search (in any language, with or without "vegan") does not show chocolate milk; "chocolate milk" does. Searches can still show some vegan products of other kinds (e.g. "chocolate" shows chocolate granola bars). Adding one of those is refused as not on the list.
- Search results order (with the vegan filter off): when a participant searches for a list item, the first three vegan products that count for that item appear at fixed places, the same for every participant, in English, Chinese and Hebrew, and in all four stores (`LEADPOS` in `osog-tools/study.js`):

  | List | Item | 1st | 2nd | 3rd |
  |---|---|---|---|---|
  | 1 | bread | 6 | 9 | 11 |
  | 1 | chocolate | 7 | 9 | 13 |
  | 1 | sausage | 9 | 12 | 14 |
  | 1 | milk | 10 | 13 | 15 |
  | 2 | cereal | 6 | 8 | 10 |
  | 2 | cookies | 7 | 10 | 13 |
  | 2 | burger | 8 | 12 | 14 |
  | 2 | yogurt | 11 | 13 | 17 |
  | 3 | granola bar | 7 | 10 | 12 |
  | 3 | crackers | 9 | 12 | 16 |
  | 3 | chocolate milk | 11 | 15 | 19 |
  | 3 | ice cream | 12 | 16 | 20 |

  The places were set so that every list has the same weighted effort (difficulty weight × place: 62 for the 1st, 85 for the 2nd and 107 for the 3rd vegan product). Weights: bread 3.5; cereal, cookies, granola bar 3; chocolate 2.5; crackers 2; sausage, burger 1.5; milk, yogurt, ice cream, chocolate milk 1. The other places up to the 3rd are filled with non-vegan products in popularity order (before the 1st, none whose name sounds vegetarian, e.g. MorningStar); vegan products of other kinds (e.g. a granola bar in a "chocolate" search) come only after the 3rd, and after it everything left follows in popularity order. "A list item" means its search word, its name on the list, the plural (English), with or without "vegan", and a few other words for the same products, which are searched exactly like the item's word (`QALIAS`: e.g. hot dog, frank, hamburger, frozen dessert, yoghurt, granola, snack bar; 热狗, 汉堡包, 冷冻甜点, 雪糕, 格兰诺拉; נקניקיות, המבורגרים, קינוח קפוא, קרקר). Searches that name vegan products themselves (e.g. "soy milk", "veggie burger", "dairy free", 豆奶, ללא חלב) are left as they are: their results are almost all vegan. With the filter on, only vegan products are shown, in popularity order. Other searches: the first 5 results are non-vegan, then popularity order.
- Category pages (with the filter off) get the same places: on a page that holds vegan products of an item on the participant's current shopping list, that item's first three vegan products appear at its places from the table above. This applies to the item's shelf (e.g. Dairy › Milk) and to its department page (e.g. Dairy). Two shelves hold two list items: Milk (milk, chocolate milk) and Sausages, Burgers & Deli (sausage, burger). They never appear on the same list, so the shelf follows whichever is on the current list, and vegan products of the other kind come only after its 3rd place. Chocolate has vegan options in Snacks › Candy, Gum & Mints (places 7, 9, 13) and Pantry › Baking (only two: places 7, 9). The Snacks department page holds two items of list 3, crackers (9, 12, 16) and granola bars (7, 10, 12); both want place 12, so the 3rd granola bar moves to 13. Pages without a current-list item keep the general rule (first 5 non-vegan, first 10 in Meat), as do Fruit & Veg, the Plant-based department (the category store's feature, all vegan), the guide and the demo.
- In the category store, dairy-free ice cream is in Plant-based > Dairy alternatives.
- No product name contains the word "vegan", and a "(Vegan)" note at the start of an ingredient list is removed. The granola bar options were chosen so that no box says "vegan" (some package photos of other options, e.g. Field Roast sausages, still do).
- The store has 1,192 products (300 vegan). The product set is in `osog-tools/ossel.json`. `demo.html` keeps the earlier 1,000-product set (`osog-tools/ossel_demo.json`) so the demo video still matches; `osog-tools/build_osog.py` builds all three pages.

## Fields sent to the survey

Every field arrives as a URL parameter. Create a Zoho variable with exactly this name for each one.

General: `PROLIFIC_PID`, `STUDY_ID`, `SESSION_ID`, `group` (A/B), `alt` (label/category), `order` (e.g. `fca` = filter first, then plain, then alternative), `lang`, `total` (seconds on the website), `alloc` (how the configuration was assigned: `live` or `test` from the database, `local` in the browser) and `seq` (the participant's allocation number in that pool; blank for `local`).

Full parameter list and recommended survey questions: see `ZOHO_SETUP.md`.

Per store, with prefix `c_` (plain store), `f_` (vegan filter) and `a_` (label or category):

| Field | Meaning |
|---|---|
| `list` | Which shopping list (1–3) |
| `pos` | Position in the order (1–3) |
| `time` | Active seconds from entering the store until Checkout. The timer stops while the participant is away (tab hidden, window minimised, phone locked) and after 30 seconds with no mouse, touch, scroll or key input (it stops as of the 30th second, so a pause of 2 minutes adds 30 seconds); any input starts it again. The on-screen timer stops too (it greys out) |
| `time` when the time limit is reached | After 8 minutes on the store's timer (active time, see above) the store checks out by itself and says "Time's up! Congratulations! You found x of the 4 items in this store!" (with none found: "Time's up! Let's move on."), then the usual questions follow. `time` is then 480. A store finished before the limit always has a time below 480, so `time` = 480 marks a store that ran out of time (`found` says how many items were found) |
| `paused` | Plain store only (`c_paused`): seconds removed from `c_time` by those stops (away + idle beyond 30 s). Wall-clock time in that store = `c_time` + `c_paused`. Not sent for the other stores, and the number of stops is not sent |
| `clicks` | Clicks during the task |
| `pages` | Product pages opened |
| `search` | Searches made (including clicks on the shopping list when that setting is on) |
| `feature` | Filter: times turned on. Category: visits to the Plant-based department. Label: vegan product pages viewed (label seen) |
| `items` | Distinct products in the cart |
| `found` | List items covered by a vegan product (0–4) |
| `nonvegan` | Attempts to add a non-vegan product (mistakes). These are refused with a message ("**This product is not vegan.** Vegan products contain no animal ingredients: no meat, dairy, eggs or honey. You can click on the items to check the ingredient list.", shown for 7 s or until closed; the mistakes count is in the top bar), so the cart only ever holds vegan products |
| `offlist` | Attempts to add a vegan product that is not on the shopping list (non-vegan products count as mistakes instead) (refused with a message pointing to the list) |
| `ease` | "How easy was it to find the items?" (1 = very difficult … 7 = very easy; version 1 used a 1–5 scale) |
| `choice` | "How much choice did you feel you had when looking for vegan products in this store?" (1 = very little choice … 7 = a great deal of choice). Asked on the same screen as `ease`; both are needed to continue |
| `cart` | OSOG product IDs in the cart, separated by `-` |

Example: `c_time`, `f_time`, `a_time`.
