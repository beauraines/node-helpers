const os = require('os');
const {DatabaseSync} = require('node:sqlite');
const {fileExists} = require('./helpers');
const path = require('path');

/**
 * Opens an existing SQLite database file. If it does not exist, logs an error and exits with status 1.
 * @param {string} [file] Database path. Defaults to `BurnDownStatus.db` in the user's home directory.
 * @returns {Promise<DatabaseSync>} SQLite database connection.
 */
async function getDBConnection(file) {
    file = file ? file : path.join(os.homedir(),'BurnDownStatus.db');
    if (! await fileExists(file)){
        console.error(`${file} not found`);
        // ! Separation of concerns - this should probably not be doing the exiting, but it is.
        // This should return something and the calling script will exit
        return process.exit(1);
    }
    return new DatabaseSync(file);
}


/**
 * 
 * Inserts rows into a table, optionally updating non-key columns on conflict.
 * @param {string} database Path to the SQLite database file.
 * @param {string} table Table name.
 * @param {Array<object>} data Rows to insert; each row must have the same columns.
 * @param {string[]} [keys] Conflict-key columns; when supplied, non-key columns are updated.
 * @returns {Promise<Array<object>>} SQLite run results, one per row.
 * @throws {TypeError} If `data` is not an array.
 */
async function insert(database,table,data,keys) {
    if (!Array.isArray(data)) {
        throw new TypeError('data must be an array');
    }
  
    const db = await getDBConnection(database);
    try {
        const fields = Object.keys(data[0]).toString();
        const fieldsCount = Object.keys(data[0]).length;
        const valueSubstitution = Array(fieldsCount).fill('?').toString();

        let query = `insert into ${table}  (${fields}) values (${valueSubstitution})`
        if (keys) {
            query = query + buildOnConflictStatement(fields,keys);
        }
        query = query.concat(';');
        const statement = db.prepare(query);
        return data.map(row => statement.run(...Object.values(row)));
    } finally {
        await db.close();
    }
}

/**
 * Builds the update clause used for an insert upsert.
 * @param {string} fields Comma-separated insert column names.
 * @param {string[]} keys Column names excluded from the update.
 * @returns {string} SQLite `ON CONFLICT DO UPDATE` clause.
 */
function buildOnConflictStatement(fields,keys) {
    fields = fields.split(',');
    let upsertFields = fields.filter( x => !keys.includes(x));
    let conflictStatement = ` on conflict do update set`;
    for (let i = 0; i < upsertFields.length; i++) {
        const field = upsertFields[i];
        conflictStatement = conflictStatement + ` ${field} = excluded.${field}`
        i != upsertFields.length -1 ? conflictStatement = conflictStatement + `,` : null
    }
    return conflictStatement;

}

/**
 * Executes a SQL statement and returns all result rows.
 * @param {string} database Path to the SQLite database file.
 * @param {string} query SQL statement to execute.
 * @returns {Promise<Array<object>>} Result rows.
 */
async function query(database,query) {
    const db = await getDBConnection(database);
    try {
        return db.prepare(query).all();
    } finally {
        db.close();
    }
}


module.exports = {
    getDBConnection,
    insert,
    query,
    buildOnConflictStatement
}