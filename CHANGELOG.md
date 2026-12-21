# What's new

Marketer-facing changelog. Each entry pairs a capability with **what it does for
you** — not a dev diff. The `update` skill surfaces new entries after you update,
so every release is a chance to discover what you can now do (a new capability is
invisible until someone names it).

## 0.12.0
- **"Just do it" now has one review stop, at the built email**: when you ask the agent not to stop for you,
  it says so up front. Backstroke still picks the heroes and builds the email, then waits for you to look at it. Edit it
  in Backstroke or in the chat, then say yes, and Backstroke writes the subject lines for the email you approved. The push to Klaviyo still waits for your yes.

## 0.11.0
- **The agent asks one question about your hero at the start** (only on accounts that have tweaks
  turned on; other accounts see no change): your own hero image, a predictive set (Backstroke makes
  heroes and scores them for each cohort against your control; the default when Backstroke can make
  one), or one hero made now that you can tweak. It makes nothing before you answer.
- **Tweak a hero**: ask for one change to a hero ("tweak 2: make the sky darker"). The agent shows
  the changed photo, scores it, and tells you how many cohorts the original and the edit each beat
  your control in. You choose the edit or the original; nothing changes before you choose. It works
  on the heroes of a predictive set and on the one hero. A set allows a limited number of tweaks. The agent only
  tweaks when you ask, and it starts a new predictive set only on your yes.
- **When a predictive set cannot start**: you get hero options at once, and the agent tells you why the set did not start.

## 0.10.0
- **Subject lines and Klaviyo campaigns come back named the same way everywhere**: subject line
  ideas and pushed Klaviyo campaigns now carry the preview text and the Klaviyo campaign id under
  one name each. The agent can pass them straight to the next step, and it gives you the link to
  each campaign in Klaviyo.
- **Products on a campaign show the same details as a product search**: each product now carries its
  price, its original (compare-at) price, whether it is on sale, and its image. The agent can compare the products on a campaign with the
  products in your store.
- **Each winning hero shows the cohorts it wins**: the agent now names the 5 largest cohorts each winning hero wins, and says how many more, with how many subscribers each one has when known. It has the id of every cohort the hero wins.
- **The agent names your uploaded images the way you named them**: for images you upload from now on, the agent knows which is which by its file name, so it calls each image by the name you gave it. Older uploads are called by the order they uploaded.
- **The agent can hand your built email to another tool**: it asks Backstroke for a short-lived download link (15 minutes) to the stored email html, and gives that link to the other tool. The file is the email before it is made personal for each cohort, so the agent tells you the per-cohort heroes work only when the email is sent from Klaviyo.

## 0.9.1
- **Subject lines get one more try**: if Backstroke's subject lines fail, the agent tries once more
  before it tells you. If it asked you nothing before it made the draft, it shows you the plan and
  waits for your yes.

## 0.9.0
- **Make a predictive set from chat** — ask for a predictive set on a draft campaign.
  Backstroke makes new heroes and picks one for each cohort it predicts will click it; it
  takes a few minutes, and the agent tells you when the set is ready. You see each hero by
  number with the cohorts and people it goes to, drop or add heroes by number, and see a
  preview before anything changes. The set goes into the draft only on your yes, then the
  email builds as usual. If your control ranked in the top two, the agent says so. Turned
  on per account.

## 0.8.2
- **Update check knows every Backstroke tool**: checking for updates no longer reports the guide and
  view tools as missing from your skills.

## 0.8.1
- **Short replies while the view is open** — the agent keeps its reply to one short line
  while the Backstroke view shows the progress and the hero options.
- **More hero options from the view** — while you choose heroes, click More options in the
  Backstroke view (in Claude, click Full view first). It makes one more full run, and the new
  options join the ones you have, in the same view.
- **You see who picked the control** — Backstroke picks the control hero for you. The
  view and the agent say so, and tell you how to pick another one or send no control group.
- **After an update, refresh the tool list** — in Claude, open Customize → Connectors →
  Backstroke, press Refresh Tool List, then start a new chat. A new chat alone is not enough.

## 0.8.0
- **Change the built email by asking** — once the email is built, ask for layout changes
  (spacing, sizes, alignment, colors, order, what shows on mobile) or an image swap, in
  plain words. Backstroke makes the change, and one undo puts the last version back. Words
  and links still change in the Backstroke app. Turned on per account.
- **Send yourself a test** — before you push to Klaviyo, the agent can send the built
  email to your own inbox, one email for each hero your audience gets.

## 0.7.0
- **Surge: each cohort routed to an image, in one Klaviyo block** — give the agent your
  hero images, a link, and a draft Klaviyo campaign or the audience. Backstroke scores
  them against your control and, where one clears the bar, builds one universal block in
  your Klaviyo library to drag in place of the control. With a campaign, the
  campaign gets one Surge block; change it later in the Backstroke app. The first load of a large list takes about 15
  minutes. Turned on per account; it asks for your yes before it writes.

## 0.6.0
- **The agent stops for you at the hero and the email** — in review mode, it shows your
  hero options and then the built email, and waits for your yes before it goes on. You
  can approve in the Backstroke view in the chat or in the chat itself.
- **Changes come before the yes** — if you say "looks good, but swap the second
  product", it makes the change first and asks for your yes again.
- **Hands off when you ask** — say "just do it", "do not ask me anything" or "run it
  yourself", and it runs the whole campaign without these stops. The push to Klaviyo and
  the schedule still wait for your yes.
- **It asks which template** — unless your brief names one. Name the template in the
  brief and it uses it without a question.
- **A subject-line pick is not a push** — picking a line by number only saves it. The
  agent then shows what it will push to Klaviyo and waits for your yes.
- **Your own heroes at the hero stop** — your images show under "Yours" next to
  Backstroke's options, and you can approve one of yours there.

## 0.5.1
- **The agent checks the built email** — after the build, it compares the email with
  your brief (the products, the order, the links and the hero copy) and tells you what
  matched and what does not. It rebuilds at most once to fix it, and asks first if you
  may have edited the email in the builder.

## 0.5.0
- **Hero options carry your hero copy** — each generated hero option has your headline
  and button drawn on it, laid out as in Hero Lab Bulk. Your own photos can be options
  too, with the copy drawn on them.
- **You choose how the hero looks** — before it makes hero options, the agent asks how
  the hero should look. If it chose for you, it says what it chose and how to change it.
- **You see each step** — while the campaign builds, the agent tells you each step in
  one short line: making heroes, drawing the copy, building the email, subject lines,
  ready.

## 0.4.0
- **Make a campaign from one prompt** — describe the email, the products and the
  audience. Backstroke picks products from your catalog, writes the brief and the hero
  copy, builds the email, and makes Backstroke hero options and Backstroke predictive
  subject lines without stopping to ask (on a brand with predictive heroes, each cohort
  gets the hero it is predicted to click). It asks you only for the audience, the hero
  link and your own hero image, in one message, and ends with one recap you can change.
  The push to Klaviyo and the schedule each wait for your yes to a preview; scheduling
  needs a yes to the exact send time and audiences. Run the new `create-campaign` recipe.
- **One subject-line tool** — `generate_subject_lines` writes ideas for a Backstroke
  campaign or for any email you paste, in your saved brand voice.
- **You choose where the hero links** — you are asked which page the hero image
  opens when clicked. Backstroke never guesses it.
- **Find a campaign by its name** — ask for a campaign's status by its name; no id
  needed.
- **Clear names for your groups** — the subject-line recipe calls your Backstroke
  groups **Clusters**, as the app does, and says they are not Klaviyo audiences. To
  pick an audience, Backstroke shows your Klaviyo list and segment names.
- **Set up on a claude.ai Team plan** — the `setup` steps now show how an Owner adds
  the connector and how each member connects to it.
- Reconnect once to approve two new permissions: making campaigns, and scheduling
  them to send.

## 0.3.0
- **See the push before it happens** — the subject-line push shows you exactly
  what it will write to Klaviyo, including that your original campaign is unscheduled
  once every variant lands, and writes only after you say yes. A retry after a timeout
  is safe: it never creates the variants twice.

## 0.2.0
- **Hero winners, not a leaderboard** — the hero skills now name the images that win
  for your audience (most cohorts won first), how much of your audience each one wins
  (or how many cohorts, when audience sizes aren't available), and the **best overall**
  image: the one to send if everyone gets the same hero. Images that won nothing are
  not ranked against each other; you hear whether any audience prefers another image.
- **Upload your own image files** — have images on your machine instead of links? The
  hero skills now get you an upload link and score them. No hosting step.
- **Changed:** no per-cohort table and no named-segment pick come back any more, and
  animated GIFs are declined. Send the best overall image broadly, or use your own
  segment.

## 0.1.0
- **Subject-line A/B optimizer** — stronger, per-audience subject lines for a Klaviyo
  campaign, set up as A/B variants. You approve every line before anything is written.
- **Hero winner picker** — find the hero image that wins for *your* audience, then
  hand it to your email builder / sender to run with.
- **Image face-off** — drop in a few images, get them ranked strongest-first, with the
  audience each one lands with. Zero setup.
- Plus **setup** (connect Backstroke in one step) and **update** (stay current, and
  see what's new).
