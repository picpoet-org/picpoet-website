import { createSSRApp, reactive } from 'vue';
import { createNavigation } from './navigation.mjs';
import { createSiteContext, provideSite, locales, pageModules, parseLocation } from './i18n/context.mjs';
import App from './App.vue';
// 单独引用协议原文，让 Vite 从主入口裁掉简体中文 SEO 和下载文案。
import { errors as sourceErrors } from './locales/zh-cn/metadata.json?source-errors';

const modules = import.meta.glob(['/src/views/*View.vue', '/src/locales/*/*.json'], { import: 'default' });
const filesFor = (id) =>
  Object.keys(modules)
    .filter((file) => file.startsWith(`/src/locales/${id}/`))
    .map((file) => file.split('/').at(-1))
    .sort();
const sourceFiles = JSON.stringify(filesFor('zh-cn'));
const availableLocales = locales.filter((language) => JSON.stringify(filesFor(language.id)) === sourceFiles);

export async function createSite(options) {
  const messages = reactive({ content: {} });
  const router = await createNavigation(options, async (page) => {
    const [view, ...documents] = await Promise.all(
      pageModules(page, options.locale).map((file) => {
        const load = modules[`/${file}`];
        if (!load) throw new Error(`缺少页面模块：${file}`);
        return load();
      }),
    );
    // 同一语言内导航时保留已加载的文案，旧页面卸载前仍可读取自己的键。
    for (const { content, ...sections } of documents) {
      Object.assign(messages.content, content);
      Object.assign(messages, sections);
    }
    return view;
  });
  const context = reactive(createSiteContext({ ...options, messages }));
  router.afterEach((to, from, failure) => {
    if (!failure) context.page = parseLocation(to.path).page;
  });
  context.navigate = async (target) => {
    const from = router.currentRoute.value;
    try {
      return await router.push(target);
    } catch (error) {
      // 发布后旧标签页引用的分块可能已下线，通过目标页的最新 HTML 恢复。
      if (router.currentRoute.value !== from) return;
      const url = new URL(target, location.href);
      if (url.origin !== location.origin) throw error;
      location.assign(url.href);
    }
  };
  context.sourceErrors = sourceErrors;
  context.availableLocales = availableLocales;
  const app = createSSRApp(App);
  provideSite(app, context);
  app.use(router);
  return { app, context, router };
}
