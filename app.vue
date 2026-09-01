<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup>
const { init } = useTheme()
const { initQuality } = usePlayer()
onMounted(() => { init(); initQuality() })
</script>

<style>
:root {
  /* 深色模式（默认）*/
  --bg: #0B0D10;
  --bg-elev: #14171C;
  --bg-card: #1A1E24;
  --bg-hover: #232830;
  --accent: #FF4D8D;
  --text: #FFFFFF;
  --text-2: #A1A6B0;
  --text-3: #6B7280;
  --border: rgba(255,255,255,0.07);
  --sidebar-w: 210px;
  --player-h: 76px;
  --radius-lg: 18px;
  --radius-md: 14px;
  --radius-sm: 10px;
}
:root[data-theme='light'] {
  --bg: #F5F6FB;
  --bg-elev: #FFFFFF;
  --bg-card: #FFFFFF;
  --bg-hover: #ECEFF5;
  --accent: #FF4D8D;
  --text: #14171C;
  --text-2: #5B6270;
  --text-3: #8A92A0;
  --border: rgba(0,0,0,0.07);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #__nuxt { height: 100%; }
body {
  background: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
  transition: background 0.3s, color 0.3s;
}
a { color: inherit; text-decoration: none; }
button { font-family: inherit; cursor: pointer; border: none; background: none; color: inherit; }
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-thumb { background: var(--border); border-radius: 8px; }
::-webkit-scrollbar-thumb:hover { background: var(--text-3); }
::-webkit-scrollbar-track { background: transparent; }
</style>
