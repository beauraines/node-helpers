
const fs = require('fs');
const helpers = require('./helpers');
const { getCredentials } = require('./credentials');

jest.mock('./helpers', () => ({
    fileExists: jest.fn()
}));

describe('credentials module', () => {
    beforeEach(() => {
        helpers.fileExists.mockResolvedValue(true);
        jest.spyOn(fs, 'readFileSync').mockReturnValue('{"token":"fake-token"}');
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('reads credentials from an existing file', async () => {
        await expect(getCredentials('/tmp/credentials.json')).resolves.toEqual({
            token: 'fake-token'
        });
        expect(helpers.fileExists).toHaveBeenCalledWith('/tmp/credentials.json');
    });

    it('exits when the credential file is missing', async () => {
        helpers.fileExists.mockResolvedValue(false);
        jest.spyOn(process, 'exit').mockImplementation(() => {
            throw new Error('process exit');
        });
        await expect(getCredentials('/tmp/missing.json')).rejects.toThrow('process exit');
        expect(process.exit).toHaveBeenCalledWith(1);
        expect(console.error).toHaveBeenCalledWith('Credentials file not found: /tmp/missing.json');
    });

    it('exits when the token is missing', async () => {
        fs.readFileSync.mockReturnValue('{"username":"example"}');
        jest.spyOn(process, 'exit').mockImplementation(() => {
            throw new Error('process exit');
        });
        await expect(getCredentials('/tmp/credentials.json')).rejects.toThrow('process exit');
        expect(process.exit).toHaveBeenCalledWith(1);
    });

    it('reports malformed credential JSON', async () => {
        fs.readFileSync.mockReturnValue('{');
        await expect(getCredentials('/tmp/credentials.json')).rejects.toThrow(SyntaxError);
    });
});