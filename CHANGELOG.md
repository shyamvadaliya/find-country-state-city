# Changelog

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
