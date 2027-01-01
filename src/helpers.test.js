const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');
const { gzipSync } = require('zlib');
const helper = require('./helpers');

describe('helpers',()=> {
    let tempDirectory;

    beforeEach(() => {
        tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'node-helpers-'));
    });

    afterEach(() => {
        fs.rmSync(tempDirectory, { recursive: true, force: true });
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('should return a title case string',() => {
        const lowerString = 'a quick brown fox';
        const titleString = 'A Quick Brown Fox';
    
        expect(helper.toTitleCase(lowerString)).toBe(titleString);
    })

    it('should return the correctly formatted sparkline',()=>{
        const expectedOutput = 'last 30 days [1,5] ▁▂▄▆█ 5'
        const input = [1,2,3,4,5]
        const label = 'last 30 days'
        expect(helper.sparkline(input,label)).toBe(expectedOutput)
    })

    it('should return a sparkline with no additional labeling',()=>{
        const expectedOutput = '▁▂▄▆█'
        const input = [1,2,3,4,5]
        const label = ''
        expect(helper.sparkline(input,label)).toBe(expectedOutput)
    })

    it('should return a sparkline with no range coercion',()=>{
        const expectedOutput = '▂▄▅▇█'
        const input = [1,2,3,4,5]
        const label = ''
        const options = { coerceData: false }
        expect(helper.sparkline(input,label, options)).toBe(expectedOutput)
    })

    it('should return an upper case snake case string',()=>{
        const expectedOutput = 'NEXT_WEEK';
        const inputs = ['nextWeek','next-week','next_week'];
        inputs.forEach( i => {
            expect(helper.toUpperSnakeCase(i)).toBe(expectedOutput)
        })
    })

    it('should return the correct date-time for a timestamp',() =>{
        const timestamp = 1729396788;
        const expectedOutput = '2024-10-20T03:59:48.000Z';
        const convertedDate = helper.unixTimestampToDate(timestamp);
        expect(convertedDate).toBe(expectedOutput);
    })

    it('should sleep for 1 second', async () => {
        jest.useFakeTimers();
        const sleeping = helper.sleep(1000);
        await jest.advanceTimersByTimeAsync(1000);
        await expect(sleeping).resolves.toBeUndefined();
    })

    it('checks, reads, writes, and lists files with optional extension filtering', async () => {
        const jsonFile = path.join(tempDirectory, 'data.json');
        const textFile = path.join(tempDirectory, 'notes.txt');
        await helper.writeFile(jsonFile, '{"value":1}');
        await helper.writeFile(textFile, 'notes');

        await expect(helper.fileExists(jsonFile)).resolves.toBe(true);
        await expect(helper.fileExists(path.join(tempDirectory, 'missing'))).resolves.toBe(false);
        await expect(helper.readFile(jsonFile)).resolves.toBe('{"value":1}');
        await expect(helper.listFiles(tempDirectory, '.json')).resolves.toEqual(['data.json']);
        await expect(helper.listFiles(tempDirectory)).resolves.toEqual(['data.json', 'notes.txt']);
        await expect(helper.readFile(path.join(tempDirectory, 'missing'))).rejects.toThrow();
        await expect(helper.listFiles(path.join(tempDirectory, 'missing'))).rejects.toThrow();
    })

    it('groups and sums rows by the requested fields', () => {
        expect(helper.groupAndSum([
            { team: 'A', week: 1, count: 2 },
            { team: 'A', week: 1, count: 3 },
            { team: 'B', week: 1, count: 4 }
        ], ['team', 'week'], ['count'])).toEqual([
            { team: 'A', week: 1, count: 5 },
            { team: 'B', week: 1, count: 4 }
        ]);
    })

    it('returns timestamps and resource ids', () => {
        jest.spyOn(Date, 'now').mockReturnValue(1729396788123);
        expect(helper.unixTimestamp()).toBe(1729396788);
        expect(helper.getEpochMillis()).toBe(1729396788123);
        expect(helper.getResourceId('https://example.test/items/123?expand=relations')).toBe('123');
        expect(helper.getResourceId('https://example.test/items/123')).toBe('123');
    })

    it('strips line breaks and handles empty and non-coerced sparklines', () => {
        expect(helper.stripNewLines('one\r\ntwo\nthree')).toBe('onetwothree');
        expect(helper.sparkline([], '')).toBe('');
        expect(helper.sparkline([], 'empty')).toBe('empty [0,0] 0');
        expect(helper.sparkline([4, 5], '', { coerceData: false })).toBe('▇█');
    })

    it('converts readable streams to buffers, including empty and error streams', async () => {
        await expect(helper.streamToBuffer(Readable.from(['hello', Buffer.from(' world') ])))
            .resolves.toEqual(Buffer.from('hello world'));
        await expect(helper.streamToBuffer(Readable.from([]))).resolves.toEqual(Buffer.alloc(0));
        const errorStream = new Readable({
            read() {
                this.destroy(new Error('stream failed'));
            }
        });
        await expect(helper.streamToBuffer(errorStream)).rejects.toThrow('stream failed');
    })

    it('decompresses gzip files to a readable stream', async () => {
        const gzipFile = path.join(tempDirectory, 'compressed.gz');
        fs.writeFileSync(gzipFile, gzipSync('decompressed content'));
        const stream = helper.decompressFile(gzipFile);
        await expect(helper.streamToBuffer(stream)).resolves.toEqual(Buffer.from('decompressed content'));
    })

    it('covers title case and snake case edge values', () => {
        expect(helper.toTitleCase('')).toBe('');
        expect(helper.toUpperSnakeCase('nextWeek')).toBe('NEXT_WEEK');
    })

})

