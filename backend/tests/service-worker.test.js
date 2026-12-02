const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const frontend = path.join(__dirname, '../../frontend');

function loadWorker({ caches, fetch = async () => undefined }) {
  const handlers = {};
  const self = { addEventListener: (name, handler) => { handlers[name] = handler; } };
  vm.runInNewContext(fs.readFileSync(path.join(frontend, 'sw.js'), 'utf8'), { self, caches, fetch, URL });
  return handlers;
}

test('service worker installs only assets that exist', async () => {
  const caches = {
    open: async () => ({
      addAll: async (assets) => {
        for (const asset of assets) {
          if (asset !== './' && !fs.existsSync(path.join(frontend, asset))) {
            throw new Error(`Missing asset: ${asset}`);
          }
        }
      }
    })
  };
  const handlers = loadWorker({ caches });
  let installation;
  handlers.install({ waitUntil: (promise) => { installation = promise; } });
  await installation;
});

test('navigation uses the latest network response instead of an old cached page', async () => {
  const oldPage = { body: 'old page' };
  const newPage = { body: 'new page' };
  const handlers = loadWorker({
    caches: { match: async () => oldPage },
    fetch: async () => newPage
  });
  let response;
  handlers.fetch({ request: { mode: 'navigate', url: 'https://example.test/' }, respondWith: (promise) => { response = promise; } });
  assert.equal(await response, newPage);
});

test('navigation falls back to the installed page when the network is unavailable', async () => {
  const offlinePage = { body: 'offline page' };
  const handlers = loadWorker({
    caches: { match: async () => offlinePage },
    fetch: async () => { throw new Error('offline'); }
  });
  let response;
  handlers.fetch({ request: { mode: 'navigate', url: 'https://example.test/' }, respondWith: (promise) => { response = promise; } });
  assert.equal(await response, offlinePage);
});

test('API requests are not intercepted by the service worker cache', () => {
  const handlers = loadWorker({ caches: { match: async () => undefined } });
  let intercepted = false;
  handlers.fetch({ request: { mode: 'cors' }, respondWith: () => { intercepted = true; } });
  assert.equal(intercepted, false);
});

test('direct API navigation never receives the offline application page', () => {
  const handlers = loadWorker({ caches: { match: async () => ({ body: 'offline page' }) } });
  for (const url of ['https://example.test/api', 'https://example.test/api/health']) {
    let intercepted = false;
    handlers.fetch({ request: { mode: 'navigate', url }, respondWith: () => { intercepted = true; } });
    assert.equal(intercepted, false, url);
  }
});
