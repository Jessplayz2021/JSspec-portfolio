// Swaps the swearing in leaderboard-data.js for the public version. The Matsumi board itself
// isn't touched. Run `npm run tidy:board` after every export; `npm test` fails if any is left.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// [what Matsumi says, what the site says], first match first. Upper and lower case are ignored.
export const SWAPS = [
    ["JS UHHH fuck it", "JS UHHH send it"],
    ["JS Fuck it", "JS Send it"],
    ["it fucking murdered the opps", "it absolutely buried the opps"],
    ["Grips your ass and gaps you", "Grips, then gaps you"],
    ["Fucked around and found out", "Messed around and found out"],
    ["Fucked around a made a hypercar wear a tuxedo", "Messed around and made a hypercar wear a tuxedo"],
    ["clean car until you shit yourself", "clean car until it scares you"],
    ["Fucking shifting like a proper porsche", "Shifting like a proper porsche"],
    ["its amazing, MOTHERFUCKER gripped", "its amazing, the thing GRIPPED"],
    ["Stealthy bitch, gonna fuck you up.", "Stealthy thing, gonna ruin your day."],
    ["but turned out shit", "but turned out rough"],
    ["Preserved but shit, shifting slow", "Preserved but rough, shifting slow"],
    ["a fucking drag build", "a full drag build"],
    ["Boring ASF", "Boring as they come"]
];
export const SWEARING = /fuck|shit|bitch|cunt|wank|twat|bollock|bastard|\bass\b|\barse|\basf\b/i;

export function tidy(text) {
    const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return SWAPS.reduce((result, [from, to]) => result.replace(new RegExp(escape(from), "gi"), () => to), text);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const file = fileURLToPath(new URL("../leaderboard-data.js", import.meta.url));
    const before = readFileSync(file, "utf8");
    const after = tidy(before);
    if (after !== before) writeFileSync(file, after);
    const left = after.split("\n").filter((line) => SWEARING.test(line));
    console.log(after === before ? "Nothing to swap." : "Swapped the swearing in leaderboard-data.js.");
    if (left.length) {
        console.error(`Still there, so add a swap for each in tools/tidy-board.mjs:\n${left.join("\n")}`);
        process.exitCode = 1;
    }
}
