/**
 * A country record from `assets/country.json`.
 */
export interface Country {
    /** English country name, e.g. `"India"`. */
    name: string;
    /** ISO 3166-1 alpha-2 code, e.g. `"IN"`. */
    code: string;
    /** Numeric id used internally by the dataset. */
    id: number;
    /** International dialling code, e.g. `91`. */
    phone: number;
    /** Currency symbol, e.g. `"₹"`. */
    symbol: string;
    /** Capital city, e.g. `"New Delhi"`. */
    capital: string;
    /** ISO 4217 currency code, e.g. `"INR"`. */
    currency: string;
    /** Continent name, e.g. `"Asia"`. */
    continent: string;
    /** Continent code, e.g. `"AS"`. */
    continent_code: string;
    /** ISO 3166-1 alpha-3 code, e.g. `"IND"`. */
    alpha_3: string;
}

/**
 * A state / province / region record from `assets/state.json`.
 */
export interface State {
    /** State name, e.g. `"Gujarat"`. */
    name: string;
    /** ISO 3166-2 subdivision code, e.g. `"GJ"`. */
    isoCode: string;
    /** ISO 3166-1 alpha-2 code of the parent country, e.g. `"IN"`. */
    countryCode: string;
    /** Latitude as a decimal string, e.g. `"22.25865200"`. */
    latitude: string;
    /** Longitude as a decimal string, e.g. `"71.19238050"`. */
    longitude: string;
}

/**
 * A city record from `assets/city.json`.
 */
export interface City {
    /** City name, e.g. `"Gondal"`. */
    name: string;
    /** ISO 3166-1 alpha-2 code of the country, e.g. `"IN"`. */
    countryCode: string;
    /** ISO 3166-2 code of the state, e.g. `"GJ"`. */
    stateCode: string;
    /** Latitude as a decimal string, e.g. `"21.96074000"`. */
    latitude: string;
    /** Longitude as a decimal string, e.g. `"70.80255000"`. */
    longitude: string;
}

/**
 * Get every country, or look one up by name, alpha-2 code or alpha-3 code.
 *
 * Matching is case-insensitive and surrounding whitespace is ignored.
 * Returns `[]` when nothing matches.
 *
 * @throws {TypeError} If `name` is given but is not a string.
 *
 * @example
 * getCountry();        // every country
 * getCountry('india'); // [{ name: 'India', code: 'IN', ... }]
 * getCountry('IN');    // [{ name: 'India', code: 'IN', ... }]
 * getCountry('IND');   // [{ name: 'India', code: 'IN', ... }]
 * getCountry('Turkey');// [{ name: 'Türkiye', code: 'TR', ... }] — former name
 *
 * Former ISO 3166-1 names (`"Turkey"`, `"Swaziland"`, `"Czech Republic"`, ...)
 * and the ASCII spellings of names stored with diacritics (`"Curacao"`,
 * `"Reunion"`, ...) resolve to the current record. They are consulted only
 * when name, alpha-2 and alpha-3 all miss, so canonical values always win.
 */
export declare function getCountry(name?: string): Country[];

/**
 * Get every state, or every state belonging to one country.
 *
 * Matching is case-insensitive. Returns `[]` when nothing matches.
 *
 * @param code ISO 3166-1 alpha-2 country code, e.g. `"IN"`.
 * @throws {TypeError} If `code` is given but is not a string.
 *
 * @example
 * getState();     // every state
 * getState('IN'); // every state of India
 */
export declare function getState(code?: string): State[];

/**
 * Get every city, or every city with a given name.
 *
 * City names are not unique across the dataset, so this can return several
 * records. Matching is case-insensitive. Returns `[]` when nothing matches.
 *
 * @throws {TypeError} If `name` is given but is not a string.
 *
 * @example
 * getCities();        // every city (~148k records)
 * getCities('Delhi'); // every city named Delhi
 */
export declare function getCities(name?: string): City[];

/**
 * Get every city belonging to one country.
 *
 * Matching is case-insensitive. Returns `[]` when `countryCode` is omitted,
 * empty, or matches nothing.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code, e.g. `"IN"`.
 * @throws {TypeError} If `countryCode` is given but is not a string.
 *
 * @example
 * getCitiesOfCountry('IN');
 */
export declare function getCitiesOfCountry(countryCode?: string): City[];

/**
 * Get every city belonging to one state within one country.
 *
 * Matching is case-insensitive. Returns `[]` when either code is omitted,
 * empty, or matches nothing.
 *
 * @param countryCode ISO 3166-1 alpha-2 country code, e.g. `"IN"`.
 * @param stateCode   ISO 3166-2 subdivision code, e.g. `"GJ"`.
 * @throws {TypeError} If either code is given but is not a string.
 *
 * @example
 * getCitiesOfState('IN', 'GJ');
 */
export declare function getCitiesOfState(countryCode?: string, stateCode?: string): City[];

/**
 * The property order used by the positional rows inside `assets/city.json`.
 * Exposed for consumers that read the raw data file directly.
 */
export declare const CITY_KEYS: readonly ["name", "countryCode", "stateCode", "latitude", "longitude"];
