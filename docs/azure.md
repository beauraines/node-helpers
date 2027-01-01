# Azure Storage

The `AzureStorage` class provides helpers for Azure Blob Storage and Queue Storage.

```javascript
const { AzureStorage } = require('@beauraines/node-helpers')

const storage = new AzureStorage(storageAccountName, storageAccountKey, {
  cloudName: 'AzureCloud',
  tokenExpiry: 60,
  queueMessageTTLSeconds: 3600
})
```

## Constructor options

- `cloudName`: `AzureCloud` (default), `AzureChinaCloud`, `AzureUSGovernment`, `AzureGermanCloud`, or `Azurite`.
- `tokenExpiry`: SAS token lifetime in minutes (default: 60).
- `queueMessageTTLSeconds`: Queue message time to live in seconds (default: 3600).

## Methods

- `host(service, cloudName)`: Returns the URL for the selected Azure Storage service and cloud.
- `sendMessageToQueue(queueName, messageContent)`: Sends a queue message using the configured TTL.
- `getQueueMessages(queueName, options)`: Receives messages; Azure options include `numberOfMessages` and `visibilityTimeout`.
- `deleteQueueMessage(queueName, messageId, popReceipt)`: Deletes a received message.
- `getQueueProperties(queueName)`: Returns queue properties.
- `listsQueues()`: Lists queues in the storage account.
- `getStorageQueueSignedURL(queueName, options)`: Generates a queue SAS URL. Options must include permissions; an expiry defaults based on `tokenExpiry`.
- `generateBlobSignedUrl(containerName, blobName)`: Generates a read-only blob SAS URL.
- `uploadBlobFromFile(containerName, file)`: Uploads a local file using its basename as the blob name; returns `true` on success and `false` if upload fails.
- `downloadBlobToFile(containerName, blobName, file)`: Downloads a blob to a local file.
- `getBlob(containerName, blobName)`: Downloads blob content as a string; use `getBinaryBlob` for binary data.
- `getBinaryBlob(containerName, blobName)`: Downloads blob content as a `Buffer`.
- `listBlobs(containerName)`: Lists blobs in a container.
