<template>
  <div class="settings-page">
    <SearchBar />
    <div class="page-body">
      <h1>设置</h1>

      <section class="card">
        <div class="card-title">外观模式</div>
        <div class="seg">
          <button :class="{ on: theme === 'dark' }" @click="setTheme('dark')">深色</button>
          <button :class="{ on: theme === 'light' }" @click="setTheme('light')">明亮</button>
        </div>
      </section>

      <section class="card">
        <div class="card-title">默认音质</div>
        <div class="seg">
          <button v-for="q in qualities" :key="q.v" :class="{ on: state.quality === q.v }" @click="setQuality(q.v)">{{ q.label }}</button>
        </div>
        <div class="hint">无损(flac)依赖音源与曲目，部分歌曲可能回退到较低音质</div>
      </section>

      <section class="card">
        <div class="card-title">搜索默认平台</div>
        <div class="plats">
          <button v-for="p in plats" :key="p.v" class="plat" :class="{ on: defPlat === p.v }" @click="setDefPlat(p.v)">
            {{ p.label }}<span v-if="p.v === 'wy'" class="no">仅搜索</span>
          </button>
        </div>
      </section>

      <section class="card">
        <div class="card-title">沉浸模式</div>
        <div class="row-line">
          <span>SMTC 系统媒体监听界面（原车载遥控）</span>
          <button class="go" @click="$router.push('/immersive')">进入</button>
        </div>
      </section>

      <section class="card about">
        <div class="card-title">关于</div>
        <p>HuaY1Music-华音 音乐客户端 · 基于LX音源（长青SVIP v1.2.0）</p>
        <p class="dim">支持 QQ / 酷我 / 酷狗 播放，网易云搜索歌词。仅供学习交流。</p>
        <p class="dim">联系邮箱：huayihuayi277@gmail.com</p>
        <p class="dim">© 2026 HuaY1Music. 保留所有权利。</p>
      </section>
    </div>
  </div>
</template>

<script setup>
const { theme, setTheme } = useTheme()
const { state, setQuality } = usePlayer()

const qualities = [{ v: '128k', label: '标准 128k' }, { v: '320k', label: 'HQ 320k' }, { v: 'flac', label: '无损 FLAC' }]
const plats = [
  { v: 'tx', label: 'QQ音乐' }, { v: 'kw', label: '酷我' },
  { v: 'kg', label: '酷狗' }, { v: 'wy', label: '网易云' },
]
const defPlat = ref('tx')
function setDefPlat(v) {
  defPlat.value = v
  try { localStorage.setItem('defPlatform', v) } catch {}
}
onMounted(() => {
  try { const p = localStorage.getItem('defPlatform'); if (p) defPlat.value = p } catch {}
})
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; max-width: 720px; }
.page-body h1 { font-size: 24px; font-weight: 700; margin-bottom: 22px; }
.card { background: var(--bg-card); border-radius: var(--radius-lg); padding: 20px 22px; margin-bottom: 16px; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 14px; }
.seg { display: inline-flex; background: var(--bg-hover); border-radius: var(--radius-sm); padding: 4px; gap: 2px; }
.seg button { font-size: 13px; padding: 8px 18px; border-radius: 8px; color: var(--text-2); transition: all 0.15s; }
.seg button.on { background: var(--accent); color: #fff; font-weight: 600; }
.hint { font-size: 12px; color: var(--text-3); margin-top: 12px; }
.plats { display: flex; flex-wrap: wrap; gap: 10px; }
.plat { font-size: 13px; padding: 9px 16px; border-radius: var(--radius-sm); background: var(--bg-hover); color: var(--text-2); display: flex; align-items: center; gap: 7px; transition: all 0.15s; }
.plat.on { background: var(--accent); color: #fff; font-weight: 600; }
.plat .no { font-size: 10px; opacity: 0.7; border: 1px solid currentColor; border-radius: 5px; padding: 0 4px; }
.row-line { display: flex; align-items: center; justify-content: space-between; font-size: 14px; color: var(--text-2); }
.go { font-size: 13px; padding: 8px 18px; border-radius: var(--radius-sm); background: var(--bg-hover); color: var(--text); }
.go:hover { background: var(--accent); color: #fff; }
.about p { font-size: 13px; color: var(--text-2); line-height: 1.7; }
.about .dim { color: var(--text-3); }
</style>
