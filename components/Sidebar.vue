<template>
  <aside class="sidebar">
    <div class="brand">
      <span class="logo">♪</span>
      <span class="name">HuaY1Music</span>
    </div>

    <nav class="nav">
      <NuxtLink v-for="it in mainNav" :key="it.to" :to="it.to" class="nav-item" :class="{ active: isActive(it.to) }">
        <span class="ic" v-html="it.icon"></span>
        <span>{{ it.label }}</span>
      </NuxtLink>
    </nav>

    <div class="group-title">我的音乐</div>
    <nav class="nav">
      <NuxtLink v-for="it in myNav" :key="it.to" :to="it.to" class="nav-item" :class="{ active: isActive(it.to) }">
        <span class="ic" v-html="it.icon"></span>
        <span>{{ it.label }}</span>
      </NuxtLink>
    </nav>

    <div class="group-title">播放列表</div>
    <nav class="nav playlists">
      <NuxtLink v-for="p in playlists" :key="p.id" :to="`/playlist/${p.id}`" class="nav-item" :class="{ active: isActive(`/playlist/${p.id}`) }">
        <span class="ic">≡</span>
        <span class="pl-label">{{ p.name }}</span>
      </NuxtLink>
      <div class="nav-item add" @click="quickCreate">
        <span class="ic">＋</span>
        <span>新建歌单</span>
      </div>
    </nav>

    <NuxtLink to="/settings" class="nav-item settings" :class="{ active: isActive('/settings') }">
      <span class="ic">⚙</span>
      <span>设置</span>
    </NuxtLink>
  </aside>
</template>

<script setup>
const route = useRoute()
const router = useRouter()
const { playlists, createPlaylist } = useLibrary()
const isActive = (to) => to === '/' ? route.path === '/' : route.path.startsWith(to)

const mainNav = [
  { to: '/', label: '首页', icon: '⌂' },
  { to: '/discover', label: '发现', icon: '◎' },
  { to: '/library', label: '资料库', icon: '▤' },
  { to: '/queue', label: '播放队列', icon: '≣' },
  { to: '/radio', label: '电台', icon: '◉' },
]
const myNav = [
  { to: '/library', label: '我喜欢的音乐', icon: '♥' },
  { to: '/queue', label: '最近播放', icon: '↻' },
  { to: '/downloads', label: '下载管理', icon: '⤓' },
]
function quickCreate() {
  const name = prompt('新歌单名称')
  if (name && name.trim()) { const pl = createPlaylist(name.trim()); router.push(`/playlist/${pl.id}`) }
}
</script>

<style scoped>
.sidebar {
  grid-area: side;
  background: var(--bg-elev);
  border-right: 1px solid var(--border);
  padding: 18px 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.brand { display: flex; align-items: center; gap: 9px; padding: 6px 10px 18px; }
.logo {
  width: 26px; height: 26px; border-radius: 8px;
  background: var(--accent); color: #fff;
  display: flex; align-items: center; justify-content: center; font-size: 15px;
}
.name { font-size: 18px; font-weight: 700; letter-spacing: -0.01em; }

.nav { display: flex; flex-direction: column; gap: 2px; }
.nav-item {
  display: flex; align-items: center; gap: 11px;
  padding: 9px 11px; border-radius: var(--radius-sm);
  color: var(--text-2); font-size: 14px; font-weight: 500;
  transition: background 0.15s, color 0.15s;
  cursor: pointer; white-space: nowrap;
}
.nav-item:hover { background: var(--bg-hover); color: var(--text); }
.nav-item.active { background: var(--bg-hover); color: var(--text); font-weight: 600; }
.nav-item.active .ic { color: var(--accent); }
.ic { width: 18px; text-align: center; font-size: 15px; flex-shrink: 0; }

.group-title {
  font-size: 11px; color: var(--text-3); font-weight: 600;
  padding: 16px 11px 7px; letter-spacing: 0.04em;
}
.playlists .nav-item { color: var(--text-2); }
.pl-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.add { color: var(--text-3); }
.settings { margin-top: auto; }
</style>
