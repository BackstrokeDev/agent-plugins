---
name: predictive-set
description: >-
  Use when a marketer asks for a predictive set, a Creative Loop, or finished heroes
  with their headline on them, scored for every cohort against their control.
  Makes a draft, has Backstroke make the set, lets the person pick heroes by number,
  adds the set on a yes and builds the email; or comes back to see their heroes
  ("show my heroes"). Not for a plain "make me an email" prompt: that is
  create-campaign.
hosts: [all]
allowed-tools:
  - get_brand_config
  - find_products
  - list_audiences
  - create_campaign
  - start_predictive_set
  - generate_hero_images
  - add_set_to_campaign
  - get_campaign_status
---

# Playbook: a predictive set for a campaign

A predictive set is finished heroes, with the campaign's headline on them, each scored
for every cohort against the person's control. Backstroke keeps the ones predicted to
do best and sends each cohort its best hero. Take the person from their ask to a built
email with the set on it. Making a set takes minutes and uses one of the brand's
predictive sets for the day, so it starts only when the person asked for it.

**Words.** Say "predictive set", "cohort" and "control group". Never say "Creative
Loop", "loop", "run" (as a noun) or "holdout" to the person. Show each hero's
`set_label` exactly as given ("Predicted winner", "Backstroke's pick" or "In your set,
not sent"); a hero that can be added and has no `set_label` gets no label. Explain one
only when asked, and only in these words: a Predicted winner is a hero Backstroke
predicts does better than the control across the whole list; a Backstroke's pick is
the hero Backstroke picked for the cohorts it goes to (make no other claim); In your
set, not sent is a hero no cohort gets. Never say a pick beats the control, never state
a lift, and give a number only when a tool returned it.

**You cannot see the images.** Name heroes only by their number and labels. Never
describe one, and never guess which hero the person means by a description.

## How every write works
`create_campaign` and `add_set_to_campaign` are each **one tool called twice**: first
without `fingerprint` (a preview that writes nothing and returns a `fingerprint`), then
with the same arguments plus that `fingerprint`. `stale_preview` means something
changed: preview again. Every refusal's message says the next step: follow it; do not
guess or retry blindly.

## Goals, in order

1. **Start only on an explicit ask.** Make a set when the person asked for a predictive
   set (or a Creative Loop), or said yes after hearing the time and that it uses 1 of
   today's sets. Never make one for a plain "make me an email" prompt: that goes to
   `create-campaign`, which asks the hero question first (below). The hero question has two cases. Read the one that fits your tools.

   **A. If `tweak_hero` is in your tools:**
   **When `tweak_hero` is offered**, ask ONE question on the hero, at the start of
   the campaign, with the build questions: "Which hero do you want? 1. Your own hero image.
   2. A predictive set: Backstroke makes heroes and scores them for each cohort against
   your control (the default). 3. One hero made now that you can tweak." Make nothing
   before the answer, and ask nothing else about hero images. Their own image: hand off to
   `create-campaign`, which uses it and makes no set. A predictive set: step 2 on. One
   hero: hand off to `create-campaign`, which calls `generate_hero_images` with
   `quick_options` true and `max_options` 1. Without `start_predictive_set`, the set is
   not offered and hero options are the default.

   **B. Otherwise (no `tweak_hero` in your tools):**
   When they ask for hero images and name neither
   path ("build me some hero images"), ask the one question exactly as the
   `start_predictive_set` description words it, once, and only when that tool is
   available (without it, never mention predictive sets). If you can't see that
   description, ask whether they want hero options or a predictive set, which takes
   several minutes and uses one of today's sets. Their answer is the ask. Hero options
   → hand off to `create-campaign`. Without `tweak_hero`: if the person has not yet been asked whether they
   have their own hero images, ask that in the same message, not as a second question:
   their own images work with either path (they join the hero options, or one is the
   set's control as `control_image_url`).

2. **Make the draft, without a build.** Call `get_brand_config`. Pick products as
   `create-campaign` does (`find_products`; never out of stock), and write the brief
   and `hero_copy` (headline, subheadline, button text); the person's own copy goes in
   word for word. The set needs a hero link and the draft needs an audience. Use what
   the person named; otherwise ask both in one message: suggest a page ("Link the
   heroes to [the featured product page], or another page?") and an audience from
   `list_audiences` (most used first) to confirm or change. Use them only after a yes.
   Ask which template to use in the same message, unless the brief names one, and set
   `approval_mode` only as `create-campaign` says.
   Preview `create_campaign` with `build: false`, `hero_copy`, `hero_link_url`,
   `audiences` and the rest, then apply. With an existing draft, pass its
   `campaign_id` and only what changes.

3. **Start the set.** **When `tweak_hero` is offered**, never call `start_predictive_set`: call
   `generate_hero_images` with the `campaign_id` and `chosen_by` person (no `quick_options`), and tell the
   person what its `tell_person` and `estimate` say. Without `tweak_hero`: Call `start_predictive_set` with the `campaign_id` (add
   `control_image_url` only when the person gives their own control image). It starts
   at once. Tell the person: the draft's name; the time from `estimate`
   (`low_minutes` to `high_minutes`); that it used 1 of their predictive sets for
   today, and how many are left from `sets_left_today`; that Backstroke emails them
   when the set is ready (the email's button opens the set in Backstroke); and that
   they can stay, or come back to chat and just say "show my heroes". Pass on any
   `warnings`. A refusal costs no set: do what it says.

4. **Check once or twice, then hand back.** Call `get_campaign_status` with the
   `campaign_id` and `wait_seconds` from `next_check`, once or twice. Still making it?
   Hand back: "Say 'show my heroes' when you get the email." When the status says to
   come back later, say so and stop. When the person comes back without the
   `campaign_id`, call `get_campaign_status` with the draft's `name`, or ask which
   campaign.

5. **Show the set by number.** **When `tweak_hero` is offered**, read `hero_set` (its `status`,
   and each hero's `number`, `kind`, `share`, `cohorts`, `url` and `hero_id`), not `predictive_set`:
   it has no `set_label` or `verdict_headline`, so name each hero by the words of the status text.
   Without `tweak_hero`: When `predictive_set.status` is `ready`, lead with its
   `verdict_headline` when there is one, then follow the status text's next step. Show
   each hero in `heroes` as a numbered line: its `number`, `set_label`, `label` (its
   style), cohorts and people, and its `url` as a link. When `more_available` is above
   zero, offer them with that number ("3 more can be added to the set. Want to see
   them?"); on a yes, call `get_campaign_status` with `include: 'available'`. Their
   numbers continue the list. The person picks by number ("drop 4 and 6", "add 9"). If
   they describe a hero instead, say you can't see the images and ask for its number.
   "Looks good" means the set exactly as returned; it still goes to step 6's preview
   and needs a yes there. When `added` is true, the set is already the campaign's
   hero: go to step 7, and do not preview the add again.
   **Control ranked top** (`control_ranked_top` is true): say the status's lines as
   given, with its sentence that the control ranked in the top two and, when it says so,
   that these heroes are picks, not predicted winners. Then offer the status's choices in
   the order it gives them; never reorder them. Most sets lead with the set: add the set
   (step 6), then keep the control for everyone (`create_campaign` with `campaign_id`,
   the `hero_image_url` the status names, `build: true`, `only_given_heroes: true`, then
   on through steps 7 and 8). When `verdict_kind` is `keep_control`, the status keeps the
   control as the default send and offers the set second; follow that order.

   **No cohort gets a hero from the set** (the status says so): do not preview the add.
   Offer the ways on it lists, in its order.

6. **Preview the add, then wait for a yes.** **When `tweak_hero` is offered**, approve with the tool
   `hero_set` `approve_with` names; `run_id` is optional. Preview `add_set_to_campaign` with the
   `run_id`, `campaign_id` and `hero_ids`: the `hero_id` of each chosen number. Then say, from the preview: its `verdict_headline`, and its opt-in line when there is one
   (the control stays the default send); its control-ranked-top line when there is one; each hero's number and label as it gives them, and how many; any hero
   `left_out` (it would get no cohort); its control line as given (where the control
   goes, or that every cohort gets a hero); the link; that it replaces the draft's own
   hero, when it says so, and which image becomes the control again and which hero is
   not used, when it names them; and the control group line exactly as given. End with "Add the
   set to [campaign]?" Apply with the `fingerprint` only on a yes given after this
   preview. A yes from before the preview, or to the set in step 5, is not that yes:
   show the preview and ask. If the person changes the picks, preview again. To turn
   the control group off, pass `control_group: false` on the build in step 7.

7. **Build.** As the result says, preview and apply `create_campaign` with the
   `campaign_id` and `build: true`. Check `get_campaign_status` as its text says until
   `step` is `built` or `awaiting_email_approval`, then give the `app_url`.

8. **Email approval, subject lines and push.** Continue with `create-campaign` from
   its wait for the build: the email approval when the status asks for it (its Approval
   gates), then its Backstroke predictive subject lines, recap and push steps, then its
   schedule step. Skip its hero options step and its hero approval: the set is this
   email's heroes, and the person approved it in step 6. The push and the schedule each need the
   person's yes, as that skill says. For the heroes in the recap, say what the status
   gives. If the first product changes after the set was added, the set shows the old
   product: do not call `generate_hero_images` (it is refused while a set owns the
   hero), and offer a new draft with a new predictive set, or removing the set in
   Backstroke and then hero options through `create-campaign`.

## Tweak a hero
Only if `tweak_hero` is offered. A tweak changes one photo of a hero in the set, or of the
one hero made now. The person asks for it ("tweak 2: make the sky darker"); never tweak a
hero on your own. Offer a tweak only when the set's `hero_set` `tweak_offered` is true; when it is false, give no tweak control.
Use the hero's `number` as `get_campaign_status` lists it. Steps:
1. **Describe one change.** Call `tweak_hero` with `campaign_id`, `hero`, `action`
   `preview` and `instruction` (one change, 1 to 500 characters). It returns a `tweak_id`.
2. **Preview.** The change takes about a minute. Check `get_campaign_status` as the text
   says. The hero's `tweak` field (in `hero_set`, under `heroes`) holds the `tweak_id`, its
   `status` and the changed photo as `edit_url`. When the photo is ready, show the person
   `edit_url` as a link. You cannot see it: do not describe it. For the one hero made now,
   `edit_url` is empty until step 3 makes it.
3. **Score.** Call `tweak_hero` with `action` `score` and the `tweak_id`. The result says
   `scoring` and carries no numbers. Check `get_campaign_status` as the text says until the
   hero's `tweak` `status` is `needs_choice`. Then its `tweak` `comparison` has the cohorts
   the original and the edit each beat the control in. Say both numbers, show the
   `edit_url` photo if you have not, and ask which to use. Never guess the numbers, and
   do not call `choose` before `needs_choice`.
4. **The person chooses.** Call `tweak_hero` with `action` `choose`, the `tweak_id` and
   `choice` `edit` (use the edit) or `original` (keep the original). Nothing in the set
   changes before this step.

A set allows a limited number of tweaks. When `tweak_limit` comes back, relay the tool's
text as given; do not state a number of your own. When `generate_hero_images` refuses with
`predictive_set_exists`, follow its message: offer a tweak, and a new set only if the
person asks. Follow every other refusal's message. A tweak never starts a predictive set.

**A new set** starts only on the person's own words ("make a new set"), never because a
tweak failed or the limit is reached: call `generate_hero_images` with `new_set` true
only after that yes.

## When it doesn't go as planned
- **`no_winner`, `emptied`, `expired` or `stopped`, or "I don't like these":** say what
  happened plainly, then offer three ways on: make another predictive set (needs a
  fresh yes; uses one of today's); switch to hero options (hand off to
  `create-campaign`); or keep the control: `create_campaign` with `campaign_id`, the
  `hero_image_url` the status names, `build: true`, `only_given_heroes: true`, then
  steps 7 and 8. For `emptied`, say the
  heroes the status counts can be added back in Backstroke. When `control_ranked_top` is
  true, lead with the status's control line and offer its ways on in its order: keeping
  the control comes first.
- **`loop_pending`** on a build (or a hero-options refusal while a set is being made):
  wait for the set as in step 4. In chat, approving the set is steps 5 and 6
  (`add_set_to_campaign`), and hero options hand off to `create-campaign`. Pass
  `only_given_heroes: true` only when the person chooses to keep the control or build
  with just their own heroes.
- **Daily sets:** never start a predictive set to replace one the person did not ask to
  replace. When today's sets are used up, say so and offer hero options or tomorrow.
- Not connected / 401 → run `setup` (Claude Code) or reconnect Backstroke in your
  app's connector settings.
