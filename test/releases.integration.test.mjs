import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { detectPlatform, formatSize, loadDownloadPlatforms, loadManifest, releaseCopy, validateManifest } from '../shared/releases.mjs';
import { androidVersionCode, deployment, validatePublishedManifest } from '../scripts/deployment-config.mjs';
import { loadPublishedManifest } from '../scripts/check-live-release.mjs';
import { locales } from '../src/i18n/context.mjs';

const base = JSON.parse(await readFile(new URL('./fixtures/release-snapshot.json', import.meta.url), 'utf8'));

test('公开升级验收不跟随 ESA 挑战，拒绝 HTML，接受匿名 JSON 请求', async (t) => {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(request);
    if (request.url === '/challenge') {
      response.writeHead(307, { Location: '/stable.json', 'Set-Cookie': 'challenge=required' });
      response.end();
    } else if (request.url === '/html') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end('<html>请完成验证</html>');
    } else {
      response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(base));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await assert.rejects(loadPublishedManifest(`${origin}/challenge`), /HTTP 307/);
  assert.equal(requests.length, 1);
  await assert.rejects(loadPublishedManifest(`${origin}/html`), /200 JSON/);
  assert.deepEqual(await loadPublishedManifest(`${origin}/stable.json`), base);
  for (const request of requests) {
    assert.equal(request.headers.cookie, undefined);
    assert.equal(request.headers.accept, 'application/json');
    assert.match(request.headers['user-agent'], /^Dart\//);
  }
});
function publishedManifest() {
  const manifest = structuredClone(base);
  for (const platform of manifest.platforms) {
    const format = { android: 'apk', ios: 'ipa', ohos: 'hap', linux: 'tar.gz', macos: 'dmg', windows: 'zip' }[platform.id];
    platform.versionName = '0.1.0';
    platform.versionCode = androidVersionCode(platform.versionName);
    platform.publishedAt = '2026-10-24T00:00:00Z';
    platform.notes = ['照片创作体验更新', '本机历史与分享'];
    platform.artifacts = [{ arch: platform.id === 'android' ? 'arm64-v8a' : 'arm64', format,
      url: `${deployment.downloadBaseUrl}/${platform.id}/0.1.0/picpoet.${format}`,
      sha256: 'a'.repeat(64), sizeBytes: 10485760 }];
  }
  return manifest;
}

test('发布清单经 HTTP 读取后提供六个平台的版本和直链', async (t) => {
  const manifest = publishedManifest();
  assert.equal(validatePublishedManifest(manifest), manifest);
  assert.equal(manifest.platforms.find((platform) => platform.id === 'android').versionCode, 1000);
  const server = createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(manifest));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const result = await loadManifest(`http://127.0.0.1:${server.address().port}/stable.json`);
  assert.deepEqual(result, manifest);
  for (const platform of result.platforms) {
    assert.equal(new URL(platform.artifacts[0].url).protocol, 'https:');
    assert.equal(formatSize(platform.artifacts[0].sizeBytes), '10 MiB');
  }
});

test('六种网页语言按站点语言读取更新清单并固定映射中国大陆与非大陆地区下载地址', async () => {
  const manifest = publishedManifest();
  const mainlandOrigin = new URL(deployment.fallbackManifestUrl).origin;
  const outsideMainlandOrigin = new URL(deployment.manifestUrl).origin;
  for (const { id: locale } of locales) {
    const [primary, secondary] = locale === 'zh-cn'
      ? [deployment.fallbackManifestUrl, deployment.manifestUrl]
      : [deployment.manifestUrl, deployment.fallbackManifestUrl];
    const requests = [];
    const platforms = await loadDownloadPlatforms({ locale, fetchImpl: async (url) => {
      requests.push(url);
      return Response.json(manifest);
    } });
    assert.deepEqual(requests, [primary]);
    for (const [index, platform] of platforms.entries()) {
      const { pathname } = new URL(manifest.platforms[index].artifacts[0].url);
      assert.equal(platform.artifacts[0].mainlandUrl, mainlandOrigin + pathname);
      assert.equal(platform.artifacts[0].outsideMainlandUrl, outsideMainlandOrigin + pathname);
      assert.equal('alternateUrl' in platform.artifacts[0], false);
    }
    const fallbackRequests = [];
    const fallbackPlatforms = await loadDownloadPlatforms({ locale, fetchImpl: async (url) => {
      fallbackRequests.push(url);
      if (url === primary) return new Response('Forbidden', { status: 403 });
      return Response.json(manifest);
    } });
    assert.deepEqual(fallbackRequests, [primary, secondary]);
    for (const [index, platform] of fallbackPlatforms.entries()) {
      const { pathname } = new URL(manifest.platforms[index].artifacts[0].url);
      assert.equal(platform.artifacts[0].mainlandUrl, mainlandOrigin + pathname);
      assert.equal(platform.artifacts[0].outsideMainlandUrl, outsideMainlandOrigin + pathname);
    }
  }
});

test('空发布清单支持如实呈现六个平台的待发布状态', () => {
  const unpublished = structuredClone(base);
  for (const platform of unpublished.platforms) {
    Object.assign(platform, { versionName: null, versionCode: null, publishedAt: null, notes: [], artifacts: [] });
  }
  assert.equal(validateManifest(unpublished), unpublished);
  assert.ok(unpublished.platforms.every((platform) => platform.artifacts.length === 0));
});

test('稳定清单样本经 HTTP 交付已发布产物与其余平台状态', async (t) => {
  assert.equal(validatePublishedManifest(base), base);
  const server = createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(base));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const result = await loadManifest(`http://127.0.0.1:${server.address().port}/picpoet/release/stable.json`);
  assert.deepEqual(result, base);
  const released = result.platforms.filter((platform) => platform.artifacts.length);
  assert.ok(released.length > 0);
  for (const platform of released) {
    assert.equal(platform.versionCode, androidVersionCode(platform.versionName));
    assert.ok(platform.notes.length > 0);
    const source = { system: platform.minimumSystem, notes: platform.notes };
    const translation = { system: 'Translated system requirement', notes: platform.notes.map((_, index) => `Release note ${index + 1}`) };
    assert.deepEqual(releaseCopy(platform, source, translation), translation);
    const nextRelease = { ...platform, notes: [...platform.notes, '新增发布能力说明'] };
    assert.deepEqual(releaseCopy(nextRelease, source, translation), {
      system: nextRelease.minimumSystem, notes: nextRelease.notes,
    });
    const nextSystem = { ...platform, minimumSystem: `${platform.minimumSystem}；新增系统说明` };
    assert.deepEqual(releaseCopy(nextSystem, source, translation), {
      system: nextSystem.minimumSystem, notes: nextSystem.notes,
    });
  }
  for (const platform of result.platforms.filter((entry) => !entry.artifacts.length)) {
    assert.equal(platform.versionName, null);
    assert.equal(platform.versionCode, null);
    assert.equal(platform.publishedAt, null);
    assert.deepEqual(platform.notes, []);
  }
});

test('设备识别为下载页推荐对应平台，同时保留完整平台列表', () => {
  const devices = [
    ['Mozilla Android 14', 'android'], ['Mozilla HarmonyOS', 'ohos'], ['Mozilla OpenHarmony Linux', 'ohos'],
    ['Mozilla Windows NT 10.0', 'windows'], ['Mozilla Macintosh', 'macos'],
    ['Mozilla X11 Linux x86_64', 'linux'], ['Mozilla iPhone Mac OS X', 'ios'],
  ];
  for (const [agent, platform] of devices) assert.equal(detectPlatform(agent), platform);
  assert.equal(base.platforms.length, 6);
  assert.equal(base.platforms.find((platform) => platform.id === 'ios').name, 'iOS');
  assert.equal(base.platforms.find((platform) => platform.id === 'ohos').name, 'HarmonyOS');
});

test('Vue 预渲染交付保留根目录、pages 兼容入口与本地字体，不发布清单快照', async () => {
  for (const prefix of ['public/', 'public/pages/']) {
    await assert.rejects(readFile(new URL(`../${prefix}releases/stable.json`, import.meta.url)), { code: 'ENOENT' });
  }
  for (const resource of [ 'assets/fonts/OFL.txt', 'assets/fonts/lxgw-wenkai/7acda61a02bc8863.woff2']) {
    const source = await readFile(new URL(`../${resource}`, import.meta.url));
    for (const prefix of ['public/', 'public/pages/']) {
      assert.deepEqual(await readFile(new URL(`../${prefix}${resource}`, import.meta.url)), source);
    }
  }
  const buildManifest = JSON.parse(await readFile(new URL('../public/.vite/manifest.json', import.meta.url), 'utf8'));
  const entry = buildManifest['src/entry-client.mjs'];
  assert.match(entry.file, /^app\/entry-client-[\w-]+\.js$/);
  for (const name of ['index', 'docs', 'downloads', 'pricing', 'create', 'works', 'account', 'login']) {
    for (const prefix of ['public/', 'public/pages/']) {
      const page = await readFile(new URL(`../${prefix}${name}.html`, import.meta.url), 'utf8');
      const assetRoot = prefix === 'public/' ? '/' : '/pages/';
      assert.ok(page.includes(`src="${assetRoot}${entry.file}"`));
      for (const file of [entry.file, ...entry.css]) {
        assert.ok(page.includes(`"${assetRoot}${file}"`));
        await readFile(new URL(`../${prefix}${file}`, import.meta.url));
      }
      assert.ok(page.includes('<main id="main"'));
      assert.equal((page.match(/rel="canonical"/g) || []).length, 1);
    }
  }
  const html = await readFile(new URL('../public/downloads.html', import.meta.url), 'utf8');
  for (const platform of base.platforms) assert.ok(html.includes(`data-platform="${platform.id}"`));
  assert.doesNotMatch(html, /class="release-version"|class="artifact-list"/);
  assert.match(html, /id="download-status"/);
  assert.match(html, /\/app\/entry-client-/);
  assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1);
  const robots = await readFile(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.ok(robots.includes(`Sitemap: ${deployment.websiteUrl}/sitemap.xml`));
  const sitemap = await readFile(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  for (const page of ['', 'downloads.html', 'docs.html', 'pricing.html', 'create.html']) {
    assert.ok(sitemap.includes(`<loc>${deployment.websiteUrl}/${page}</loc>`));
  }
  const font = await readFile(new URL('../assets/fonts/lxgw-wenkai/7acda61a02bc8863.woff2', import.meta.url));
  for (const prefix of ['public/', 'public/pages/']) {
    assert.deepEqual(await readFile(new URL(`../${prefix}assets/fonts/lxgw-wenkai/7acda61a02bc8863.woff2`, import.meta.url)), font);
  }
});
