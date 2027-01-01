# CLI Arguments

The `cliArguments` module reads arguments from `process.argv`.

```javascript
const { cliArguments } = require('@beauraines/node-helpers')

const positional = cliArguments.getParameters()
const named = cliArguments.getNamedArguments()
```

## Functions

- `getParameters()`: Returns positional values after the executable and script paths, as strings.
- `getNamedArguments()`: Parses long options in `--key=value` or `--key value` form. An option without a value is `true`. Short options such as `-d` are not supported.

For example, `node script.js alice --age=42 --verbose` produces `['alice']` from `getParameters()` and `{ age: '42', verbose: true }` from `getNamedArguments()`.
