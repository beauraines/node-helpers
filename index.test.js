const entryPoint = require('./index');

describe('public entry point', () => {
    it('exports each documented module with a stable shape', () => {
        expect(Object.keys(entryPoint)).toEqual([
            'ado',
            'AzureStorage',
            'cliArguments',
            'config',
            'credentials',
            'database',
            'helpers',
            'jira'
        ]);
        expect(entryPoint.ado).toBe(require('./src/ado'));
        expect(entryPoint.AzureStorage).toBe(require('./src/azure'));
        expect(entryPoint.cliArguments).toBe(require('./src/cli-arguments'));
        expect(entryPoint.config).toBe(require('./src/config'));
        expect(entryPoint.credentials).toBe(require('./src/credentials'));
        expect(entryPoint.database).toBe(require('./src/database'));
        expect(entryPoint.helpers).toBe(require('./src/helpers'));
        expect(entryPoint.jira).toBe(require('./src/jira'));
    });
});
