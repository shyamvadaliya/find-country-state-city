"use strict";

/**
 * Data-integrity tests.
 *
 * These guard the three JSON assets rather than the API surface: code shapes,
 * referential integrity between country/state/city, and the absence of names
 * that ISO 3166-1 has superseded. A stale dataset is the failure mode that
 * behavioural tests do not catch, because every lookup still "works" — it just
 * returns the wrong country.
 */

const test = require("node:test");
const assert = require("node:assert/strict");

const countries = require("../assets/country.json");
const states = require("../assets/state.json");
const cities = require("../assets/city.json");

const lib = require("../index.js");

// --- country shape --------------------------------------------------------

const COUNTRY_FIELDS = [
    "name",
    "code",
    "id",
    "phone",
    "symbol",
    "capital",
    "currency",
    "continent",
    "continent_code",
    "alpha_3"
];

test("every country record has the documented fields", () => {
    for (const country of countries) {
        for (const field of COUNTRY_FIELDS) {
            assert.ok(
                Object.prototype.hasOwnProperty.call(country, field),
                `${country.name} is missing "${field}"`
            );
        }
    }
});

test("every country code is two uppercase letters", () => {
    for (const country of countries) {
        assert.match(country.code, /^[A-Z]{2}$/, `bad code for ${country.name}`);
    }
});

test("every alpha_3 is three uppercase letters", () => {
    for (const country of countries) {
        assert.match(country.alpha_3, /^[A-Z]{3}$/, `bad alpha_3 for ${country.name}`);
    }
});

test("every non-empty currency is a three-letter ISO 4217 code", () => {
    for (const country of countries) {
        if (country.currency === "") continue;
        assert.match(country.currency, /^[A-Z]{3}$/, `bad currency for ${country.name}`);
    }
});

test("every phone value is a number", () => {
    for (const country of countries) {
        assert.equal(typeof country.phone, "number", `bad phone for ${country.name}`);
    }
});

test("continent_code is drawn from the known set", () => {
    const known = new Set(["AF", "AN", "AS", "EU", "NA", "OC", "SA"]);
    for (const country of countries) {
        assert.ok(
            known.has(country.continent_code),
            `${country.name} has continent_code "${country.continent_code}"`
        );
    }
});

test("country codes and alpha_3 codes are unique", () => {
    const codes = countries.map((c) => c.code);
    const alpha3 = countries.map((c) => c.alpha_3);

    assert.equal(new Set(codes).size, codes.length, "duplicate alpha-2 code");
    assert.equal(new Set(alpha3).size, alpha3.length, "duplicate alpha-3 code");
});

// --- staleness ------------------------------------------------------------

test("no country carries a name ISO 3166-1 has superseded", () => {
    const superseded = [
        "Turkey",
        "Swaziland",
        "Czech Republic",
        "Cape Verde",
        "Macedonia, the Former Yugoslav Republic of",
        "Libyan Arab Jamahiriya",
        "Palestinian Territory, Occupied"
    ];
    const present = new Set(countries.map((c) => c.name));

    for (const name of superseded) {
        assert.ok(!present.has(name), `"${name}" is a superseded name and must not be in the data`);
    }
});

test("dissolved entities are not listed", () => {
    // Netherlands Antilles dissolved in 2010; Serbia and Montenegro in 2006.
    for (const code of ["AN", "CS"]) {
        assert.ok(
            !countries.some((c) => c.code === code),
            `${code} names a dissolved entity and must not be in the data`
        );
    }
});

test("currencies that have been redenominated or replaced are gone", () => {
    const retired = {
        HRK: "Croatia adopted the euro in 2023",
        VEF: "Venezuela redenominated to VES in 2018",
        MRO: "Mauritania redenominated to MRU in 2018",
        STD: "Sao Tome and Principe redenominated to STN in 2018"
    };

    for (const [code, why] of Object.entries(retired)) {
        const holders = countries.filter((c) => c.currency === code).map((c) => c.name);
        assert.deepEqual(holders, [], `${code} is retired (${why}) but is still used by ${holders}`);
    }
});

test("no asset still names Nur-Sultan, which reverted to Astana in 2022", () => {
    assert.ok(!states.some((s) => /nur-sultan/i.test(s.name)), "state.json still has Nur-Sultan");
    assert.ok(!cities.some((c) => /nur-sultan/i.test(c[0])), "city.json still has Nur-Sultan");
});

// --- referential integrity ------------------------------------------------

test("every state belongs to a country that exists", () => {
    const valid = new Set(countries.map((c) => c.code.toUpperCase()));
    const orphans = states
        .filter((s) => !valid.has(String(s.countryCode).toUpperCase()))
        .map((s) => `${s.countryCode}:${s.name}`);

    assert.deepEqual(orphans, [], "states referencing a country that is not in country.json");
});

test("every city belongs to a country that exists", () => {
    const valid = new Set(countries.map((c) => c.code.toUpperCase()));
    const orphans = new Set();

    for (const city of cities) {
        const code = String(city[1]).toUpperCase();
        if (!valid.has(code)) orphans.add(code);
    }

    assert.deepEqual([...orphans], [], "cities referencing a country that is not in country.json");
});

test("every city belongs to a state that exists in its country", () => {
    const valid = new Set(
        states.map((s) => `${String(s.countryCode).toUpperCase()}|${String(s.isoCode).toUpperCase()}`)
    );
    const orphans = new Set();

    for (const city of cities) {
        const key = `${String(city[1]).toUpperCase()}|${String(city[2]).toUpperCase()}`;
        if (!valid.has(key)) orphans.add(key);
    }

    assert.deepEqual([...orphans], [], "cities referencing a state that is not in state.json");
});

test("state isoCodes are unique within each country", () => {
    const seen = new Set();
    const dupes = [];

    for (const state of states) {
        const key = `${state.countryCode}|${state.isoCode}`;
        if (seen.has(key)) dupes.push(key);
        else seen.add(key);
    }

    assert.deepEqual(dupes, [], "duplicate (countryCode, isoCode) pairs");
});

test("every city row has the arity CITY_KEYS promises", () => {
    for (let i = 0; i < cities.length; i++) {
        assert.equal(
            cities[i].length,
            lib.CITY_KEYS.length,
            `city row ${i} has ${cities[i].length} fields, expected ${lib.CITY_KEYS.length}`
        );
    }
});

// --- former-name aliases --------------------------------------------------

test("former names still resolve through getCountry", () => {
    const cases = [
        ["Turkey", "Türkiye"],
        ["Swaziland", "Eswatini"],
        ["Czech Republic", "Czechia"],
        ["Macedonia", "North Macedonia"],
        ["Cape Verde", "Cabo Verde"],
        ["Burma", "Myanmar"],
        ["Ivory Coast", "Côte d'Ivoire"]
    ];

    for (const [former, current] of cases) {
        const result = lib.getCountry(former);
        assert.equal(result.length, 1, `getCountry("${former}") found ${result.length} records`);
        assert.equal(result[0].name, current);
    }
});

test("ASCII spellings resolve to the accented names", () => {
    assert.equal(lib.getCountry("Curacao")[0].name, "Curaçao");
    assert.equal(lib.getCountry("Reunion")[0].name, "Réunion");
    assert.equal(lib.getCountry("Aland Islands")[0].name, "Åland Islands");
});

test("the alias fallback is case insensitive", () => {
    assert.deepEqual(lib.getCountry("turkey"), lib.getCountry("TURKEY"));
    assert.equal(lib.getCountry("tUrKeY")[0].name, "Türkiye");
});

test("canonical names and codes take precedence over the alias map", () => {
    // "Palestine" is an alias, but no canonical record is named exactly that,
    // so the alias resolves. A canonical name must never be shadowed.
    for (const country of countries) {
        const direct = lib.getCountry(country.name);
        assert.equal(direct[0].code, country.code, `${country.name} did not resolve to itself`);
    }
});

test("every alias points at exactly one existing country", () => {
    const aliases = [
        "turkey", "swaziland", "macedonia", "macedonia, the former yugoslav republic of",
        "czech republic", "cape verde", "libyan arab jamahiriya",
        "palestinian territory, occupied", "palestine", "turkiye", "aland islands",
        "cote d'ivoire", "ivory coast", "curacao", "reunion", "saint barthelemy",
        "st martin", "sint maarten", "burma"
    ];

    for (const alias of aliases) {
        const result = lib.getCountry(alias);
        assert.equal(result.length, 1, `alias "${alias}" resolved to ${result.length} records`);
    }
});
