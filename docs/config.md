# Configuration

The `config` module reads, validates, and creates JSON config files in the user's home directory.

```javascript
const { config } = require('@beauraines/node-helpers')

await config.createConfig('tool.json', ['org', 'token'])
const settings = await config.readConfig('tool.json')
await config.validateConfig('tool.json', ['org', 'token'])
```

## Functions

- `createConfig(configFile, configProps)`: Creates a JSON template with empty-string values and returns its full path. It does not overwrite an existing file.
- `readConfig(configFile)`: Reads and parses a JSON file; rejects if it does not exist or contains invalid JSON.
- `validateConfig(configFile, configProps)`: Checks the JSON file exists and that each listed property has a truthy value. This is a presence check, not type or value validation.
