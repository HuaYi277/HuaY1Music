// nuxt.config.ts
export default defineNuxtConfig({
  // 开启单页应用模式（禁用服务端水合，防止老旧浏览器报错）
  ssr: false,

  // 针对 Via 浏览器和触屏音箱，移除不必要的首屏内联 CSS
  experimental: {
    inlineSSRStyles: false,
  },

  // 强制指定构建目标，适配较旧的 WebView 内核
  vite: {
    build: {
      target: 'es2015'
    }
  },

  // 让手机/其它设备能通过局域网 IP 访问
  devServer: {
    host: '0.0.0.0'
  },

  // 开启 Nitro 内置 WebSocket（/ws 中转 SMTC 数据与指令）
  nitro: {
    experimental: {
      websocket: true
    }
  },

  compatibilityDate: '2026-06-07'
})