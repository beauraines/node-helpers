# Azure DevOps

The `ado` module creates Azure DevOps clients and provides helpers for work items and REST requests.

```javascript
const { ado } = require('@beauraines/node-helpers')

const { workAPI, workItemAPI, teamContext } = await ado.getAdoApi('ado.json')
```

The config file is resolved relative to the user's home directory. `getAdoApi` expects `org`, `token`, `project`, and `team` properties.

## Functions

- `getAdoApi(configFile)`: Creates work and work-item tracking APIs using the configured personal access token.
- `getAdoApiWithAzCli(configFile)`: Creates the same clients using an Azure CLI access token; requires a successful `az login` and `az` on `PATH`. Returns the access token in `config.token`.
- `getChildWorkItems(workItemAPI, id)`: Returns the direct child work items for a work-item ID.
- `getDistinctParentWorkItems(workItemAPI, ids)`: Returns distinct parent work items for the supplied IDs.
- `callRestApi(url, username, token)`: Makes an authenticated GET request and returns parsed JSON on success.

Client-creation functions return `{ workAPI, workItemAPI, teamContext, config }`, where `teamContext` contains the configured project and team.
