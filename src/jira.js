// eslint-disable-next-line no-redeclare
const fetch = require('node-fetch');

/**
 * Encodes an email and token as a Base64 value for HTTP Basic authentication.
 * This function does not add the `Basic` authorization prefix.
 * @param {string} email Email address.
 * @param {string} token Access token or password.
 * @returns {string} Base64-encoded `email:token` value.
 */
function credentialsToToken(email,token) {
     
    let bearerToken = Buffer.from(`${email}:${token}`).toString('base64');
    return bearerToken
}

/**
 * Searches Jira using JQL and fetches additional pages when more than 100 issues match.
 * Each result requests the fields `key`, `summary`, `status`, `statusCategory`, `labels`,
 * `parent`, `project`, and `customfield_10013`.
 * @param {string} jql Valid Jira Query Language statement.
 * @param {{domain: string, bearerToken: string}} credentials Jira site domain and Base64 Basic-auth value.
 * @returns {Promise<object>} Jira search response with all retrieved issues.
 * @throws {Error} If a Jira search request returns a non-success status.
 */
async function getIssuesByJql(jql,credentials) {
    let {domain } = credentials;
    let headersList = {
        "Accept": "*/*",
        "User-Agent": "Thunder Client (https://www.thunderclient.com)",
        "Authorization": `Basic ${credentials.bearerToken}`,
        "Content-Type": "application/json"
    }

    // TODO make this an option parameter
    let fields = [
        "key","summary","status","statusCategory","labels","parent","project","customfield_10013"
    ];

    // TODO make the max results an option parameter and variable to be reused in the paginated data increments
    let bodyContent = {
        "startAt": 0,
        "maxResults": 100,
        "jql": jql,
        "fields": fields
    };
    
    let response = await fetch(`https://${domain}.atlassian.net/rest/api/3/search`, { 
        method: "POST",
        body: JSON.stringify(bodyContent),
        headers: headersList
    })

    let body

    if (response.ok) {
        body = await response.json();
        // console.log('total',body.total);
        // console.log('maxResults',body.maxResults);
        if (body.total < body.maxResults) {
            return body;
        } 
    } else {
        throw new Error(response.statusText);
    }

    console.log('There is more data to be pulled...');
    let retrieveCount = 100;
    let totalResults = body.total;

    let requestBodies = []
    // console.log(bodyContent);
    while (retrieveCount < totalResults) {
        bodyContent.startAt = retrieveCount;
        requestBodies.push({...bodyContent}); 
        retrieveCount = retrieveCount + 100;
    }

    // for of is a better practice than forEach

    // TODO move this to function like
    // const callApi = async (): Promise<ResponseModel> => { /* function code here */ } (edited) 
    // Return an array of Promises and wait for all of them to resolve with  Promise.all()

    for (const requestBody of requestBodies) {
        console.log(`Making API call startAt ${requestBody.startAt}`);
        let response = await fetch(`https://${domain}.atlassian.net/rest/api/3/search`, {
            method: "POST",
            body: JSON.stringify(requestBody),
            headers: headersList
        });

        if (response.ok) {
            let responseBody = await response.json();
            body.issues = body.issues.concat(responseBody.issues);
            console.log(`API call startAt ${requestBody.startAt} complete, found ${responseBody.issues.length}, body length is now ${body.issues.length}`);
        } else {
            throw new Error(response.statusText);
        }
    }

    console.log("issues", body.issues.length)
    return body;

}

/**
 * Gets up to 100 Jira issues that belong to the specified epic.
 * @param {string} epic Epic issue key, such as `CEC-3360`.
 * @param {{domain: string, bearerToken: string}} credentials Jira site domain and Base64 Basic-auth value.
 * @returns {Promise<object>} Jira Agile API response.
 * @throws {Error} If Jira returns a non-success status.
 */
async function getIssuesForEpic(epic,credentials) {
    let {domain } = credentials;
    let headersList = {
        "Accept": "*/*",
        "User-Agent": "Thunder Client (https://www.thunderclient.com)",
        "Authorization": `Basic ${credentials.bearerToken}`
    }
       
    // TODO make the max results an option parameter
    let response = await fetch(`https://${domain}.atlassian.net/rest/agile/1.0/epic/${epic}/issue?maxResults=100`, { 
        method: "GET",
        headers: headersList
    })

    if (response.ok) {
        return response.json();
    } else {
        throw new Error(response.statusText);
    }
}

/**
 * Gets JSON data from a Jira API endpoint.
 * @param {string} url Jira API path relative to the site root, without a leading slash.
 * @param {{domain: string, email: string, token: string}} credentials Jira site domain and user credentials.
 * @returns {Promise<object|undefined>} Parsed JSON response, or undefined if the request fails.
 */
async function getJiraData(url,credentials) {
    let {domain, email, token} = credentials;
    let response;
    try {
        response = await fetch(`https://${domain}.atlassian.net/${url}`, {
            method: 'GET',
            headers: {
                'Authorization': `Basic ${credentialsToToken(email,token)}`,
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            }
        });
        if (response.ok) {
            return response.json();
        } else {
            throw new Error(response.statusText);
        }
    } catch (error) {
        console.error(error.message)
    }
}

module.exports = { 
    getIssuesByJql, 
    getIssuesForEpic,
    credentialsToToken,
    getJiraData
}