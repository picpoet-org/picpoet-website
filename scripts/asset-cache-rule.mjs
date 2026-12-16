import { readdir } from 'node:fs/promises';
import { deployment } from './deployment-config.mjs';

// ESA 当前套餐不支持正则，使用已发布文件的精确集合，避免缓存尚不存在的分块。
const prefix = process.argv[2];
if (!['/app/', '/pages/app/'].includes(prefix)) throw new Error('请指定 /app/ 或 /pages/app/');
const names = (await readdir(new URL(`../public${prefix}`, import.meta.url))).sort();
if (!names.length || names.some((name) => !/^[\w.-]+-[\w-]{8}\.(js|css)$/.test(name))) {
  throw new Error('请先构建官网，并确认 app 目录只包含带内容哈希的 JS/CSS。');
}
const host = JSON.stringify(new URL(deployment.websiteUrl).hostname);
const paths = names.map((name) => JSON.stringify(prefix + name)).join(' ');
console.log(`(http.host eq ${host} and http.request.uri.path in {${paths}})`);
