<template>
  <div class="topbar">
    <div class="search">
      <span class="s-ic">🔍</span>
      <input
        v-model="kw"
        type="text"
        placeholder="搜索歌曲、歌手、专辑或歌词"
        @keyup.enter="doSearch"
      />
      <select v-model="platform" class="plat-sel" @change="onPlatChange">
        <option value="tx">QQ音乐</option>
        <option value="kw">酷我</option>
        <option value="kg">酷狗</option>
        <option value="wy">网易云</option>
      </select>
    </div>
    <div class="actions">
      <button class="theme-btn" @click="toggle" :title="theme === 'dark' ? '切到明亮' : '切到深色'">
        {{ theme === 'dark' ? '☀' : '☾' }}
      </button>
      <div class="avatar">♪</div>
    </div>
  </div>
</template>

<script setup>
const router = useRouter()
const route = useRoute()
const { theme, toggle } = useTheme()

const kw = ref(String(route.query.kw || ''))
const platform = ref(String(route.query.platform || 'tx'))

function doSearch() {
  const q = kw.value.trim()
  if (!q) return
  router.push({ path: '/search', query: { kw: q, platform: platform.value } })
}
function onPlatChange() {
  if (route.path === '/search' && kw.value.trim()) doSearch()
}
</script>

<style scoped>
.topbar {
  position: sticky; top: 0; z-index: 10;
  display: flex; align-items: center; gap: 16px;
  padding: 16px 28px;
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
}
.search {
  flex: 1; max-width: 560px;
  display: flex; align-items: center; gap: 10px;
  background: var(--bg-card); border: 1px solid var(--border);
  border-radius: 22px; padding: 0 14px; height: 42px;
}
.s-ic { font-size: 14px; color: var(--text-3); }
.search input { flex: 1; background: none; border: none; outline: none; color: var(--text); font-size: 14px; }
.search input::placeholder { color: var(--text-3); }
.plat-sel {
  background: var(--bg-hover); border: none; outline: none; color: var(--text-2);
  font-size: 12px; border-radius: 14px; padding: 5px 8px; cursor: pointer;
}
.actions { display: flex; align-items: center; gap: 12px; margin-left: auto; }
.theme-btn {
  width: 38px; height: 38px; border-radius: 50%; background: var(--bg-card);
  color: var(--text-2); font-size: 16px; transition: all 0.15s;
}
.theme-btn:hover { background: var(--bg-hover); color: var(--text); }
.avatar {
  width: 38px; height: 38px; border-radius: 50%;
  background: linear-gradient(135deg, var(--accent), #7c3aed);
  display: flex; align-items: center; justify-content: center; color: #fff;
}
</style>
