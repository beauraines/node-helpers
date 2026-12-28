jest.mock('node-fetch', () => jest.fn());

const mockFetch = require('node-fetch');
const {
    credentialsToToken,
    getIssuesByJql,
    getIssuesForEpic,
    getJiraData
} = require('./jira');

describe('Jira module', () => {
    const credentials = {
        domain: 'example',
        email: 'user@example.test',
        token: 'fake-token',
        bearerToken: 'encoded-token'
    };

    beforeEach(() => {
        jest.spyOn(console, 'log').mockImplementation(() => {});
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('encodes email and token as a base64 credential value', () => {
        expect(credentialsToToken('user@example.test', 'fake-token'))
            .toBe(Buffer.from('user@example.test:fake-token').toString('base64'));
    });

    it('posts a JQL request and returns first-page results', async () => {
        const page = { total: 1, maxResults: 100, issues: [{ key: 'EX-1' }] };
        mockFetch.mockResolvedValue({ ok: true, json: jest.fn().mockResolvedValue(page) });

        await expect(getIssuesByJql('project = EX', credentials)).resolves.toEqual(page);
        expect(mockFetch).toHaveBeenCalledWith(
            'https://example.atlassian.net/rest/api/3/search',
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({
                    Authorization: 'Basic encoded-token',
                    Accept: '*/*',
                    'Content-Type': 'application/json'
                }),
                body: JSON.stringify({
                    startAt: 0,
                    maxResults: 100,
                    jql: 'project = EX',
                    fields: [
                        'key', 'summary', 'status', 'statusCategory', 'labels', 'parent',
                        'project', 'customfield_10013'
                    ]
                })
            })
        );
    });

    it('retrieves and combines all pages of JQL results', async () => {
        mockFetch
            .mockResolvedValueOnce({
                ok: true,
                json: jest.fn().mockResolvedValue({
                    total: 201,
                    maxResults: 100,
                    issues: [{ key: 'EX-1' }]
                })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: jest.fn().mockResolvedValue({ issues: [{ key: 'EX-2' }] })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: jest.fn().mockResolvedValue({ issues: [{ key: 'EX-3' }] })
            });

        const result = await getIssuesByJql('project = EX', credentials);
        expect(result.issues).toEqual([{ key: 'EX-1' }, { key: 'EX-2' }, { key: 'EX-3' }]);
        expect(JSON.parse(mockFetch.mock.calls[1][1].body).startAt).toBe(100);
        expect(JSON.parse(mockFetch.mock.calls[2][1].body).startAt).toBe(200);
    });

    it('throws for unsuccessful JQL pages', async () => {
        mockFetch.mockResolvedValue({ ok: false, statusText: 'Bad Request' });
        await expect(getIssuesByJql('invalid', credentials)).rejects.toThrow('Bad Request');

        mockFetch
            .mockResolvedValueOnce({
                ok: true,
                json: jest.fn().mockResolvedValue({ total: 101, maxResults: 100, issues: [] })
            })
            .mockResolvedValueOnce({ ok: false, statusText: 'Page failed' });
        await expect(getIssuesByJql('project = EX', credentials)).rejects.toThrow('Page failed');
    });

    it('gets issues for an epic and reports HTTP errors', async () => {
        const responseBody = { issues: [{ key: 'EX-2' }] };
        mockFetch.mockResolvedValueOnce({ ok: true, json: jest.fn().mockResolvedValue(responseBody) });
        await expect(getIssuesForEpic('EX-1', credentials)).resolves.toEqual(responseBody);
        expect(mockFetch).toHaveBeenCalledWith(
            'https://example.atlassian.net/rest/agile/1.0/epic/EX-1/issue?maxResults=100',
            expect.objectContaining({ method: 'GET' })
        );

        mockFetch.mockResolvedValueOnce({ ok: false, statusText: 'Forbidden' });
        await expect(getIssuesForEpic('EX-1', credentials)).rejects.toThrow('Forbidden');
    });

    it('gets generic Jira endpoint data and logs HTTP or network errors', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: jest.fn().mockResolvedValue({ value: 'ok' })
        });
        await expect(getJiraData('rest/api/3/myself', credentials)).resolves.toEqual({ value: 'ok' });
        expect(mockFetch).toHaveBeenCalledWith(
            'https://example.atlassian.net/rest/api/3/myself',
            expect.objectContaining({
                method: 'GET',
                headers: expect.objectContaining({
                    Authorization: `Basic ${credentialsToToken(credentials.email, credentials.token)}`
                })
            })
        );

        mockFetch.mockResolvedValueOnce({ ok: false, statusText: 'Unavailable' });
        await expect(getJiraData('rest/api/3/myself', credentials)).resolves.toBeUndefined();
        expect(console.error).toHaveBeenCalledWith('Unavailable');

        mockFetch.mockRejectedValueOnce(new Error('network error'));
        await expect(getJiraData('rest/api/3/myself', credentials)).resolves.toBeUndefined();
        expect(console.error).toHaveBeenCalledWith('network error');
    });
});
