const fs = require('fs');
const {fileExists} = require('./helpers');
const {homedir} = require('os');
const path = require('path');

/**
 * Reads and parses a JSON config file from the user's home directory.
 * @param {string} configFile Filename relative to the user's home directory.
 * @returns {Promise<object>} Parsed configuration.
 * @throws {Error} If the file does not exist.
 * @throws {SyntaxError} If the file does not contain valid JSON.
 */
const readConfig = async (configFile) => {
    configFile = path.join(homedir(),configFile)
	let config
	if ( await fileExists(configFile) ) {
		config = fs.readFileSync(configFile,
			{ encoding: 'utf8', flag: 'r' });
		config = JSON.parse(config);
	} else {
        throw new Error(`Config file not found. You must create one using the config command`)
	}
	
	return config
}

/**
 * Validates the config file to ensure that it has all of the required properties specified. This 
 * is only schema validation, it does not check if the properties are valid values or data types.
 * 
 * @param {string} configFile Filename relative to the user's home directory.
 * @param {string[]} configProps Required property names.
 * @returns {Promise<boolean>} True when the file exists and every required property is truthy.
 * @throws {Error} If the file is missing or a required property is absent or falsy.
 * @throws {SyntaxError} If the file does not contain valid JSON.
 */
const validateConfig = async (configFile, configProps) => {
    configFile = path.join(homedir(),configFile)
    if (! fs.existsSync(configFile) ) {
        throw new Error('Configuration file not found')
    }
    let config
    config = fs.readFileSync(configFile,
        { encoding: 'utf8', flag: 'r' });
    config = JSON.parse(config);
    // Check for properties
    const validConfig = configProps.every(key => Boolean(config?.[key]))

    if (!validConfig) {
        throw Error('Invalid configuration file')
    }
    return validConfig
}

/**
 * Creates a JSON config template in the user's home directory without overwriting a file.
 * @param {string} configFile Filename relative to the user's home directory.
 * @param {string[]} configProps Property names to include with empty-string values.
 * @returns {Promise<string>} Full path to the created config file.
 * @throws {Error} If a file with the same path already exists.
 */
const createConfig = async (configFile,configProps) => {
    configFile = path.join(homedir(),configFile)
    if ( await fileExists(configFile) ) {
        throw Error('File already exists. Will not overwrite')
    }
    let config = {}
    for (const key of configProps) {
        config[key] = ''
    }
    fs.writeFileSync(configFile,JSON.stringify(config, null, 2))
    return configFile
}

module.exports = {
    createConfig,
    readConfig,
    validateConfig
}