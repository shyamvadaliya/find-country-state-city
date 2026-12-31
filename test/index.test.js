"use strict";

/**
 * Zero-dependency test suite. Run with `npm test`.
 */

const assert = require("assert");
const lib = require("../index.js");

let passed = 0;
const failures = [];

function test(name, fn) {
    try {
        fn();
        passed++;
    } catch (err) {
        failures.push({ name: name, err: err });
    }
}

// --- getCountry -----------------------------------------------------------

test("getCountry() returns every country", function () {
    const all = lib.getCountry();
    assert.ok(Array.isArray(all));
    assert.ok(all.length > 200, "expected 200+ countries, got " + all.length);
});

test("getCountry() looks up by name, case-insensitively", function () {
    assert.strictEqual(lib.getCountry("india")[0].code, "IN");
    assert.strictEqual(lib.getCountry("INDIA")[0].code, "IN");
    assert.strictEqual(lib.getCountry("  India  ")[0].code, "IN");
});

test("getCountry() looks up by alpha-2 code", function () {
    const result = lib.getCountry("IN");
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].name, "India");
});

test("getCountry() looks up by alpha-3 code", function () {
    const result = lib.getCountry("IND");
    assert.strictEqual(result.length, 1);
    assert.strictEqual(result[0].name, "India");
});

test("getCountry() returns [] for an unknown country", function () {
    assert.deepStrictEqual(lib.getCountry("Wakanda"), []);
});

test("getCountry() rejects a non-string argument", function () {
    assert.throws(function () { lib.getCountry(91); }, TypeError);
    assert.throws(function () { lib.getCountry({}); }, TypeError);
});

test("getCountry() result cannot mutate the cached data", function () {
    const before = lib.getCountry().length;
    const list = lib.getCountry();
    list.push({ injected: true });
    list[0].name = "Mutated";
    assert.strictEqual(lib.getCountry().length, before);
    assert.notStrictEqual(lib.getCountry()[0].name, "Mutated");
});

// --- getState -------------------------------------------------------------

test("getState() returns every state", function () {
    const all = lib.getState();
    assert.ok(all.length > 4000, "expected 4000+ states, got " + all.length);
});

test("getState(code) filters by country code", function () {
    const indian = lib.getState("IN");
    assert.ok(indian.length > 20);
    assert.ok(indian.every(function (s) { return s.countryCode === "IN"; }));
    assert.ok(indian.some(function (s) { return s.name === "Gujarat"; }));
});

test("getState(code) is case-insensitive", function () {
    assert.strictEqual(lib.getState("in").length, lib.getState("IN").length);
});

test("getState() returns [] for an unknown code", function () {
    assert.deepStrictEqual(lib.getState("ZZ"), []);
});

test("getState() rejects a non-string argument", function () {
    assert.throws(function () { lib.getState(1); }, TypeError);
});

test("getState() result cannot mutate the cached data", function () {
    const before = lib.getState().length;
    lib.getState().push({ injected: true });
    assert.strictEqual(lib.getState().length, before);
});

// --- getCities ------------------------------------------------------------

test("getCities() returns every city with the documented shape", function () {
    const all = lib.getCities();
    assert.ok(all.length > 100000, "expected 100k+ cities, got " + all.length);
    assert.deepStrictEqual(Object.keys(all[0]), [
        "name", "countryCode", "stateCode", "latitude", "longitude"
    ]);
});

test("getCities(name) filters by city name", function () {
    const delhi = lib.getCities("Delhi");
    assert.ok(delhi.length >= 1);
    assert.ok(delhi.every(function (c) { return c.name.toLowerCase() === "delhi"; }));
});

test("getCities(name) is case-insensitive", function () {
    assert.strictEqual(lib.getCities("delhi").length, lib.getCities("DELHI").length);
});

test("getCities() returns [] for an unknown city", function () {
    assert.deepStrictEqual(lib.getCities("Atlantis-does-not-exist"), []);
});

test("getCities() rejects a non-string argument", function () {
    assert.throws(function () { lib.getCities(42); }, TypeError);
});

// --- getCitiesOfCountry ---------------------------------------------------

test("getCitiesOfCountry() filters by country", function () {
    const indian = lib.getCitiesOfCountry("IN");
    assert.ok(indian.length > 1000, "expected 1000+ Indian cities, got " + indian.length);
    assert.ok(indian.every(function (c) { return c.countryCode === "IN"; }));
});

test("getCitiesOfCountry() is case-insensitive", function () {
    assert.strictEqual(lib.getCitiesOfCountry("in").length, lib.getCitiesOfCountry("IN").length);
});

test("getCitiesOfCountry() returns [] when the code is missing or unknown", function () {
    assert.deepStrictEqual(lib.getCitiesOfCountry(), []);
    assert.deepStrictEqual(lib.getCitiesOfCountry(""), []);
    assert.deepStrictEqual(lib.getCitiesOfCountry("ZZ"), []);
});

// --- getCitiesOfState -----------------------------------------------------

test("getCitiesOfState() filters by country and state", function () {
    const gj = lib.getCitiesOfState("IN", "GJ");
    assert.ok(gj.length > 100, "expected 100+ Gujarat cities, got " + gj.length);
    assert.ok(gj.every(function (c) {
        return c.countryCode === "IN" && c.stateCode === "GJ";
    }));
});

test("getCitiesOfState() is case-insensitive", function () {
    assert.strictEqual(
        lib.getCitiesOfState("in", "gj").length,
        lib.getCitiesOfState("IN", "GJ").length
    );
});

test("getCitiesOfState() returns [] when either code is missing", function () {
    assert.deepStrictEqual(lib.getCitiesOfState("IN"), []);
    assert.deepStrictEqual(lib.getCitiesOfState(undefined, "GJ"), []);
    assert.deepStrictEqual(lib.getCitiesOfState("IN", "ZZ"), []);
});

test("getCitiesOfState() results are a subset of getCitiesOfCountry()", function () {
    const gj = lib.getCitiesOfState("IN", "GJ");
    const india = lib.getCitiesOfCountry("IN");
    assert.ok(gj.length <= india.length);
});

// --- performance ----------------------------------------------------------

test("repeated country-scoped lookups stay fast", function () {
    lib.getCitiesOfCountry("IN"); // warm the index
    const start = Date.now();
    for (let i = 0; i < 20; i++) {
        lib.getCitiesOfState("IN", "GJ");
    }
    const elapsed = Date.now() - start;
    assert.ok(elapsed < 500, "20 state lookups took " + elapsed + "ms, expected < 500ms");
});

// --- report ---------------------------------------------------------------

console.log("passed: " + passed + ", failed: " + failures.length);
for (const f of failures) {
    console.error("\nFAILED: " + f.name + "\n  " + f.err.message);
}
if (failures.length > 0) process.exit(1);
