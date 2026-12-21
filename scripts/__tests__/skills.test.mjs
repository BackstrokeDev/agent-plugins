import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readSkills } from "../lib/skills.mjs";
import { buildBundle } from "../build-skills-bundle.mjs";
import { fixtureRoot } from "./fixtures.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const byName = (skills, n) => skills.find((s) => s.name === n);

function liveCheck(tools, beta) {
  const file = join(mkdtempSync(join(tmpdir(), "catalog-")), "catalog.json");
  writeFileSync(file, JSON.stringify(beta === undefined ? { tools } : { tools, beta }));
  return spawnSync("node", [join(root, "scripts", "check-live-catalog.mjs"), "--catalog", file], { encoding: "utf8" });
}

const create = ["get_brand_config", "find_products", "list_audiences", "create_campaign", "generate_hero_images", "request_image_upload", "score_hero_generic", "get_hero_scores", "get_campaign_status", "approve_campaign_step", "generate_subject_lines", "pick_subject_line", "push_campaign_to_klaviyo", "schedule_campaign"];

test("readSkills parses create-campaign allowed tools", () => {
  assert.deepEqual(byName(readSkills(root), "create-campaign").allowed_tools, create);
});

test("a folded description is one line", () => {
  const d = byName(readSkills(root), "create-campaign").description;
  assert.ok(d.length > 0);
  assert.doesNotMatch(d, /\n/);
});

test("the bundle leaves out claude-plugin-only skills", () => {
  const names = buildBundle(root).skills.map((s) => s.name);
  for (const n of ["setup", "update", "backstroke"]) assert.ok(!names.includes(n), n);
  assert.ok(names.includes("create-campaign"));
});

test("the bundle carries references and no frontmatter in the body", () => {
  const skills = buildBundle(root).skills;
  assert.ok(byName(skills, "hero-winner-picker").references["tool-ergonomics"].length > 0);
  assert.ok(skills.every((s) => !s.body.startsWith("---")));
});

test("the live check names a missing tool and exits 1", () => {
  const r = liveCheck(create.filter((t) => t !== "create_campaign"));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /create_campaign/);
});

test("the live check passes with a full catalog", () => {
  const all = buildBundle(root).skills.flatMap((s) => s.allowed_tools);
  assert.equal(liveCheck(all).status, 0);
});

const loopTools = ["start_predictive_set", "add_set_to_campaign"];

test("the live check passes a skill whose tools are only in beta, naming it", () => {
  const all = buildBundle(root).skills.flatMap((s) => s.allowed_tools);
  const r = liveCheck(all.filter((t) => !loopTools.includes(t)), loopTools);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /predictive-set/);
});

test("the live check fails a tool in neither tools nor beta, with today's message", () => {
  const all = buildBundle(root).skills.flatMap((s) => s.allowed_tools);
  const r = liveCheck(all.filter((t) => t !== "create_campaign"), loopTools);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /tool "create_campaign" is not in the live catalog/);
});

test("the live check fails closed on a non-array beta", () => {
  const all = buildBundle(root).skills.flatMap((s) => s.allowed_tools);
  const r = liveCheck(all, "start_predictive_set");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /beta is not an array/);
});

test("the live check accepts a gated tool that is absent from the catalog", () => {
  const all = buildBundle(root).skills.flatMap((s) => s.allowed_tools);
  assert.equal(liveCheck(all.filter((t) => t !== "create_surge")).status, 0);
});

test("the live check still fails an unknown tool when a gated tool is absent", () => {
  const all = buildBundle(root).skills.flatMap((s) => s.allowed_tools);
  const r = liveCheck(all.filter((t) => t !== "create_surge" && t !== "create_campaign"));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /create_campaign/);
  assert.doesNotMatch(r.stderr, /create_surge/);
});

const ok = "name: a\ndescription: d";
process.env.GITHUB_SHA = "abc";

test("a non-list allowed-tools value throws, naming the skill", () => {
  const r = fixtureRoot([["a", `${ok}\nallowed-tools: create_campaign`]]);
  assert.throws(() => readSkills(r), /a.*allowed-tools/);
});

test("a missing allowed-tools key gives an empty list", () => {
  assert.deepEqual(readSkills(fixtureRoot([["a", ok]]))[0].allowed_tools, []);
});

test("a non-list hosts value fails the build", () => {
  const r = fixtureRoot([["a", `${ok}\nhosts: all`]]);
  assert.throws(() => buildBundle(r), /a.*hosts/);
});

test("a YAML-array argument-hint fails the build, naming skill and field", () => {
  const r = fixtureRoot([["a", `${ok}\nargument-hint: [image urls]`]]);
  assert.throws(() => buildBundle(r), /a.*argument_hint/);
});

test("a skill with no name fails the build", () => {
  const r = fixtureRoot([["a", "description: d"]]);
  assert.throws(() => buildBundle(r), /name/);
});

test("an empty description fails the build", () => {
  const r = fixtureRoot([["a", "name: a"]]);
  assert.throws(() => buildBundle(r), /a.*description/);
});

test("a duplicate skill name fails the build", () => {
  const r = fixtureRoot([["a", ok], ["b", ok]]);
  assert.throws(() => buildBundle(r), /duplicate.*a/);
});

test("the CLI exits 1 with a message on an invalid skill", () => {
  const r = fixtureRoot([["a", "description: d"]]);
  const res = spawnSync("node", [join(root, "scripts", "build-skills-bundle.mjs"), r], { encoding: "utf8" });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /name/);
});

test("the real skills still build", () => {
  assert.ok(buildBundle(root).skills.length > 0);
});

function driftCheck(front, tool, body) {
  const r = fixtureRoot([["a", `name: a\ndescription: d\n${front}\nallowed-tools:\n  - ${tool}`, body]]);
  mkdirSync(join(r, "backstroke", "schema"), { recursive: true });
  writeFileSync(join(r, "backstroke", "schema", "tools-snapshot.json"), JSON.stringify({ tools: { create_campaign: {} } }));
  return spawnSync("node", [join(root, "scripts", "check-schema-drift.mjs"), r], { encoding: "utf8" });
}

test("drift check: a block-list plugin-only skill may list Read", () => {
  assert.equal(driftCheck("hosts:\n  - claude-plugin", "Read").status, 0);
});

test("drift check: a flow-list plugin-only skill may list Read", () => {
  assert.equal(driftCheck("hosts: [claude-plugin]", "Read").status, 0);
});

test("drift check: a published skill listing an unknown tool fails", () => {
  const r = driftCheck("hosts: [all]", "Read");
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /Read/);
});

test("drift check: a quoted all still counts as published", () => {
  assert.equal(driftCheck('hosts: ["all"]', "Read").status, 1);
});

test("drift check: a quoted claude-plugin is plugin-only", () => {
  assert.equal(driftCheck("hosts: ['claude-plugin']", "Read").status, 0);
});

test("drift check: a quoted block item all still counts as published", () => {
  assert.equal(driftCheck('hosts:\n  - "all"', "Read").status, 1);
});

test("drift check: a hosts line in the skill body does not make a published skill plugin-only", () => {
  // No hosts key means published to all; only the body names claude-plugin.
  assert.equal(driftCheck("", "Read", "Example:\nhosts: [claude-plugin]").status, 1);
});

test("snapshot: the hero tools carry the composed hero options contract (BAC-3418)", () => {
  const { tools } = JSON.parse(readFileSync(join(root, "backstroke", "schema", "tools-snapshot.json"), "utf8"));
  const gen = tools.generate_hero_images;
  for (const p of ["description", "base_image_urls", "upload_ids", "hero_copy", "from_run_id", "count", "chosen_by", "copy_on_hero", "max_options"]) assert.ok(gen.params.includes(p), `generate_hero_images param ${p}`);
  assert.deepEqual(gen.required, ["chosen_by"]);
  assert.ok(gen.outputFields.includes("run_id"));
  assert.ok(gen.refusals.includes("no_source") && !gen.refusals.includes("no_source_image"));
  const status = tools.get_campaign_status;
  assert.ok(status.params.includes("run_id"));
  assert.ok(status.outputFields.includes("run_id"));
  assert.ok(status.untrustedFields.includes("saved_rows"));
  assert.deepEqual(tools.request_image_upload.untrustedFields, ["files"]);
});

test("create-campaign skill names the run_id and from_run_id hero flows (BAC-3418)", () => {
  const text = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8");
  for (const token of ["from_run_id", "run_id", "base_image_urls", "description", "alternate_hero_image_urls"]) assert.ok(text.includes("`" + token + "`"), token);
});

test("create-campaign asks about heroes with any other question, and does not block on it; setup names the admin allowlist step", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(skill.includes("When you ask the person anything before the options are made, ask about heroes in the same message"));
  assert.ok(skill.includes("If you ask nothing, call it with `chosen_by` agent and tell the person the line its result gives"));
  assert.ok(skill.includes("When they answer, call `generate_hero_images` with `chosen_by` person"));
  assert.ok(!skill.includes("clean photo"));
  assert.ok(!skill.includes("Wait for the answer before you call `generate_hero_images`"));
  assert.ok(skill.includes("Their images join Backstroke's options"));
  const setup = readFileSync(join(root, "backstroke", "skills", "setup", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(setup.includes("only an admin can add the host"));
});

test("create-campaign tells the person the plan, each step line, and that a question waits (BAC-3419)", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(skill.includes("say the plan and the assumptions you made (products, copy, audience) in one or two lines"));
  assert.ok(skill.includes("say the step line its tool description gives, when the description says (for a write tool, before the apply"));
  assert.ok(skill.includes("is its own short paragraph, last in the message. It says that nothing more happens until they answer"));
});

test("create-campaign reads the built email's outline against the brief; the status carries it untrusted", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  for (const line of [
    "When the status has an `email_check`, say it first",
    "give your own view of the `email_outline` against the brief",
    "Once `approved_line` names the email, never rebuild",
    "call `pick_subject_line` with the `campaign_id` and that number",
    "The view then sends a short chat line",
    "Check the hero copy with `hero_copy` (`placed` and `missing`), never with the outline",
    "cut from the outline, not from the email",
    "Tell the person what matched first",
    "rebuild to fix it at most once",
    "ask first if the person may have edited the email in the builder",
  ]) assert.ok(skill.includes(line), line);
  const status = JSON.parse(readFileSync(join(root, "backstroke", "schema", "tools-snapshot.json"), "utf8")).tools.get_campaign_status;
  for (const f of ["email_outline", "email_outline_omitted", "email_check", "approved_line"]) assert.ok(status.outputFields.includes(f), f);
  for (const f of ["email_outline", "email_check", "email_edit", "push_preview"]) assert.ok(status.untrustedFields.includes(f), f);
  for (const f of ["email_edit", "push_preview"]) assert.ok(status.outputFields.includes(f), f);
});

// The step 6 paragraph is conditional on the tool, says what it can do, and sits in step 6 (before step 7).
test("create-campaign step 6 offers edit_email only when it is in the tools, and says its reach", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  const at = skill.indexOf("When `edit_email` is in your tools, offer changes and a test send once");
  assert.ok(at > skill.indexOf("6. **") && at < skill.indexOf("7. **Backstroke predictive subject lines"));
  for (const line of [
    "changes the layout (spacing, sizes, widths, alignment, colors, font weight, borders, order, what shows on mobile) and swaps images",
    "change through the redraw above (`hero_copy` with `from_run_id`); other words and links change in the Backstroke app (`app_url`)",
    "The person's request is the yes: preview `edit_email`, then apply with the `fingerprint` in the same turn",
    "Undo goes back one edit and stops. Any rebuild (`build: true`) drops every edit",
    "say first that they drop the edits. To start over, rebuild.",
  ]) assert.ok(skill.includes(line), line);
  assert.ok(!skill.includes("A hero swap needs the approval steps"));
  // Edits are refused while subject lines generate, so step 7 (no gates) waits for the edit answer.
  assert.ok(skill.includes("once the person has said whether they want edits: edits are refused while the subject lines generate"));
});

// Adam on ap#9 (11-20): at the hero gate create_campaign is held, so own heroes go through the approval;
// a subject-line pick, typed or clicked in the view, is never the yes to push.
test("create-campaign approves own heroes at the gate, and a subject pick is not the push yes", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  for (const line of [
    "at the hero gate, call `approve_campaign_step` with their heroes as the `selection`",
    "Before `generate_hero_images`, or after the options failed, call `create_campaign` with `build: true` and `only_given_heroes`",
    "\"Picked subject line N in the Backstroke view\" is a pick, not the yes to push",
  ]) assert.ok(skill.includes(line), line);
  assert.ok(!skill.includes("call `create_campaign` with `build: true` and `only_given_heroes`, and build at once"));
});

// Owen 11-20: the agent always settles the template before the build: it asks, unless the brief names one.
test("create-campaign asks which template, unless the brief names one", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  for (const line of [
    "the hero link, which template to use, and the hero question of step 4",
    "When the brief names a template, use it and do not ask",
  ]) assert.ok(skill.includes(line), line);
});

function realSnapshotDrift(body) {
  const r = fixtureRoot([["a", `name: a\ndescription: d\nhosts: [all]\nallowed-tools:\n  - start_predictive_set\n  - add_set_to_campaign`, body]]);
  mkdirSync(join(r, "backstroke", "schema"), { recursive: true });
  writeFileSync(join(r, "backstroke", "schema", "tools-snapshot.json"), readFileSync(join(root, "backstroke", "schema", "tools-snapshot.json")));
  return spawnSync("node", [join(root, "scripts", "check-schema-drift.mjs"), r], { encoding: "utf8" });
}

test("drift check: the snapshot knows start_predictive_set and add_set_to_campaign", () => {
  const r = realSnapshotDrift("Call `start_predictive_set`, then `add_set_to_campaign`.");
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("drift check: a misspelled start_ or add_ tool in prose fails", () => {
  const r = realSnapshotDrift("Call `start_predictive_sets`, then `add_sets_to_campaign`.");
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /start_predictive_sets/);
  assert.match(r.stdout + r.stderr, /add_sets_to_campaign/);
});

test("predictive-set asks the own-hero question with the options-or-set question, never as a second one", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "predictive-set", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(skill.includes("ask the one question exactly as the `start_predictive_set` description words it"));
  assert.ok(skill.includes("whether they have their own hero images, ask that in the same message, not as a second question"));
});

test("without tweak_hero, predictive-set owns the bare hero ask and never offers a set for a campaign prompt; create-campaign hands over a started set", () => {
  const ps = readFileSync(join(root, "backstroke", "skills", "predictive-set", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(ps.includes("Without `tweak_hero`: never for a plain \"make me an email\" prompt (it gets hero options in `create-campaign`)"));
  const cc = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(cc.includes("→ `predictive-set` at \"Show and approve the set\""));
  assert.ok(ps.includes("\"Show and approve the set\""));
});

const skillText = (n) => readFileSync(join(root, "backstroke", "skills", n, "SKILL.md"), "utf8").replace(/\s+/g, " ");
const THREE_WAY = "Which hero do you want? 1. Your own hero image. 2. A predictive set: Backstroke makes heroes and scores them for each cohort against your control (the default). 3. One hero made now that you can tweak.";

test("ONE skill owns the three-way hero question: create-campaign asks it, predictive-set never does", () => {
  const cc = skillText("create-campaign");
  assert.ok(cc.includes(THREE_WAY));
  assert.equal(cc.split(THREE_WAY).length, 2);
  assert.ok(cc.includes("make nothing before the answer"));
  assert.ok(cc.includes("add `quick_options` true and `max_options` 1"));
  const ps = skillText("predictive-set");
  assert.ok(!ps.includes("Which hero do you want?"));
  assert.ok(ps.includes("`create-campaign` owns the draft, the hero question and the start"));
});

test("predictive-set teaches the tweak_hero steps, the limit relay, and a new set only on the person's yes", () => {
  const s = skillText("predictive-set");
  assert.ok(s.includes("Only if `tweak_hero` is offered."));
  for (const step of ["**Describe one change.**", "**Preview.**", "**Score.**", "**The person chooses.**"]) assert.ok(s.includes(step), step);
  assert.ok(s.includes("Nothing in the set changes before this step."));
  assert.ok(s.includes("the original and the edit each beat the control in"));
  assert.ok(s.includes("never tweak a hero on your own"));
  assert.ok(s.includes("When `tweak_limit` comes back, relay the tool's text as given; do not state a number of your own"));
  assert.ok(!/\b10 tweaks\b|Rails/.test(s));
  assert.ok(s.includes("When `generate_hero_images` refuses with `predictive_set_exists`"));
  assert.ok(s.includes("starts only on the person's own words"));
  assert.ok(s.includes("`new_set` true only after that yes"));
});

test("the score step waits for needs_choice and reads the numbers from the hero's tweak in the status", () => {
  const s = skillText("predictive-set");
  assert.ok(s.includes("The result says `scoring` and carries no numbers."));
  assert.ok(s.includes("until the hero's `tweak` `status` is `needs_choice`"));
  assert.ok(s.includes("its `tweak` `comparison` has the cohorts the original and the edit each beat the control in"));
  assert.ok(s.includes("do not call `choose` before `needs_choice`"));
  assert.ok(s.includes("holds the `tweak_id`, its `status` and the changed photo as `edit_url`"));
});

test("create-campaign: answer 1 (own image) skips step 5, and the bare hero ask gets the three-way question too", () => {
  const s = skillText("create-campaign");
  assert.ok(s.includes("Their own image (answer 1): use it as below and skip step 5"));
  assert.ok(s.includes("(with `tweak_hero`, ask step 4's question first)"));
  assert.ok(s.includes("This is the only copy of the question; `predictive-set` never asks it."));
  assert.ok(s.includes("Build with `only_given_heroes: true`, so a `needs_alternates` or `needs_hero_options` result does not send you to `generate_hero_images`; ask no second hero question."));
  assert.ok(s.includes("only when the person says to use only their own images (answer 1 of the hero question says it)"));
});

test("snapshot: tweak_hero lists the Rails output fields and refusal codes, and the status carries the tweak subfields", () => {
  const snap = JSON.parse(readFileSync(join(root, "backstroke", "schema", "tools-snapshot.json"), "utf8")).tools;
  const tw = snap.tweak_hero;
  for (const f of ["next_check", "summary", "comparison", "placement", "tweak_id"]) assert.ok(tw.outputFields.includes(f), f);
  for (const r of ["invalid_request", "editing", "has_email", "replace_required", "tweak_limit", "email_built"]) assert.ok(tw.refusals.includes(r), r);
  assert.ok(!tw.refusals.includes("missing_input"));
  assert.ok(tw.outputFields.includes("notes"));
  assert.ok(snap.get_campaign_status.outputFields.includes("tweak_offered"));
  for (const f of ["hero_set", "edit_url", "comparison"]) assert.ok(snap.get_campaign_status.outputFields.includes(f), f);
});

test("changelog 0.11.0 says the hero question and tweaks are only for accounts that have them", () => {
  const c = readFileSync(join(root, "CHANGELOG.md"), "utf8").split("## 0.10.0")[0];
  assert.ok(/only on accounts that have tweaks\s+turned on/.test(c));
  assert.ok(/the default when Backstroke can make\s+one/.test(c));
});

test("no skill limits tweak_hero to Loop heroes, and the person-facing text never says loop", () => {
  for (const n of ["create-campaign", "predictive-set"]) {
    const s = skillText(n);
    assert.ok(!/loop heroes only/i.test(s), n);
    assert.ok(!/tweak[^.]{0,60}\bonly (for|on) (a )?(predictive set|loop)/i.test(s), n);
  }
  // predictive-set names the words only to forbid them and in its routing description.
  const cc = skillText("create-campaign");
  assert.ok(!/\bloops?\b|\bholdout\b/i.test(cc));
  const tweak = skillText("predictive-set").split("## Tweak a hero")[1].split("## When it doesn't go")[0];
  assert.ok(!/\bloops?\b|\bholdout\b|\bruns?\b/i.test(tweak));
});

test("surge skill shows block_name as is and adds the run number only when block_numbered", () => {
  const t = readFileSync(join(root, "backstroke", "skills", "surge", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(t.includes("show `diff.block_name` as it is"));
  assert.ok(t.includes("Only when `diff.block_numbered` is true, say that Backstroke adds the run number"));
  assert.ok(!t.includes("it is exactly"));
  assert.ok(!t.includes("Without a campaign, `block_numbered` is true"));
});

test("surge skill: a surged campaign gets no second block and no re-run", () => {
  const t = readFileSync(join(root, "backstroke", "skills", "surge", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(t.includes("A Klaviyo campaign gets one Surge block only"));
  assert.ok(t.includes("the campaign already has a Surge block"));
  assert.ok(!t.includes("updated on each run"));
  const log = readFileSync(join(root, "CHANGELOG.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(!log.includes("updated on each run"));
  assert.ok(log.includes("the campaign gets one Surge block"));
});

test("surge skill runs before a subject-line push", () => {
  const t = readFileSync(join(root, "backstroke", "skills", "surge", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(t.includes("drag its block into the email **before** you push subject lines"));
});

test("surge skill shows every preview warning", () => {
  const t = readFileSync(join(root, "backstroke", "skills", "surge", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(t.includes("Show every preview warning in plain words"));
});

test("create-campaign asks about edits after the build and offers a test send before the push", () => {
  const skill = readFileSync(join(root, "backstroke", "skills", "create-campaign", "SKILL.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(skill.includes("offer changes and a test send once, in the message that shows the built email"));
  // Owen 12-18: autonomous has one review stop, at the built email, and says so up front.
  assert.ok(skill.includes("Do it when the person asked not to be stopped too: the built email is their one review stop."));
  assert.ok(skill.includes("then show you the email once before the subject lines."));
  assert.ok(skill.includes("the server starts the subject lines after the email approval, in both modes."));
  assert.ok(skill.includes("until its `step` is `built`, or `awaiting_email_approval` (then follow Approval gates as well)"));
  assert.ok(!/by itself in autonomous mode|Skip it when the person asked not to be stopped/.test(skill));
  assert.ok(skill.includes("Any rebuild (`build: true`) drops every edit, and so does a headline change or a product swap, because both rebuild: do those before layout edits"));
  assert.ok(skill.includes("`send_test_email` sends one email per hero that at least one cohort gets, to the signed-in person only: say how many"));
  assert.ok(skill.includes("For a test to anyone else, point to Send Test in the Backstroke app (`app_url`)"));
  assert.ok(skill.includes("Push only on an explicit yes."));
});

// Gated tools stay out of allowed-tools: mcp hides a skill when any listed tool is missing from the account.
// Surge is the one skill that is meant to hide without its tool.
const GATED_ON_PURPOSE = { surge: ["create_surge"] };
test("no skill lists a gated tool in allowed-tools, except surge's create_surge", () => {
  const gated = JSON.parse(readFileSync(join(root, "scripts", "gated-tools.json"), "utf8")).tools;
  assert.ok(gated.includes("edit_email") && gated.includes("send_test_email"));
  const listed = readSkills(root).flatMap((s) =>
    s.allowed_tools.filter((t) => gated.includes(t) && !(GATED_ON_PURPOSE[s.name] ?? []).includes(t)).map((t) => `${s.name}: ${t}`));
  assert.deepEqual(listed, []);
});

test("the snapshot records the editing refusal on the pipeline tools", () => {
  const tools = JSON.parse(readFileSync(join(root, "backstroke", "schema", "tools-snapshot.json"), "utf8")).tools;
  for (const t of ["create_campaign", "generate_subject_lines", "generate_hero_images", "push_campaign_to_klaviyo", "pick_subject_line", "schedule_campaign", "approve_campaign_step"]) assert.ok(tools[t].refusals.includes("editing"), t);
  assert.ok(tools.edit_email.refusals.includes("subject_lines_running"));
});

// Batch 1: the server text owns the yes and retry rules; the skills point at it and never contradict it.
test("no skill says a write applies without asking, or forbids the retry the status text gives", () => {
  for (const s of readSkills(root)) {
    assert.doesNotMatch(s.body, /applies without asking|Nothing else needs a yes|do not retry/, s.name);
  }
});

test("create-campaign lists schedule_campaign and no gated tool, so hosts without the gated tools still see it", () => {
  const tools = byName(readSkills(root), "create-campaign").allowed_tools;
  assert.ok(tools.includes("schedule_campaign"));
  for (const gated of JSON.parse(readFileSync(join(root, "scripts", "gated-tools.json"), "utf8")).tools ?? []) {
    assert.ok(!tools.includes(gated), gated);
  }
});

// Adam on #15: the autonomous yes covers the draft only, and ships with the guard that it is no schedule yes.
test("create-campaign: a request not to be stopped is the yes for the draft only, never for the email approval, push or schedule", () => {
  const body = byName(readSkills(root), "create-campaign").body.replace(/\s+/g, " ");
  assert.match(body, /those words are the yes for `create_campaign`, never for the email approval, the push or the schedule/);
  assert.match(body, /A yes to an earlier step, or "just do it", is not that yes\./);
});

test("create-campaign starts the set once (generate_hero_images with tweak_hero, start_predictive_set without); predictive-set reads hero_set and has no draft or second start", () => {
  const cc = skillText("create-campaign");
  assert.ok(cc.includes("With `tweak_hero`, call `generate_hero_images` once with the `campaign_id` and `chosen_by` person (no `quick_options`)"));
  assert.ok(cc.includes("Without `tweak_hero`, call `start_predictive_set` with the `campaign_id`"));
  // Adam #23: a start that fell back stays on the hero-options path, and no other options call starts a set.
  assert.ok(cc.includes("`hero_lab` means the set could not start and Backstroke made hero options instead."));
  assert.ok(cc.includes("With `tweak_hero`, every hero-options call for a campaign adds `quick_options` true: this one, More options, a retry and the call after the hero approval."));
  const raw = readFileSync(join(root, "backstroke", "skills", "predictive-set", "SKILL.md"), "utf8");
  const s = raw.replace(/\s+/g, " ");
  assert.match(raw.split("---")[1], /^\s+- generate_hero_images$/m);
  assert.ok(!/build: false|Make the draft|get_brand_config|find_products|list_audiences/.test(raw));
  assert.ok(s.includes("Never draft, and never start a second set"));
  assert.ok(s.includes("**When `tweak_hero` is offered**, read `hero_set`"));
  assert.ok(s.includes("approve with the tool `hero_set` `approve_with` names"));
  assert.ok(s.includes("When `predictive_set.status` is `ready`"));
  // One wait rule, owned by predictive-set; create-campaign does not wait for a set.
  assert.ok(s.includes("Do not keep polling in chat"));
  assert.ok(cc.includes("Do not wait here"));
});

test("predictive-set tweaks a hero only when the set's tweak_offered is true", () => {
  assert.ok(skillText("predictive-set").includes("Offer a tweak only when the set's `hero_set` `tweak_offered` is true; when it is false, give no tweak control."));
});

test("create-campaign: the summary names the hero question of step 4, and step 4 has two headed cases, flag-on first", () => {
  const s = skillText("create-campaign");
  assert.ok(s.includes("and the hero question of step 4 (it differs by account)"));
  assert.ok(!s.includes("and whether they have their own hero images"));
  const a = s.indexOf("**A. If `tweak_hero` is in your tools:**"), b = s.indexOf("**B. Otherwise (no `tweak_hero` in your tools):**");
  assert.ok(a > 0 && b > a);
  assert.ok(s.slice(a, b).includes(THREE_WAY));
  assert.ok(!s.slice(a, b).includes("Do you have your own hero images?"));
  assert.ok(s.slice(b).includes("Do you have your own hero images?"));
});
