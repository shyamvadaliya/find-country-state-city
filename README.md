# find-country-state-city

Find countries, states, and their cities — offline, with no runtime dependencies.

- **252** countries, **4,963** states, **148,038** cities
- Zero dependencies
- TypeScript definitions included
- Data files are loaded lazily and indexed once, so repeated lookups are instant

## Install

```
$ npm install find-country-state-city
```

Requires Node.js 14 or newer.

## Quick start

```js
const findCountryStateCity = require('find-country-state-city');

findCountryStateCity.getCountry('IN');            // => [{ name: 'India', code: 'IN', ... }]
findCountryStateCity.getState('IN');              // => every state of India
findCountryStateCity.getCitiesOfState('IN', 'GJ') // => every city in Gujarat
```

TypeScript works out of the box:

```ts
import { getCountry, Country } from 'find-country-state-city';

const india: Country | undefined = getCountry('IN')[0];
```

## API

| Method | Returns | Notes |
| --- | --- | --- |
| `getCountry(name?)` | `Country[]` | Matches on name, alpha-2 code, alpha-3 code or a former name. All countries when omitted. |
| `getState(code?)` | `State[]` | `code` is a country code. All states when omitted. |
| `getCities(name?)` | `City[]` | Matches on city name. All cities when omitted. |
| `getCitiesOfCountry(countryCode)` | `City[]` | `[]` when omitted. |
| `getCitiesOfState(countryCode, stateCode)` | `City[]` | `[]` when either is omitted. |

All lookups are **case-insensitive** and ignore surrounding whitespace. Every
method returns an array — empty when nothing matches. Returned objects are
copies, so mutating them never affects later calls.

Passing a non-string argument throws a `TypeError` with the offending
function and argument named.

### Country

```js
findCountryStateCity.getCountry();      // all countries
findCountryStateCity.getCountry('india'); // by name
findCountryStateCity.getCountry('IN');    // by alpha-2 code
findCountryStateCity.getCountry('IND');   // by alpha-3 code
findCountryStateCity.getCountry('Turkey'); // former name -> Türkiye
```

```js
{
  name: 'India',
  code: 'IN',
  id: 103,
  phone: 91,
  symbol: '₹',
  capital: 'New Delhi',
  currency: 'INR',
  continent: 'Asia',
  continent_code: 'AS',
  alpha_3: 'IND'
}
```

### State

```js
findCountryStateCity.getState();     // all states
findCountryStateCity.getState('IN'); // states of one country
```

```js
{
  name: 'Gujarat',
  isoCode: 'GJ',
  countryCode: 'IN',
  latitude: '22.25865200',
  longitude: '71.19238050'
}
```

### Cities

```js
findCountryStateCity.getCities();        // all cities (~148k records)
findCountryStateCity.getCities('Delhi'); // every city named Delhi
```

City names are not unique worldwide, so `getCities(name)` can return several
records across different countries.

```js
{
  name: 'Delhi',
  countryCode: 'IN',
  stateCode: 'DL',
  latitude: '28.65195000',
  longitude: '77.23149000'
}
```

### Cities of a country

```js
findCountryStateCity.getCitiesOfCountry('IN');
```

### Cities of a state

```js
findCountryStateCity.getCitiesOfState('IN', 'GJ');
```

## Performance

The first city lookup builds an in-memory index (~120 ms); every lookup after
that is served from it.

| Operation | v3.0.0 | v3.1.0 |
| --- | --- | --- |
| 100 × `getCitiesOfState('IN', 'GJ')` | 4,914 ms | 1 ms |
| 100 × `getCities('Delhi')` | 5,077 ms | 0 ms |
| Peak heap | 268 MB | 78 MB |

`country.json`, `state.json` and `city.json` are each `require`d only when a
method that needs them is first called, so a country-only lookup never loads
the 8 MB city dataset.

## Testing

```
$ npm test
```

Zero dependencies — the suite runs on Node's built-in `node:test` runner and
needs Node 18 or newer. It covers the public API, data integrity (code shapes,
uniqueness, superseded names, and referential integrity across country, state
and city) and the lazy-loading guarantee. CI runs it on Node 18, 20, 22, 24
and 26.

## Data

Country names and currency codes follow ISO 3166-1 and ISO 4217. Names that
have been superseded — `Turkey`, `Swaziland`, `Czech Republic`, `Cape Verde`,
`Macedonia`, `Libyan Arab Jamahiriya`, `Palestinian Territory, Occupied` — and
the ASCII spellings of names stored with diacritics (`Curacao`, `Reunion`,
`Aland Islands`, `Cote d'Ivoire`, `Saint Barthelemy`) are accepted as aliases
by `getCountry()`, so lookups written against older releases keep working.

Dissolved entities are not listed: `AN` (Netherlands Antilles) and `CS` (Serbia
and Montenegro) were removed in 4.0.0.

Data files are loaded lazily. Importing the package parses no JSON; each file
is read the first time a function needs it, so the 8 MB city dataset costs
nothing unless you call a city function.

## License

[MIT](LICENSE)
