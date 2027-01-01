# Credentials

The `credentials` module reads and validates a JSON credentials file.

```javascript
const { credentials } = require('@beauraines/node-helpers')

const auth = await credentials.getCredentials('/path/to/credentials.json')
```

## Functions

- `getCredentials(file)`: Reads the given path as JSON and requires a `token` property. If the file is missing or invalid, it logs an error and exits the process with status 1.

The credentials object returned by this module must include `token`.
