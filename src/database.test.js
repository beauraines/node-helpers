const fs = require('fs');
const os = require('os');
const helpers = require('./helpers');
const database = require('./database');
const path = require('path');
const { getDBConnection, insert, query, writeToDb } = require('./database');

const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'database-test-'));

jest.mock('os', () => ({
    ...jest.requireActual('os'),
    homedir: jest.fn()
}));
jest.mock('./helpers', () => ({ fileExists: jest.fn() }));

describe('database module', () => {
    beforeEach(() => {
        jest.spyOn(os, 'homedir').mockReturnValue(testDirectory);
        helpers.fileExists.mockResolvedValue(true);
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    afterAll(() => {
        fs.rmSync(testDirectory, {recursive: true, force: true});
    });

    function createDatabase(file = 'test.db') {
        const database = path.join(testDirectory, file);
        fs.writeFileSync(database, '');
        return database;
    }

    it('should exit if the database does not exist', async () => {
        helpers.fileExists.mockResolvedValue(false);
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {});
        const missingFile = path.join(testDirectory, 'database-does-not-exist.db');
        const db = await getDBConnection(missingFile);

        expect(mockExit).toHaveBeenCalledWith(1);
        expect(error).toHaveBeenCalledWith(`${missingFile} not found`);
        expect(db).toBeUndefined();
        expect(fs.existsSync(missingFile)).toBe(false);
    }); 
      
      
    it('exits if the database file does not exist', async () => {
        helpers.fileExists.mockResolvedValue(false);
        jest.spyOn(process, 'exit').mockImplementation(() => {
            throw new Error('process exit');
        });
        await expect(database.getDBConnection('/tmp/missing.db')).rejects.toThrow('process exit');
        expect(process.exit).toHaveBeenCalledWith(1);
    });

    it('opens the default database when no file is specified', async () => {
        const expectedFile = createDatabase('BurnDownStatus.db');
        const db = await getDBConnection();

        expect(db.prepare('SELECT 1 AS value').get()).toEqual({value: 1});
        db.close();
        expect(fs.existsSync(expectedFile)).toBe(true);
    });

    it('opens the specified database file', async () => {
        const database = createDatabase('specified.db');
        const db = await getDBConnection(database);

        expect(db.prepare('SELECT 1 AS value').get()).toEqual({value: 1});
        db.close();
    });

    it('inserts, upserts, and queries rows using the native connection', async () => {
        const database = createDatabase();
        const db = await getDBConnection(database);
        db.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT)');
        db.close();

        const results = await insert(database, 'items', [
            {id: 1, name: 'first'},
            {id: 2, name: 'second'}
        ], ['id']);
        await insert(database, 'items', [{id: 1, name: 'updated'}], ['id']);

        expect(results).toHaveLength(2);
        expect(results[0].changes).toBe(1);
        await expect(query(database, 'SELECT id, name FROM items ORDER BY id')).resolves.toEqual([
            {id: 1, name: 'updated'},
            {id: 2, name: 'second'}
        ]);
    });

    it('writes and upserts burndown data in the default database', async () => {
        const databaseFile = createDatabase('BurnDownStatus.db');
        const db = await getDBConnection(databaseFile);
        db.exec('CREATE TABLE qa_burndown (date TEXT PRIMARY KEY, qa_review_count INTEGER, qa_validated_count INTEGER)');
        db.close();

        await writeToDb({date: '2026-01-01', qa_review_count: 2, qa_validated_count: 1});
        await writeToDb({date: '2026-01-01', qa_review_count: 3, qa_validated_count: 2});

        await expect(query(databaseFile, 'SELECT * FROM qa_burndown')).resolves.toEqual([
            {date: '2026-01-01', qa_review_count: 3, qa_validated_count: 2}
        ]);
    });
});
