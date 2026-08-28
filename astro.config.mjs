import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap'; // 🎯 1. 物理导入站点地图插件

// 👑 NEXMOLD 独立站完美静态主板（带自动地图防爆版）
export default defineConfig({
  // 🎯 2. 强行注入基准测试域名，给 1.8 万个页面提供合法的链接前缀！
  site: 'https://nexmold.pages.dev',

  // 强制全站回归纯静态预渲染模式[cite: 1]
  output: 'static', 

  integrations: [
    tailwind(), 
    sitemap() // 🎯 3. 彻底激活站点地图引擎
  ],

  devToolbar: {
    enabled: false //[cite: 1]
  },

  prefetch: true, //[cite: 1]

  i18n: { //[cite: 1]
    defaultLocale: 'en', //[cite: 1]
    locales: ['en', 'de', 'fr'], //[cite: 1]
    routing: { //[cite: 1]
      prefixDefaultLocale: false //[cite: 1]
    }
  }
});