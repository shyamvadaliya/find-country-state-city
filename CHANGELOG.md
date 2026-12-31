# Changelog

## 4.0.0

### Breaking

- **Country names updated to current ISO 3166-1.** `Turkey` is now `Türkiye`,
  `Swaziland` is `Eswatini`, `Macedonia, the Former Yugoslav Republic of` is
  `North Macedonia`, `Czech Republic` is `Czechia`, `Cape Verde` is
  `Cabo Verde`, `Libyan Arab Jamahiriya` is `Libya` and
  `Palestinian Territory, Occupied` is `Palestine, State of`. Names that were
  stored without their diacritics now carry them: `Åland Islands`,
  `Côte d'Ivoire`, `Curaçao`, `Réunion`, `Saint Barthélemy`.
  `getCountry()` accepts the former and ASCII spellings as aliases, so existing
  lookups keep working, but code comparing the returned `name` to a hard-coded
  string must be updated.
- **Dissolved entities removed.** `AN` (Netherlands Antilles, dissolved 2010)
  and `CS` (Serbia and Montenegro, dissolved 2006) are gone, taking the count
  from 252 to 250. Neither had any state or city rows, so nothing was orphaned.
- **`engines.node` raised to `>=18.0.0`** (was `>=14`). The test suite uses the
  built-in `node:test` runner, which needs 18. The library itself has no
  syntax requiring 18, but an untested claim is not worth making.

### Fixed

- **Currencies.** Croatia `HRK` → `EUR` (2023), Bulgaria `BGN` → `EUR` (2026),
  Venezuela `VEF` → `VES`, Mauritania `MRO` → `MRU`,
  São Tomé and Príncipe `STD` → `STN`, Sierra Leone `SLL` → `SLE`,
  Zimbabwe `ZWL` → `ZWG`, Curaçao and Sint Maarten `ANG` → `XCG`. Antarctica,
  South Georgia and Palestine now carry an empty `currency` rather than an
  invented or de-facto one.
- **Capitals.** Burundi `Bujumbura` → `Gitega`, Palau `Melekeok` → `Ngerulmud`,
  Kazakhstan's region record `Nur-Sultan` → `Astana` (reverted 2022, in both
  `state.json` and `city.json`), Ukraine `Kiev` → `Kyiv`, plus corrected
  spellings for Bern, Singapore, Tripoli, Ulaanbaatar, Laayoune, South Tarawa,
  Douglas and Ciudad de la Paz.
- **Calling codes.** Fixed for `BV`, `CC`, `CD`, `HM`, `SX`, `TM` and `WS`.
- **Currency symbols.** Corrected for 20+ countries, mostly Arabic-script
  symbols stored with their characters reversed (`ا.د` → `د.ا`) and three-letter
  codes used where a symbol belongs (`KHR` → `៛`, `MRU` → `UM`).
- `RO` had alpha-3 `ROM`; it is `ROU`.

### Added

- **Data-integrity tests** (`test/data.test.js`). Code and currency shapes,
  uniqueness, the absence of superseded names and retired currency codes, and
  referential integrity across all three assets: every state resolves to a
  country, every city resolves to a country and to a state within it. This is
  the class of bug that behavioural tests miss, because a stale lookup still
  returns a record.
- **Lazy-loading tests** (`test/lazy.test.js`). Each suite runs in a child
  process and inspects `require.cache` to assert that importing the package
  parses no JSON at all, and that the 8 MB city file is not touched until a
  city function is called.
- **CI** (`.github/workflows/ci.yml`). Tests on Node 18, 20, 22, 24 and 26,
  plus a job that asserts the published tarball carries exactly the eight
  intended files.

### Changed

- The test suite now runs on the built-in `node:test` runner. It previously ran
  as a plain script that counted its own passes, so a green run reported
  nothing a CI system could read. Still zero dependencies.
- `assets/country.json` is now stored one record per line instead of as one
  42 KB-long line, so future data changes produce a reviewable diff.

## 3.1.0

### Fixed

- `getCountry()` now also matches the alpha-2 code (`"IN"`) and alpha-3 code
  (`"IND"`), not just the country name. Previously `getCountry('IN')` returned
  `[]` even though the returned records expose a `code` field.
- Passing a non-string argument now throws a clear `TypeError` naming the
  function and argument, instead of crashing with
  `name.toLocaleLowerCase is not a function`.
- Returned arrays and objects are copies. Previously calling a method with no
  argument handed back the module's internal array, so a caller doing
  `getCountry().push(...)` permanently corrupted the dataset for the rest of
  the process.
- Removed a no-op `.sort()` in `getCitiesOfCountry()`. It sorted objects with
  the default comparator, which stringifies every element to `"[object Object]"`
  and therefore reordered nothing while still costing CPU.
- Empty and whitespace-only arguments are now treated as "no argument" instead
  of silently matching nothing.

### Performance

- City, state and country data are indexed into lookup maps on first use.
  100 calls to `getCitiesOfState('IN', 'GJ')` dropped from 4,914 ms to 1 ms,
  and peak heap from 268 MB to 78 MB.
- Each data file is loaded lazily, so country or state lookups no longer parse
  the 8 MB city dataset.

### Added

- TypeScript definitions (`index.d.ts`) with `Country`, `State` and `City`
  interfaces and JSDoc on every method.
- A zero-dependency test suite — `npm test` now runs 26 tests instead of
  exiting with an error.
- `files` and `engines` fields in `package.json`, plus `.gitignore` and
  `.npmignore`, so the published tarball ships only the library and its data.
- `CITY_KEYS` export, describing the column order of the positional rows in
  `assets/city.json`.

### Notes

- No breaking changes. Every existing call keeps its signature and return shape.

## 3.0.0 and earlier

See the commit history.
