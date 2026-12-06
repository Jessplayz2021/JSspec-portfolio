// Checks the Race leaderboard data and the no-JavaScript fallbacks in the HTML.
// Run with `npm test` (plain `node --test`, no dependencies).
//
// SITE_ROOT points the checks at another copy of the site, e.g. a corrupted copy in a temp
// folder, so the checks themselves can be tested without touching the real files.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const siteRoot = process.env.SITE_ROOT || fileURLToPath(new URL("..", import.meta.url));

// ---- Pure helpers ----------------------------------------------------------------------------

// leaderboard-data.js is a browser script that sets window.JS_LEADERBOARD.
export function loadLeaderboard(source) {
    const sandbox = { window: {} };
    vm.runInNewContext(source, sandbox, { filename: "leaderboard-data.js", timeout: 1000 });
    // Copy it out of the sandbox so its arrays and objects compare like ordinary ones.
    const data = sandbox.window.JS_LEADERBOARD;
    return data === undefined ? undefined : JSON.parse(JSON.stringify(data));
}

// "2:18.066" -> 138066. Returns null if the text isn't m:ss.mmm.
export function timeToMs(time) {
    const match = /^(\d+):([0-5]\d)\.(\d{3})$/.exec(time);
    if (!match) return null;
    return (Number(match[1]) * 60 + Number(match[2])) * 1000 + Number(match[3]);
}

// Same car matching as script.js.
export const carKey = (car) => car.trim().toLocaleLowerCase().replace(/\s+/g, " ");

// Same fastest-first order as script.js.
export const rankedRuns = (runs) => [...runs].sort((a, b) => a.ms - b.ms || a.rank - b.rank);

// Same rule as script.js: the fastest run of that car, with that status when one is given.
export function findFeatureRun(runs, car, status) {
    return rankedRuns(runs).find((run) => carKey(run.car) === carKey(car)
        && (!status || run.status.trim() === status));
}

const decodeHtml = (text) => text
    .replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const attr = (attrs, name) => {
    const match = new RegExp(`\\b${name}="([^"]*)"`).exec(attrs);
    return match ? decodeHtml(match[1]) : undefined;
};
const stripTags = (html) => decodeHtml(html.replace(/<[^>]*>/g, "")).trim();

// The hard-coded text inside every data-board-total element.
export function boardTotals(html) {
    return [...html.matchAll(/<(\w+)\b[^>]*\bdata-board-total\b[^>]*>([\s\S]*?)<\/\1>/g)]
        .map((match) => stripTags(match[2]));
}

// Every featured card: the car/status it asks for and its hard-coded (no-JS) time and class.
export function featureCards(html) {
    return [...html.matchAll(/<(\w+)\b([^>]*\bdata-feature-car="[^"]*"[^>]*)>([\s\S]*?)<\/\1>/g)]
        .map((match) => {
            const inner = match[3];
            const time = /<strong\b[^>]*>([\s\S]*?)<\/strong>/.exec(inner);
            const bracket = /<(\w+)\b[^>]*\bdata-feature-class\b[^>]*>([\s\S]*?)<\/\1>/.exec(inner);
            return {
                car: attr(match[2], "data-feature-car"),
                status: attr(match[2], "data-feature-status"),
                time: time ? stripTags(time[1]) : null,
                bracket: bracket ? stripTags(bracket[2]) : null
            };
        });
}

// Text that means a value was never filled in, or came through as a broken value.
const placeholderValue = /^(?:tbd|tbc|todo|fixme|n\/?a|none|null|undefined|nan|placeholder|xxx+|\?+|-+|—|–)$/i;
const brokenValue = /\[object Object\]|\bundefined\b|\bNaN\b|lorem ipsum/i;
export function textProblem(value) {
    if (typeof value !== "string") return "is not text";
    if (value.trim() === "") return value === "" ? "is empty" : "is only whitespace";
    if (value !== value.trim()) return "has spaces at the start or end";
    if (placeholderValue.test(value)) return `is a placeholder (${JSON.stringify(value)})`;
    if (brokenValue.test(value)) return `looks broken (${JSON.stringify(value)})`;
    return null;
}

// ---- Load the site ---------------------------------------------------------------------------

const runs = loadLeaderboard(readFileSync(join(siteRoot, "leaderboard-data.js"), "utf8"));
const raceHtml = readFileSync(join(siteRoot, "race.html"), "utf8");

function htmlFiles(dir) {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return htmlFiles(path);
        return entry.name.endsWith(".html") ? [path] : [];
    });
}

const label = (run) => `#${run.rank} ${run.car} ${run.time}`;

// ---- Checks ----------------------------------------------------------------------------------

test("the leaderboard is a non-empty list", () => {
    assert.ok(Array.isArray(runs), "window.JS_LEADERBOARD should be an array");
    assert.ok(runs.length > 0, "the leaderboard has no runs");
});

test("every run has the required fields with the right types", () => {
    const problems = [];
    runs.forEach((run, index) => {
        const where = `entry ${index} (${run?.car ?? "no car"})`;
        if (!run || typeof run !== "object") { problems.push(`${where}: not an object`); return; }
        for (const field of ["car", "class", "time", "status", "notes"]) {
            if (typeof run[field] !== "string") problems.push(`${where}: ${field} should be text, got ${JSON.stringify(run[field])}`);
        }
        for (const field of ["pi", "ms", "rank", "sourceRow"]) {
            if (!Number.isInteger(run[field]) || run[field] <= 0) problems.push(`${where}: ${field} should be a whole number above 0, got ${JSON.stringify(run[field])}`);
        }
        if (typeof run.class === "string" && !/^[A-Z][A-Z0-9]*$/.test(run.class)) problems.push(`${where}: class ${JSON.stringify(run.class)} isn't like X, R, S2, A`);
        if (Number.isInteger(run.pi) && (run.pi < 100 || run.pi > 999)) problems.push(`${where}: PI ${run.pi} is outside 100-999`);
    });
    const rows = runs.map((run) => run.sourceRow);
    const repeatedRows = rows.filter((row, index) => rows.indexOf(row) !== index);
    if (repeatedRows.length) problems.push(`sourceRow used more than once: ${[...new Set(repeatedRows)].join(", ")}`);
    assert.deepEqual(problems, []);
});

test("ranks are unique and run 1, 2, 3 ... with no gaps", () => {
    const ranks = runs.map((run) => run.rank).sort((a, b) => a - b);
    const repeated = ranks.filter((rank, index) => index > 0 && rank === ranks[index - 1]);
    assert.deepEqual([...new Set(repeated)], [], "these ranks are used more than once");
    assert.deepEqual(ranks, runs.map((_, index) => index + 1), `ranks should be 1-${runs.length} with no gaps`);
});

test("ranks follow the times (a faster run is never ranked below a slower one)", () => {
    const byRank = [...runs].sort((a, b) => a.rank - b.rank);
    const outOfOrder = byRank.slice(1)
        .filter((run, index) => run.ms < byRank[index].ms)
        .map((run) => label(run));
    assert.deepEqual(outOfOrder, []);
});

test("ms matches the displayed time", () => {
    const problems = runs.flatMap((run) => {
        const ms = timeToMs(run.time);
        if (ms === null) return [`${label(run)}: time isn't in m:ss.mmm form`];
        return ms === run.ms ? [] : [`${label(run)}: time says ${ms} ms but ms is ${run.ms}`];
    });
    assert.deepEqual(problems, []);
});

test("no run has empty or placeholder text", () => {
    const problems = [];
    for (const run of runs) {
        for (const [field, value] of Object.entries(run)) {
            if (typeof value !== "string") continue;
            const problem = textProblem(value);
            // Empty notes are allowed here: script.js shows "No notes recorded for this run."
            // The todo check below lists them separately.
            if (problem && !(field === "notes" && value === "")) problems.push(`${label(run)}: ${field} ${problem}`);
        }
    }
    assert.deepEqual(problems, []);
});

test("every run has notes", {
    todo: "Jess to decide: 2 runs have empty notes on 6 Dec 2026 (#17 Ferrari 488 Pista, #91 Toyota Trueno AE86 (non-JS)). "
        + "The page shows \"No notes recorded for this run.\" for them. Fill them in Matsumi and re-export, "
        + "or delete this check if empty notes are fine."
}, () => {
    assert.deepEqual(runs.filter((run) => run.notes === "").map(label), []);
});

test("every featured car on race.html matches a run", () => {
    const cards = featureCards(raceHtml);
    assert.ok(cards.length > 0, "race.html has no data-feature-car cards");
    const unmatched = cards
        .filter((card) => !findFeatureRun(runs, card.car, card.status))
        .map((card) => `${card.car}${card.status ? ` (status ${card.status})` : ""}`);
    assert.deepEqual(unmatched, [], "these featured cards would silently show their hard-coded time");
});

test("featured cards' hard-coded (no-JS) time and class/PI match the run", () => {
    const problems = [];
    for (const card of featureCards(raceHtml)) {
        const run = findFeatureRun(runs, card.car, card.status);
        if (!run) continue; // reported by the check above
        if (card.time !== run.time) problems.push(`${card.car}: HTML says ${card.time}, the run is ${run.time}`);
        if (card.bracket !== null && card.bracket !== `${run.class} ${run.pi}`) {
            problems.push(`${card.car}: HTML says ${card.bracket}, the run is ${run.class} ${run.pi}`);
        }
    }
    assert.deepEqual(problems, []);
});

test("the no-JS run count in the HTML equals the number of runs", () => {
    assert.ok(boardTotals(raceHtml).length > 0, "race.html has no data-board-total count");
    const problems = [];
    for (const file of htmlFiles(siteRoot)) {
        for (const total of boardTotals(readFileSync(file, "utf8"))) {
            if (total !== String(runs.length)) problems.push(`${relative(siteRoot, file)} says ${total}, the data has ${runs.length}`);
        }
    }
    assert.deepEqual(problems, []);
});

// ---- The helpers themselves ------------------------------------------------------------------

test("helpers: times, text and HTML parsing", () => {
    assert.equal(timeToMs("2:18.066"), 138066);
    assert.equal(timeToMs("0:59.999"), 59999);
    assert.equal(timeToMs("2:60.000"), null);
    assert.equal(timeToMs("2:18.06"), null);
    assert.equal(textProblem("JS OG"), null);
    assert.equal(textProblem(""), "is empty");
    assert.match(textProblem("TBD"), /placeholder/);
    assert.match(textProblem("undefined"), /placeholder/);
    assert.match(textProblem("car [object Object]"), /broken/);
    assert.deepEqual(boardTotals("<p>All <span data-board-total>42</span> runs</p>"), ["42"]);
    assert.deepEqual(featureCards('<div class="metric" data-feature-car="A &amp; B" data-feature-status="JS"><strong>1:00.000</strong><span data-feature-class>X 999</span></div>'),
        [{ car: "A & B", status: "JS", time: "1:00.000", bracket: "X 999" }]);
    const sample = [{ car: "Car", status: "Old", ms: 2, rank: 2 }, { car: "car ", status: "JS", ms: 1, rank: 1 }];
    assert.equal(findFeatureRun(sample, "CAR").ms, 1);
    assert.equal(findFeatureRun(sample, "Car", "Old").ms, 2);
    assert.equal(findFeatureRun(sample, "Other"), undefined);
});
