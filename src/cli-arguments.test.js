const { getNamedArguments, getParameters } = require('./cli-arguments');

describe('CLI arguments module', () => {
    const originalArgv = process.argv;

    afterEach(() => {
        process.argv = originalArgv;
    });

    it('returns positional arguments and handles no arguments', () => {
        process.argv = ['node', 'script.js', 'first', 'second'];
        expect(getParameters()).toEqual(['first', 'second']);

        process.argv = ['node', 'script.js'];
        expect(getParameters()).toEqual([]);
    });

    it('parses long arguments with equals signs and separated values', () => {
        process.argv = ['node', 'script.js', '--name=Beau', '--age', '42'];
        expect(getNamedArguments()).toEqual({ name: 'Beau', age: '42' });
    });

    it('treats flags without a following value as booleans', () => {
        process.argv = ['node', 'script.js', '--verbose', '--output', '--help'];
        expect(getNamedArguments()).toEqual({
            verbose: true,
            output: true,
            help: true
        });
    });

    it('parses named arguments alongside positional arguments', () => {
        process.argv = ['node', 'script.js', 'first', '--name=Beau', 'second', '--count', '2'];
        expect(getParameters()).toEqual(['first', '--name=Beau', 'second', '--count', '2']);
        expect(getNamedArguments()).toEqual({ name: 'Beau', count: '2' });
    });
});
