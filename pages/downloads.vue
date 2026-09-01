<template>
  <div class="downloads">
    <SearchBar />
    <div class="page-body">
      <h1>下载管理</h1>
      <p class="lead">下载当前正在播放的歌曲，或从下载记录重新保存</p>

      <div class="dl-current" v-if="cur">
        <div class="cover"><img v-if="cur.cover" :src="cur.cover" alt="" /><div v-else class="ce">♪</div></div>
        <div class="info">
          <div class="name">{{ cur.name }}</div>
          <div class="artist">{{ cur.artist }}</div>
        </div>
        <select v-model="dlQuality" class="q-sel">
          <option value="128k">标准 128k</option>
          <option value="320k">HQ 320k</option>
          <option value="flac">无损 FLAC</option>
        </select>
        <button class="dl-btn" :disabled="downloading" @click="downloadCurrent">{{ downloading ? '下载中…' : '⤓ 下载' }}</button>
      </div>
      <div v-else class="dl-current empty">先播放一首歌，再来这里下载</div>

      <div class="block-head"><h2>下载记录</h2><button v-if="downloads.length" class="clear" @click="clearAll">清空</button></div>
      <div class="list">
        <div v-for="(d, i) in downloads" :key="i" class="row">
          <div class="cover sm"><img v-if="d.song.cover" :src="d.song.cover" alt="" /><div v-else class="ce">♪</div></div>
          <div class="info">
            <div class="name">{{ d.song.name }}</div>
            <div class="artist">{{ d.song.artist }} · {{ d.quality }}</div>
          </div>
          <button class="re" @click="redownload(d)">重新下载</button>
          <button class="del" @click="removeDownload(i)">✕</button>
        </div>
        <div v-if="!downloads.length" class="state">还没有下载记录</div>
      </div>
    </div>
  </div>
</template>

<script setup>
const { state } = usePlayer()
const { downloads, addDownload, removeDownload } = useLibrary()
const cur = computed(() => state.current)
const dlQuality = ref(state.quality)
const downloading = ref(false)

function triggerDownload(song, quality) {
  const t = encodeURIComponent(song.name || '')
  const ar = encodeURIComponent(song.artist || '')
  const url = `/api/proxy?platform=${song.platform}&id=${encodeURIComponent(song.id)}&quality=${quality}&title=${t}&artist=${ar}`
  const ext = quality === 'flac' ? 'flac' : 'mp3'
  const a = document.createElement('a')
  a.href = url
  a.download = `${song.name} - ${song.artist}.${ext}`.replace(/[\\/:*?"<>|]/g, '_')
  document.body.appendChild(a)
  a.click()
  a.remove()
}

async function downloadCurrent() {
  if (!cur.value) return
  downloading.value = true
  try {
    triggerDownload(cur.value, dlQuality.value)
    addDownload({ song: { ...cur.value }, quality: dlQuality.value, url: '', at: Date.now() })
  } finally {
    setTimeout(() => { downloading.value = false }, 800)
  }
}
function redownload(d) { triggerDownload(d.song, d.quality) }
function clearAll() { while (downloads.value.length) removeDownload(0) }
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; }
.page-body h1 { font-size: 24px; font-weight: 700; }
.lead { color: var(--text-2); font-size: 14px; margin: 6px 0 22px; }
.dl-current { display: flex; align-items: center; gap: 14px; background: var(--bg-card); border-radius: var(--radius-lg); padding: 16px 18px; margin-bottom: 30px; }
.dl-current.empty { color: var(--text-3); justify-content: center; font-size: 14px; }
.cover { width: 56px; height: 56px; border-radius: var(--radius-sm); overflow: hidden; background: var(--bg-hover); flex-shrink: 0; }
.cover.sm { width: 46px; height: 46px; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.ce { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); }
.info { flex: 1; min-width: 0; }
.name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.artist { font-size: 12px; color: var(--text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.q-sel { background: var(--bg-hover); border: none; color: var(--text-2); font-size: 13px; border-radius: var(--radius-sm); padding: 8px 10px; }
.dl-btn { background: var(--accent); color: #fff; font-size: 13px; font-weight: 600; padding: 10px 20px; border-radius: 20px; }
.dl-btn:disabled { opacity: 0.6; }
.block-head { display: flex; align-items: center; margin-bottom: 12px; }
.block-head h2 { font-size: 18px; font-weight: 700; }
.clear { margin-left: auto; font-size: 13px; color: var(--text-2); padding: 6px 12px; border-radius: var(--radius-sm); background: var(--bg-card); }
.list { display: flex; flex-direction: column; }
.row { display: grid; grid-template-columns: 46px 1fr auto 32px; align-items: center; gap: 12px; padding: 8px 10px; border-radius: var(--radius-sm); }
.row:hover { background: var(--bg-hover); }
.re { font-size: 12px; color: var(--text-2); padding: 6px 12px; border-radius: var(--radius-sm); background: var(--bg-card); }
.re:hover { color: var(--accent); }
.del { width: 28px; height: 28px; border-radius: 50%; color: var(--text-3); }
.del:hover { color: #f87171; background: var(--bg-card); }
.state { color: var(--text-3); padding: 30px 0; text-align: center; }
</style>
