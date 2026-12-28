const mockWorkApi = { id: 'work-api' };
const mockWorkItemApi = { id: 'work-item-api' };

jest.mock('azure-devops-node-api', () => ({
    getPersonalAccessTokenHandler: jest.fn(token => ({ token })),
    getBearerHandler: jest.fn(token => ({ token })),
    WebApi: jest.fn().mockImplementation(() => ({
        getWorkApi: jest.fn().mockResolvedValue(mockWorkApi),
        getWorkItemTrackingApi: jest.fn().mockResolvedValue(mockWorkItemApi)
    }))
}));
jest.mock('./config', () => ({
    readConfig: jest.fn()
}));
jest.mock('node-fetch', () => jest.fn());
jest.mock('child_process', () => ({
    exec: jest.fn()
}));

const azdev = require('azure-devops-node-api');
const mockFetch = require('node-fetch');
const childProcess = require('child_process');
const { readConfig } = require('./config');
const {
    callRestApi,
    getAdoApi,
    getAdoApiWithAzCli,
    getChildWorkItems,
    getDistinctParentWorkItems
} = require('./ado');

describe('ADO module', () => {
    const config = {
        org: 'https://dev.azure.com/example',
        project: 'example-project',
        team: 'example-team',
        token: 'fake-token'
    };

    beforeEach(() => {
        readConfig.mockResolvedValue({ ...config });
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('authenticates with a personal access token and returns API context', async () => {
        const result = await getAdoApi('ado.json');
        expect(azdev.getPersonalAccessTokenHandler).toHaveBeenCalledWith('fake-token');
        expect(azdev.WebApi).toHaveBeenCalledWith(config.org, { token: 'fake-token' });
        expect(result).toEqual({
            workAPI: mockWorkApi,
            workItemAPI: mockWorkItemApi,
            teamContext: { project: config.project, team: config.team },
            config: { ...config }
        });
    });

    it('authenticates using the Azure CLI token', async () => {
        childProcess.exec.mockImplementation((command, callback) => {
            callback(null, { stdout: '{"accessToken":"cli-token"}' });
        });
        const result = await getAdoApiWithAzCli('ado.json');
        expect(childProcess.exec).toHaveBeenCalledWith(
            'az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --output json',
            expect.any(Function)
        );
        expect(azdev.getBearerHandler).toHaveBeenCalledWith('cli-token');
        expect(result.config.token).toBe('cli-token');
        expect(result.workAPI).toBe(mockWorkApi);
        expect(result.workItemAPI).toBe(mockWorkItemApi);
        expect(result.teamContext).toEqual({ project: config.project, team: config.team });
    });

    it('rejects Azure CLI authentication when no token is returned', async () => {
        childProcess.exec.mockImplementation((command, callback) => {
            callback(null, { stdout: '{}' });
        });
        await expect(getAdoApiWithAzCli('ado.json')).rejects.toThrow('No access token returned');
        expect(console.error).toHaveBeenCalled();
    });

    it('loads child work items from the parent relations', async () => {
        const workItemApi = {
            getWorkItem: jest.fn()
                .mockResolvedValueOnce({
                    relations: [
                        { attributes: { name: 'Child' }, url: 'https://example/items/12' },
                        { attributes: { name: 'Parent' }, url: 'https://example/items/7' }
                    ]
                })
                .mockResolvedValueOnce({ id: 12 })
        };
        await expect(getChildWorkItems(workItemApi, 7)).resolves.toEqual([{ id: 12 }]);
        expect(workItemApi.getWorkItem).toHaveBeenNthCalledWith(1, 7, undefined, undefined, 'Relations');
        expect(workItemApi.getWorkItem).toHaveBeenNthCalledWith(2, '12', undefined, undefined);
    });

    it('returns distinct parent work items and handles null parent relations', async () => {
        const workItemApi = {
            getWorkItem: jest.fn()
                .mockResolvedValueOnce({
                    relations: [{ attributes: { name: 'Parent' }, url: 'https://example/items/8' }]
                })
                .mockResolvedValueOnce({ relations: [] })
                .mockResolvedValueOnce({ id: 8 })
                .mockResolvedValueOnce({ id: 8 })
        };
        await expect(getDistinctParentWorkItems(workItemApi, [1, 2])).resolves.toEqual([
            { id: 8 }
        ]);
        expect(workItemApi.getWorkItem).not.toHaveBeenCalledWith(null, undefined, undefined, 'Relations');
    });

    it('returns an empty child list when the parent has no relations', async () => {
        const workItemApi = { getWorkItem: jest.fn().mockResolvedValue({ relations: null }) };
        await expect(getChildWorkItems(workItemApi, 7)).resolves.toEqual([]);
    });

    it('makes REST requests with encoded credentials and returns JSON', async () => {
        mockFetch.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue({ value: 1 }) });
        await expect(callRestApi('https://example.test', 'user', 'fake-token'))
            .resolves.toEqual({ value: 1 });
        expect(mockFetch).toHaveBeenCalledWith('https://example.test', {
            method: 'GET',
            headers: {
                Authorization: `Basic ${Buffer.from('user:fake-token').toString('base64')}`,
                Accept: 'application/json',
                'Content-Type': 'application/json'
            }
        });
    });

    it('logs and swallows REST HTTP and network errors', async () => {
        mockFetch.mockResolvedValue({ ok: false, statusText: 'Not Found' });
        await expect(callRestApi('https://example.test', 'user', 'fake-token')).resolves.toBeUndefined();
        expect(console.error).toHaveBeenCalledWith('Not Found');

        mockFetch.mockRejectedValue(new Error('network error'));
        await expect(callRestApi('https://example.test', 'user', 'fake-token')).resolves.toBeUndefined();
        expect(console.error).toHaveBeenCalledWith('network error');
    });
});
