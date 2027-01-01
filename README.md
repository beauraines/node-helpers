# Node Helpers

Node Helpers is a collection of CommonJS utilities for small Node.js applications and automation scripts. It provides focused helpers for Azure Storage and Azure DevOps, Jira, configuration and credentials files, SQLite, command-line arguments, and general-purpose string and file operations.

The package is intended for quick reuse in scripts that may grow into longer-lived tools. Some modules create a new connection or client for each operation to keep individual calls simple.

<a href="https://deepwiki.com/beauraines/node-helpers"><img src="https://deepwiki.com/badge.svg" alt="Ask DeepWiki"></a>

## Requirements

Node.js 22.13.0 or later is required.

## Modules

| Module | Public API |
| --- | --- |
| Module | Documentation |
| --- | --- |
| `AzureStorage` | [Azure Storage](docs/azure.md) |
| `ado` | [Azure DevOps](docs/ado.md) |
| `cliArguments` | [CLI arguments](docs/cli-arguments.md) |
| `config` | [Configuration](docs/config.md) |
| `credentials` | [Credentials](docs/credentials.md) |
| `database` | [Database](docs/database.md) |
| `helpers` | [General helpers](docs/helpers.md) |
| `jira` | [Jira](docs/jira.md) |

## Installation

```shell
npm install @beauraines/node-helpers
```

## Usage

The package exports modules from the package entry point:

```javascript
const {
  ado,
  AzureStorage,
  cliArguments,
  config,
  credentials,
  database,
  helpers,
  jira
} = require('@beauraines/node-helpers')
```

## Azure Storage

Get blob from Azure example, downloads `bar.jpg` from `foo` container to `baz.jpg`

```javascript
const AzureStorage  = require('./src/azure.js')


let storageAccountName = 'devstoreaccount1'
let storageAccountKey = 'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw=='
let options = {cloudName: 'Azurite'}

let azure = new AzureStorage(storageAccountName,storageAccountKey,options)

let containerName = 'foo'
let blob = 'bar.jpg'
let file = 'baz.jpg'
await azure.downloadBlobToFile(containerName,blob,file)
```
