const fs = require('fs');
const os = require('os');
const helpers = require('./helpers');
const { createConfig, readConfig, validateConfig } = require('./config');

jest.mock('os', () => ({
    ...jest.requireActual('os'),
    homedir: jest.fn()
}));
jest.mock('./helpers', () => ({
    fileExists: jest.fn()
}));

describe('config module', () => {
    const configPath = '/home/test-config.json';

    beforeEach(() => {
        os.homedir.mockReturnValue('/home');
        helpers.fileExists.mockResolvedValue(true);
        jest.spyOn(fs, 'existsSync').mockReturnValue(true);
        jest.spyOn(fs, 'readFileSync').mockReturnValue('{"token":"fake-token"}');
        jest.spyOn(fs, 'writeFileSync').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('reads and parses an existing config file', async () => {
        await expect(readConfig('test-config.json')).resolves.toEqual({ token: 'fake-token' });
        expect(helpers.fileExists).toHaveBeenCalledWith(configPath);
        expect(fs.readFileSync).toHaveBeenCalledWith(configPath, { encoding: 'utf8', flag: 'r' });
    });

    it('reports a missing config file and malformed JSON', async () => {
        helpers.fileExists.mockResolvedValue(false);
        await expect(readConfig('test-config.json')).rejects.toThrow('Config file not found');

        helpers.fileExists.mockResolvedValue(true);
        fs.readFileSync.mockReturnValue('{');
        await expect(readConfig('test-config.json')).rejects.toThrow(SyntaxError);
    });

    it('creates a config at the home-directory path without overwriting an existing file', async () => {
        helpers.fileExists.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
        await expect(createConfig('test-config.json', ['org', 'token'])).resolves.toBe(configPath);
        expect(fs.writeFileSync).toHaveBeenCalledWith(
            configPath,
            JSON.stringify({ org: '', token: '' }, null, 2)
        );

        helpers.fileExists.mockResolvedValue(true);
        await expect(createConfig('test-config.json', ['org'])).rejects.toThrow('Will not overwrite');
    });

    it('validates every required property', async () => {
        fs.readFileSync.mockReturnValue('{"org":"example","project":"project"}');
        await expect(validateConfig('test-config.json', ['org', 'project'])).resolves.toBe(true);

        fs.readFileSync.mockReturnValue('{"org":"","project":"project"}');
        await expect(validateConfig('test-config.json', ['org', 'project']))
            .rejects.toThrow('Invalid configuration file');
    });

    it('reports missing and malformed configuration files', async () => {
        fs.existsSync.mockReturnValue(false);
        await expect(validateConfig('test-config.json', ['org']))
            .rejects.toThrow('Configuration file not found');

        fs.existsSync.mockReturnValue(true);
        fs.readFileSync.mockReturnValue('{');
        await expect(validateConfig('test-config.json', ['org'])).rejects.toThrow(SyntaxError);
    });
});
