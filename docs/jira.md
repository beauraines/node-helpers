# Jira

The `jira` module provides Jira issue searches and a general REST GET helper.

```javascript
const { jira } = require('@beauraines/node-helpers')

const credentials = {
  domain: 'example',
  email: 'user@example.com',
  token: process.env.JIRA_API_TOKEN
}

const result = await jira.getIssuesByJql(
  "project = 'EXAMPLE'",
  { ...credentials, bearerToken: jira.credentialsToToken(credentials.email, credentials.token) }
)
```

## Functions

- `credentialsToToken(email, token)`: Encodes `email:token` as Base64 for an HTTP Basic Authorization header. It does not add the `Basic` prefix.
- `getIssuesByJql(jql, credentials)`: Searches Jira using JQL and retrieves all result pages. Credentials need `domain` and `bearerToken`; requests include the module's predefined issue fields.
- `getIssuesForEpic(epic, credentials)`: Gets up to 100 issues for an epic. Credentials need `domain` and `bearerToken`.
- `getJiraData(url, credentials)`: Sends a GET request to the Jira API path in `url`. Credentials need `domain`, `email`, and `token`.
