"use strict";

/**
 * find-country-state-city
 *
 * Data files are loaded lazily and indexed once, so repeated lookups are
 * served from pre-built maps instead of re-scanning the raw JSON.
 */

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Validate a user supplied lookup argument.
 *
 * @param {unknown} value
 * @param {string} fnName  Name of the public function, used in the error message.
 * @param {string} argName Name of the argument, used in the error message.
 * @returns {string|undefined} The normalised (trimmed, lower-cased) value, or
 *   `undefined` when the caller omitted the argument.
 */
function normalizeArg(value, fnName, argName) {
    if (value === undefined || value === null || value === "") {
        return undefined;
    }
    if (typeof value !== "string") {
        throw new TypeError(
            fnName + "(): expected " + argName + " to be a string, received " + typeof value
        );
    }
    const trimmed = value.trim();
    return trimmed === "" ? undefined : trimmed.toLowerCase();
}

/** Push `value` onto the array stored at `key`, creating the array if needed. */
function pushTo(map, key, value) {
    const bucket = map.get(key);
    if (bucket === undefined) {
        map.set(key, [value]);
    } else {
        bucket.push(value);
    }
}

/** Shallow-copy every object so callers can never mutate the cached data. */
function copyAll(list) {
    const out = new Array(list.length);
    for (let i = 0; i < list.length; i++) {
        out[i] = Object.assign({}, list[i]);
    }
    return out;
}

// ---------------------------------------------------------------------------
// Country index
// ---------------------------------------------------------------------------

/**
 * Former and alternate country names mapped to the `name` currently held in
 * assets/country.json. Keys must be lowercase.
 *
 * These are consulted only when an exact match on name, alpha-2 code or
 * alpha-3 code finds nothing, so canonical values always win. The map keeps
 * calls such as `getCountry('Turkey')` working now that the data carries the
 * current ISO 3166-1 names, and it also accepts the ASCII spellings of names
 * that are stored with diacritics.
 */
const NAME_ALIASES = {
    // superseded ISO 3166-1 names
    "turkey": "Türkiye",
    "swaziland": "Eswatini",
    "macedonia": "North Macedonia",
    "macedonia, the former yugoslav republic of": "North Macedonia",
    "czech republic": "Czechia",
    "cape verde": "Cabo Verde",
    "libyan arab jamahiriya": "Libya",
    "palestinian territory, occupied": "Palestine, State of",
    "palestine": "Palestine, State of",
    // ASCII spellings of names stored with diacritics
    "turkiye": "Türkiye",
    "aland islands": "Åland Islands",
    "cote d'ivoire": "Côte d'Ivoire",
    "ivory coast": "Côte d'Ivoire",
    "curacao": "Curaçao",
    "reunion": "Réunion",
    "saint barthelemy": "Saint Barthélemy",
    // SX was previously published under the French side's name
    "st martin": "Sint Maarten (Dutch part)",
    "sint maarten": "Sint Maarten (Dutch part)",
    // other names in common use
    "burma": "Myanmar"
};

let countryData = null;

function countries() {
    if (countryData === null) {
        const rows = require("./assets/country.json");
        const byName = new Map();
        const byCode = new Map();

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            if (row.name) pushTo(byName, String(row.name).toLowerCase(), row);
            if (row.code) pushTo(byCode, String(row.code).toLowerCase(), row);
            if (row.alpha_3) pushTo(byCode, String(row.alpha_3).toLowerCase(), row);
        }

        countryData = { rows: rows, byName: byName, byCode: byCode };
    }
    return countryData;
}

// ---------------------------------------------------------------------------
// State index
// ---------------------------------------------------------------------------

let stateData = null;

function states() {
    if (stateData === null) {
        const rows = require("./assets/state.json");
        const byCountry = new Map();

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            if (row.countryCode) {
                pushTo(byCountry, String(row.countryCode).toLowerCase(), row);
            }
        }

        stateData = { rows: rows, byCountry: byCountry };
    }
    return stateData;
}

// ---------------------------------------------------------------------------
// City index
// ---------------------------------------------------------------------------

// city.json stores each city as a positional array to keep the file small.
const CITY_KEYS = ["name", "countryCode", "stateCode", "latitude", "longitude"];

let cityData = null;

function toCity(row) {
    return {
        name: row[0],
        countryCode: row[1],
        stateCode: row[2],
        latitude: row[3],
        longitude: row[4]
    };
}

function cities() {
    if (cityData === null) {
        const rows = require("./assets/city.json");
        const byName = new Map();
        const byCountry = new Map();
        const byState = new Map();

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const country = row[1] ? String(row[1]).toLowerCase() : "";
            const state = row[2] ? String(row[2]).toLowerCase() : "";

            if (row[0]) pushTo(byName, String(row[0]).toLowerCase(), row);
            if (country) {
                pushTo(byCountry, country, row);
                pushTo(byState, country + "|" + state, row);
            }
        }

        cityData = { rows: rows, byName: byName, byCountry: byCountry, byState: byState };
    }
    return cityData;
}

function citiesFrom(rows) {
    if (rows === undefined) return [];
    const out = new Array(rows.length);
    for (let i = 0; i < rows.length; i++) {
        out[i] = toCity(rows[i]);
    }
    return out;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Get every country, or look one up by name, ISO alpha-2 code or alpha-3 code.
 *
 * @param {string} [name] Country name (e.g. `"India"`), alpha-2 code (`"IN"`)
 *   or alpha-3 code (`"IND"`). A former name such as `"Turkey"` also resolves.
 *   Case-insensitive.
 * @returns {Array<Object>} Matching countries, or all countries when `name` is omitted.
 */
function getCountry(name) {
    const key = normalizeArg(name, "getCountry", "name");
    const index = countries();

    if (key === undefined) {
        return copyAll(index.rows);
    }

    const direct = index.byName.get(key) || index.byCode.get(key);
    if (direct !== undefined) {
        return copyAll(direct);
    }

    const alias = NAME_ALIASES[key];
    if (alias !== undefined) {
        return copyAll(index.byName.get(alias.toLowerCase()) || []);
    }

    return [];
}

/**
 * Get every state, or every state of one country.
 *
 * @param {string} [code] Country code (e.g. `"IN"`). Case-insensitive.
 * @returns {Array<Object>} Matching states, or all states when `code` is omitted.
 */
function getState(code) {
    const key = normalizeArg(code, "getState", "code");
    const index = states();

    if (key === undefined) {
        return copyAll(index.rows);
    }
    return copyAll(index.byCountry.get(key) || []);
}

/**
 * Get every city, or every city with a given name.
 *
 * @param {string} [name] City name (e.g. `"Delhi"`). Case-insensitive.
 * @returns {Array<Object>} Matching cities, or all cities when `name` is omitted.
 */
function getCities(name) {
    const key = normalizeArg(name, "getCities", "name");
    const index = cities();

    if (key === undefined) {
        return citiesFrom(index.rows);
    }
    return citiesFrom(index.byName.get(key));
}

/**
 * Get every city of one country.
 *
 * @param {string} countryCode Country code (e.g. `"IN"`). Case-insensitive.
 * @returns {Array<Object>} Matching cities, or `[]` when `countryCode` is omitted.
 */
function getCitiesOfCountry(countryCode) {
    const key = normalizeArg(countryCode, "getCitiesOfCountry", "countryCode");
    if (key === undefined) return [];

    return citiesFrom(cities().byCountry.get(key));
}

/**
 * Get every city of one state within one country.
 *
 * @param {string} countryCode Country code (e.g. `"IN"`). Case-insensitive.
 * @param {string} stateCode   State code (e.g. `"GJ"`). Case-insensitive.
 * @returns {Array<Object>} Matching cities, or `[]` when either code is omitted.
 */
function getCitiesOfState(countryCode, stateCode) {
    const country = normalizeArg(countryCode, "getCitiesOfState", "countryCode");
    const state = normalizeArg(stateCode, "getCitiesOfState", "stateCode");
    if (country === undefined || state === undefined) return [];

    return citiesFrom(cities().byState.get(country + "|" + state));
}

module.exports.getCountry = getCountry;
module.exports.getState = getState;
module.exports.getCities = getCities;
module.exports.getCitiesOfCountry = getCitiesOfCountry;
module.exports.getCitiesOfState = getCitiesOfState;
module.exports.CITY_KEYS = CITY_KEYS;
