# Database

The `database` module provides SQLite connections, inserts/upserts, and queries using Node.js' built-in `node:sqlite` API.

```javascript
const { database } = require('@beauraines/node-helpers')

const rows = await database.query('/path/to/app.db', 'SELECT * FROM tasks')
```

## Functions

- `getDBConnection(file)`: Opens a SQLite database. If no path is provided, uses `~/BurnDownStatus.db`. The database file must already exist.
- `insert(database, table, data, keys)`: Inserts an array of row objects. When `keys` is supplied, uses SQLite `ON CONFLICT DO UPDATE` for non-key fields. Returns the results from each insert.
- `query(database, sql)`: Executes the SQL statement and returns all rows.
- `buildOnConflictStatement(fields, keys)`: Creates an `ON CONFLICT` update clause from comma-separated fields and key fields.

`insert` and `query` accept a database file path and open/close a connection for each operation.
