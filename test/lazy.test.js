"use strict";

/**
 * Lazy-loading guards.
 *
 * Each JSON asset is required from inside its accessor function, so importing
 * the package does not parse 8 MB of city data. That is the single most
 * valuable property of this module's design and it is easy to destroy by
 * hoisting a require to the top of the file, so it is asserted here rather
 * than left to code review.
 *
 * Run in its own process via a child, because require.cache is global and the
 * other suites load everything.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");

/** Run `code` in a fresh node process with this package's root as cwd. */
function inFreshProcess(code) {
    return execFileSync(process.execPath, ["-e", code], {
        cwd: ROOT,
        encoding: "utf8"
    }).trim();
}

/** Which of the three assets are in require.cache, as a sorted list. */
const LOADED = `
const loaded = () => Object.keys(require.cache)
    .filter((p) => p.includes("assets"))
    .map((p) => p.split(/[\\\\/]/).pop())
    .sort();
`;

test("requiring the package loads no asset at all", () => {
    const out = inFreshProcess(`${LOADED}
require("./index.js");
console.log(JSON.stringify(loaded()));
`);

    assert.deepEqual(JSON.parse(out), [], "importing the package should parse no JSON");
});

test("getCountry loads only country.json", () => {
    const out = inFreshProcess(`${LOADED}
require("./index.js").getCountry("IN");
console.log(JSON.stringify(loaded()));
`);

    assert.deepEqual(JSON.parse(out), ["country.json"]);
});

test("getState loads only state.json", () => {
    const out = inFreshProcess(`${LOADED}
require("./index.js").getState("IN");
console.log(JSON.stringify(loaded()));
`);

    assert.deepEqual(JSON.parse(out), ["state.json"]);
});

test("city data is not parsed until a city function is called", () => {
    const out = inFreshProcess(`${LOADED}
const lib = require("./index.js");
lib.getCountry("IN");
lib.getState("IN");
const before = loaded();
lib.getCitiesOfCountry("IN");
console.log(JSON.stringify({ before: before, after: loaded() }));
`);

    const { before, after } = JSON.parse(out);
    assert.ok(!before.includes("city.json"), "city.json was parsed before any city call");
    assert.ok(after.includes("city.json"), "city.json should be parsed after a city call");
});
