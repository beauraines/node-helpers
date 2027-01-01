const os = require('os');
const {DatabaseSync} = require('node:sqlite');
const {fileExists} = require('./helpers');
const path = require('path');

/**
 * Opens the BurnDownStatus SQLite3 Database
 * @param file file name of the SQLite3 DB. If not provided, defaults to BurnDownStatus.db in the users home
 * @returns SQLite database connection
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
 * @param {Object} data The burndown data to be inserted into the Burndown database
 * 
 * @returns {Object} The result of the database running the provided query
 * @deprecated Should be replaced with the insert function
 */
async function writeToDb(data) {
    // TODO should take db, query and values as parameters
    const db = await getDBConnection();
    const query = `insert into qa_burndown (date, qa_review_count, qa_validated_count) values (?,?,?) on conflict do update set qa_review_count = excluded.qa_review_count, qa_validated_count = excluded.qa_validated_count`;
    const values = [data.date, data.qa_review_count, data.qa_validated_count];
    try {
        return db.prepare(query).run(...values);
    } finally {
        db.close();
    }
}

/**
 * 
 * Inserts or upserts data into the specified table in the specified database
 * 
 * @param {string} database Path and filename to the SQLite3 DB
 * @param {string} table 
 * @param {array} data array of fields and values to be inserted
 * @param {array} keys Optional array of record keys, if provided will perform an UPSERT
 * @returns {array} A not very useful of responses from the individual insert statements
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
 * 
 * @param {string} fields Comma separated list of fields from the data
 * @param {array} keys Array of key values for the record, these will be excluded form the UPSERT statement
 * @returns {string} the on conflict statement for an UPSERT based on the fields and keys provide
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
    writeToDb,
    insert,
    query,
    buildOnConflictStatement
}