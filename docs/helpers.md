# General Helpers

The `helpers` module exports common string, file, stream, time, aggregation, and display utilities.

```javascript
const { helpers } = require('@beauraines/node-helpers')

const title = helpers.toTitleCase('hello world')
const names = await helpers.listFiles('./data', '.json')
```

## Functions

- `toTitleCase(str)`: Converts whitespace-separated text to title case.
- `toUpperSnakeCase(str)`: Converts text to uppercase snake case, replacing punctuation and separators with underscores.
- `stripNewLines(str)`: Removes carriage returns and line feeds.
- `fileExists(filePath)`: Checks whether a path exists.
- `readFile(filePath)`: Reads a UTF-8 file and returns its contents.
- `writeFile(filePath, data)`: Writes UTF-8 data to a file.
- `listFiles(directory, extension)`: Lists files in a directory, optionally filtering by a filename suffix.
- `groupAndSum(arr, groupKeys, sumKeys)`: Groups objects by the selected keys and adds the selected numeric fields.
- `unixTimestamp()`: Returns the current Unix timestamp in seconds.
- `getEpochMillis()`: Returns the current time in milliseconds since the Unix epoch.
- `unixTimestampToDate(timestamp)`: Converts a Unix timestamp in seconds to an ISO-8601 string.
- `sparkline(data, label, options)`: Formats numeric values as a sparkline. `options.coerceData` defaults to `true`; an optional label includes the minimum, maximum, and last value.
- `getResourceId(url)`: Returns the last path component before any query string.
- `streamToBuffer(readableStream)`: Reads a Node.js readable stream into a `Buffer`.
- `decompressFile(filePath)`: Returns a readable stream that decompresses a gzipped file.
- `sleep(milliseconds)`: Returns a promise that resolves after the delay.

File helper functions are declared `async` but use synchronous filesystem APIs internally.
