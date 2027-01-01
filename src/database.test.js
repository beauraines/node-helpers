const fs = require('fs');
const os = require('os');
const helpers = require('./helpers');
const database = require('./database');
const path = require('path');
const { getDBConnection, insert, query, writeToDb } = require('./database');

const testDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'database-test-'));

jest.mock('sqlite', () => ({ open: jest.fn() }));
jest.mock('sqlite3', () => ({ Database: jest.fn() }));
jest.mock('os', () => ({
    ...jest.requireActual('os'),
    homedir: jest.fn()
}));
jest.mock('./helpers', () => ({ fileExists: jest.fn() }));

describe('database module', () => {
    beforeEach(() => {
        jest.spyOn(os, 'homedir').mockReturnValue(testDirectory);
        db = {
            run: jest.fn().mockResolvedValue({ changes: 1 }),
            all: jest.fn().mockResolvedValue([{ id: 1 }]),
            close: jest.fn().mockResolvedValue(undefined)
        };
        sqlite.open.mockResolvedValue(db);
        os.homedir.mockReturnValue('/home');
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

    it('opens the default and specified database files', async () => {
        await database.getDBConnection();
        expect(sqlite.open).toHaveBeenCalledWith({
            filename: path.join('/home', 'BurnDownStatus.db'),
            driver: sqlite3.Database
        });
        await database.getDBConnection('/tmp/custom.db');
        expect(sqlite.open).toHaveBeenLastCalledWith({
            filename: '/tmp/custom.db',
            driver: sqlite3.Database
        });
    });

    it('reports SQLite open failures', async () => {
        sqlite.open.mockRejectedValue(new Error('open failed'));
        await expect(database.getDBConnection('/tmp/custom.db')).rejects.toThrow('open failed');
    });

    it('writes a burndown row and closes the connection', async () => {
        await expect(database.writeToDb({
            date: '2024-01-01',
            qa_review_count: 2,
            qa_validated_count: 3
        })).resolves.toEqual({ changes: 1 });
        expect(db.run).toHaveBeenCalledWith(
            expect.stringContaining('insert into qa_burndown'),
            ['2024-01-01', 2, 3]
        );
        expect(db.close).toHaveBeenCalled();
    });

    it('inserts multiple rows and closes the connection', async () => {
        await database.insert('/tmp/custom.db', 'items', [
            { id: 1, name: 'one' },
            { id: 2, name: 'two' }
        ], ['id']);
        expect(db.run).toHaveBeenNthCalledWith(
            1,
            'insert into items  (id,name) values (?,?) on conflict do update set name = excluded.name;',
            [1, 'one']
        );
        expect(db.run).toHaveBeenNthCalledWith(
            2,
            'insert into items  (id,name) values (?,?) on conflict do update set name = excluded.name;',
            [2, 'two']
        );
        expect(db.close).toHaveBeenCalled();
    });

    it('builds UPSERT statements and handles an empty insert', async () => {
        expect(database.buildOnConflictStatement('id,name,count', ['id']))
            .toBe(' on conflict do update set name = excluded.name, count = excluded.count');
        await expect(database.insert('/tmp/custom.db', 'items', [], null)).resolves.toEqual([]);
        expect(db.close).toHaveBeenCalled();
        await expect(database.insert('/tmp/custom.db', 'items', null)).rejects.toThrow(
            'data must be an array'
        );
        expect(sqlite.open).toHaveBeenCalledTimes(1);
    });

    it('queries rows and closes the connection on success and failure', async () => {
        await expect(database.query('/tmp/custom.db', 'select * from items'))
            .resolves.toEqual([{ id: 1 }]);
        expect(db.all).toHaveBeenCalledWith('select * from items');
        expect(db.close).toHaveBeenCalled();

        db.all.mockRejectedValue(new Error('query failed'));
        await expect(database.query('/tmp/custom.db', 'bad sql')).rejects.toThrow('query failed');
        expect(db.close).toHaveBeenCalledTimes(2);
    });

    it('reports SQL run errors and closes the connection', async () => {
        db.run.mockRejectedValue(new Error('run failed'));
        await expect(database.insert('/tmp/custom.db', 'items', [{ id: 1 }]))
            .rejects.toThrow('run failed');
        expect(db.close).toHaveBeenCalled();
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
        const database = createDatabase('BurnDownStatus.db');
        const db = await getDBConnection(database);
        db.exec('CREATE TABLE qa_burndown (date TEXT PRIMARY KEY, qa_review_count INTEGER, qa_validated_count INTEGER)');
        db.close();

        await writeToDb({date: '2026-01-01', qa_review_count: 2, qa_validated_count: 1});
        await writeToDb({date: '2026-01-01', qa_review_count: 3, qa_validated_count: 2});

        await expect(query(database, 'SELECT * FROM qa_burndown')).resolves.toEqual([
            {date: '2026-01-01', qa_review_count: 3, qa_validated_count: 2}
        ]);
    });
});
