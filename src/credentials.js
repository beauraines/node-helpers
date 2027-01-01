const fs = require('fs');
const {fileExists} = require('./helpers');

/**
 * Reads a JSON credentials file and validates that it includes the required token property.
 * Missing or invalid credentials are logged and terminate the process with status 1.
 * @param {string} file Fully qualified path to the credentials file.
 * @returns {Promise<object|undefined>} Parsed credentials when valid; undefined if process exit is intercepted.
 * @throws {SyntaxError} If the file does not contain valid JSON.
 */
async function getCredentials(file) {
    const filePath = `${file}`
    if (! await fileExists(filePath))  {
        console.error(`Credentials file not found: ${filePath}`);
        process.exit(1);
        return;
    } 
    let credentials = fs.readFileSync(filePath,
        { encoding: 'utf8', flag: 'r' });
    credentials = JSON.parse(credentials);
    if (! await validateCredentials(credentials))  {
        console.error(`Invalid credentials file ${filePath}`);
        process.exit(1);
        return;
    } 

    return credentials;
}

/**
 * Validates that the credentials include a token property.
 * @param {object} credentials Credentials to validate.
 * @returns {Promise<boolean>} True when the token property is present.
 */
async function validateCredentials(credentials){
    // TODO include the properties array as a parameter
    let properties = ['token'];
    let credentialKeys =  Object.keys(credentials);
    let validCredentials = true;
    properties.forEach(property=>{
        let found = credentialKeys.find(x=>(x==property));
        if (!found) {
            validCredentials = false;
        }
        });
    return validCredentials;
}

module.exports = {
    getCredentials
}