jest.mock('@azure/storage-blob', () => ({
    BlobServiceClient: jest.fn(),
    StorageSharedKeyCredential: jest.fn()
}));
jest.mock('@azure/storage-queue', () => ({
    QueueServiceClient: jest.fn(),
    StorageSharedKeyCredential: jest.fn()
}));

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Readable } = require('stream');
const { BlobServiceClient } = require('@azure/storage-blob');
const { QueueServiceClient } = require('@azure/storage-queue');
const AzureStorage = require('./azure');

describe('Azure Storage unit tests', () => {
    let azure;
    let blockBlobClient;
    let containerClient;
    let blobClient;
    let queueClient;
    let queueServiceClient;

    beforeEach(() => {
        blockBlobClient = {
            generateSasUrl: jest.fn().mockResolvedValue('https://signed.example/blob'),
            uploadFile: jest.fn().mockResolvedValue({})
        };
        blobClient = {
            download: jest.fn().mockResolvedValue({
                readableStreamBody: Readable.from(['blob content'])
            })
        };
        containerClient = {
            getBlockBlobClient: jest.fn().mockReturnValue(blockBlobClient),
            getBlobClient: jest.fn().mockReturnValue(blobClient),
            listBlobsFlat: jest.fn().mockReturnValue((async function* () {
                yield { name: 'one.txt' };
                yield { name: 'two.txt' };
            })())
        };
        BlobServiceClient.mockImplementation(() => ({
            getContainerClient: jest.fn().mockReturnValue(containerClient)
        }));

        queueClient = {
            sendMessage: jest.fn().mockResolvedValue({
                messageId: 'message-id',
                _response: { status: 201 }
            }),
            receiveMessages: jest.fn().mockResolvedValue({ receivedMessageItems: [] }),
            deleteMessage: jest.fn().mockResolvedValue({ errorCode: undefined }),
            getProperties: jest.fn().mockResolvedValue({ approximateMessagesCount: 2 }),
            generateSasUrl: jest.fn().mockReturnValue('https://signed.example/queue')
        };
        queueServiceClient = {
            getQueueClient: jest.fn().mockReturnValue(queueClient),
            listQueues: jest.fn().mockReturnValue((async function* () {
                yield { name: 'queue-one' };
                yield { name: 'queue-two' };
            })())
        };
        QueueServiceClient.mockImplementation(() => queueServiceClient);
        azure = new AzureStorage('account', 'fake-account-key', {
            cloudName: 'Azurite',
            tokenExpiry: 30,
            queueMessageTTLSeconds: 120
        });
        jest.spyOn(console, 'log').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('constructs SDK clients with the configured host and credentials', async () => {
        await azure.getQueueMessages('work');
        expect(QueueServiceClient).toHaveBeenCalledWith(
            'http://127.0.0.1:10001/account',
            expect.any(Object)
        );
        await azure.getBlob('container', 'item');
        expect(BlobServiceClient).toHaveBeenCalledWith(
            'http://127.0.0.1:10000/account',
            expect.any(Object)
        );
    });

    it('sends and receives queue messages with the configured TTL and options', async () => {
        await expect(azure.sendMessageToQueue('work', 'payload')).resolves.toEqual({
            messageId: 'message-id',
            status: 201
        });
        expect(queueClient.sendMessage).toHaveBeenCalledWith('payload', {
            messageTimeToLive: 120
        });

        const options = { numberOfMessages: 5, visibilityTimeout: 10 };
        await azure.getQueueMessages('work', options);
        expect(queueClient.receiveMessages).toHaveBeenCalledWith(options);
    });

    it('deletes queue messages, reads properties, and lists queues', async () => {
        await expect(azure.deleteQueueMessage('work', 'message-id', 'receipt'))
            .resolves.toEqual({ errorCode: undefined });
        expect(queueClient.deleteMessage).toHaveBeenCalledWith('message-id', 'receipt');
        await expect(azure.getQueueProperties('work'))
            .resolves.toEqual({ approximateMessagesCount: 2 });
        await expect(azure.listsQueues()).resolves.toEqual([
            { name: 'queue-one' },
            { name: 'queue-two' }
        ]);
    });

    it('generates queue SAS URLs and requires permissions and expiry', () => {
        expect(() => azure.getStorageQueueSignedURL('work')).toThrow('Must provide');
        const expiresOn = new Date('2030-01-01T00:00:00.000Z');
        expect(azure.getStorageQueueSignedURL('work', { permissions: 'r', expiresOn }))
            .toBe('https://signed.example/queue');
        expect(queueClient.generateSasUrl).toHaveBeenCalledWith(
            expect.objectContaining({ permissions: 'r', expiresOn })
        );
    });

    it('generates a read-only signed URL for a blob', async () => {
        await expect(azure.generateBlobSignedUrl('container', 'item'))
            .resolves.toBe('https://signed.example/blob');
        expect(blockBlobClient.generateSasUrl).toHaveBeenCalledWith(
            expect.objectContaining({ permissions: 'r' })
        );
        expect(containerClient.getBlockBlobClient).toHaveBeenCalledWith('item');
    });

    it('uploads local files, returning false on SDK errors', async () => {
        await expect(azure.uploadBlobFromFile('container', '/tmp/report.json')).resolves.toBe(true);
        expect(containerClient.getBlockBlobClient).toHaveBeenCalledWith('report.json');
        expect(blockBlobClient.uploadFile).toHaveBeenCalledWith('/tmp/report.json', {
            access: 'container'
        });

        blockBlobClient.uploadFile.mockRejectedValue(new Error('upload failed'));
        await expect(azure.uploadBlobFromFile('container', '/tmp/report.json')).resolves.toBe(false);
        expect(console.error).toHaveBeenCalledWith('upload failed');
    });

    it('downloads text and binary blob content', async () => {
        await expect(azure.getBlob('container', 'text.txt')).resolves.toBe('blob content');
        blobClient.download.mockResolvedValue({
            readableStreamBody: Readable.from([Buffer.from([0, 1, 2])])
        });
        await expect(azure.getBinaryBlob('container', 'binary')).resolves.toEqual(
            Buffer.from([0, 1, 2])
        );
    });

    it('downloads a blob to a file and waits until it is written', async () => {
        const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'azure-download-'));
        try {
            const file = path.join(directory, 'download.txt');
            await azure.downloadBlobToFile('container', 'item', file);
            expect(fs.readFileSync(file, 'utf8')).toBe('blob content');
        } finally {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    });

    it('lists blobs and returns a logged error for queue send failures', async () => {
        await expect(azure.listBlobs('container')).resolves.toEqual([
            { name: 'one.txt' },
            { name: 'two.txt' }
        ]);
        queueClient.sendMessage.mockRejectedValue(new Error('queue failed'));
        await expect(azure.sendMessageToQueue('work', 'payload')).resolves.toBeUndefined();
        expect(console.log).toHaveBeenCalledWith('queue failed');
    });

    it('swallows queue-list errors', async () => {
        queueServiceClient.listQueues.mockImplementation(() => {
            throw new Error('list failed');
        });
        await expect(azure.listsQueues()).resolves.toBeUndefined();
        expect(console.log).toHaveBeenCalledWith('list failed');
    });
});
