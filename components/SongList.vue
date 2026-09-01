<template>
  <div class="songlist">
    <div
      v-for="(s, i) in songs"
      :key="s.platform + s.id + i"
      class="row"
      :class="{ active: isCurrent(s) }"
      @dblclick="play(i)"
    >
      <div class="idx">
        <span class="num">{{ i + 1 }}</span>
        <button class="play-ic" @click="play(i)">▶</button>
      </div>
      <div class="cover">
        <img v-if="s.cover" :src="s.cover" alt="" loading="lazy" />
        <div v-else class="cover-empty">♪</div>
      </div>
      <div class="info">
        <div class="name">{{ s.name }}<span v-if="isCurrent(s)" class="now-tag">正在播放</span></div>
        <div class="artist"><span class="link" @click.stop="goArtist(s)">{{ s.artist }}</span></div>
      </div>
      <div class="album"><span v-if="s.platform === 'tx' && s.albumId" class="link" @click.stop="goAlbum(s)">{{ s.album }}</span><span v-else>{{ s.album }}</span></div>
      <div class="plat"><span class="plat-tag" :class="s.platform">{{ platLabel(s.platform) }}</span></div>
      <div class="dur">{{ fmt(s.duration) }}</div>
      <div class="ops">
        <LikeButton :song="s" />
        <div class="menu-wrap">
          <button class="op" @click.stop="toggleMenu(i)" title="更多">⋯</button>
          <div v-if="menuOpen === i" class="menu" @click.stop>
            <button @click="addQueue(s)">加入播放队列</button>
            <div class="menu-sep">加入歌单</div>
            <button v-for="p in playlists" :key="p.id" @click="addPl(p.id, s)">{{ p.name }}</button>
            <button class="new" @click="newPl(s)">＋ 新建歌单…</button>
          </div>
        </div>
      </div>
    </div>
    <div v-if="!songs.length" class="empty">{{ emptyText }}</div>
  </div>
</template>

<script setup>
const props = defineProps({
  songs: { type: Array, default: () => [] },
  emptyText: { type: String, default: '暂无歌曲' },
})
const { state, playList, addToQueue } = usePlayer()
const { playlists, addToPlaylist, createPlaylist } = useLibrary()
const router = useRouter()

function goArtist(s) {
  const name = (s.artist || '').split(' / ')[0]
  if (name) router.push({ path: `/artist/${encodeURIComponent(name)}`, query: { name, cover: s.cover } })
}
function goAlbum(s) { if (s.albumId) router.push(`/album/${s.albumId}`) }

const menuOpen = ref(-1)
function toggleMenu(i) { menuOpen.value = menuOpen.value === i ? -1 : i }
function closeMenu() { menuOpen.value = -1 }
onMounted(() => document.addEventListener('click', closeMenu))
onUnmounted(() => document.removeEventListener('click', closeMenu))

const labels = { tx: 'QQ', kw: '酷我', kg: '酷狗', wy: '网易', mg: '咪咕' }
const platLabel = (p) => labels[p] || p
const isCurrent = (s) => state.current && state.current.platform === s.platform && state.current.id === s.id
function play(i) { playList(props.songs, i) }
function addQueue(s) { addToQueue(s); closeMenu() }
function addPl(id, s) { addToPlaylist(id, s); closeMenu() }
function newPl(s) {
  const name = prompt('新歌单名称')
  if (name && name.trim()) { const pl = createPlaylist(name.trim()); addToPlaylist(pl.id, s) }
  closeMenu()
}
const fmt = (ms) => {
  if (!ms || ms < 0) return '-'
  const sec = Math.floor(ms / 1000)
  return `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, '0')}`
}
</script>

<style scoped>
.songlist { display: flex; flex-direction: column; }
.row {
  display: grid;
  grid-template-columns: 36px 44px 1fr 1.1fr 60px 52px 72px;
  align-items: center; gap: 12px;
  padding: 7px 12px; border-radius: var(--radius-sm);
  transition: background 0.12s; cursor: default;
}
.row:hover { background: var(--bg-hover); }
.row:hover .play-ic { display: flex; }
.row:hover .num { display: none; }
.row.active { background: var(--bg-hover); }
.row.active .name { color: var(--accent); }

.idx { position: relative; width: 36px; height: 24px; display: flex; align-items: center; justify-content: center; }
.num { color: var(--text-3); font-size: 13px; font-variant-numeric: tabular-nums; }
.play-ic { display: none; align-items: center; justify-content: center; color: var(--text); font-size: 11px; }

.cover { width: 44px; height: 44px; border-radius: 8px; overflow: hidden; background: var(--bg-card); flex-shrink: 0; }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.cover-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); }

.info { min-width: 0; }
.name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 8px; }
.now-tag { font-size: 10px; color: var(--accent); border: 1px solid var(--accent); border-radius: 6px; padding: 1px 5px; flex-shrink: 0; }
.artist { font-size: 12px; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
.album { font-size: 13px; color: var(--text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.link { cursor: pointer; }
.link:hover { color: var(--accent); text-decoration: underline; }

.plat-tag { font-size: 11px; padding: 2px 7px; border-radius: 6px; background: var(--bg-card); color: var(--text-2); }
.plat-tag.wy { color: #e60026; }
.dur { font-size: 12px; color: var(--text-3); text-align: right; font-variant-numeric: tabular-nums; }
.ops { display: flex; justify-content: center; align-items: center; gap: 2px; }
.ops :deep(.like) { opacity: 0; transition: opacity 0.12s; }
.row:hover .ops :deep(.like), .row.active .ops :deep(.like), .ops :deep(.like.on) { opacity: 1; }
.op { width: 26px; height: 26px; border-radius: 50%; color: var(--text-2); font-size: 15px; opacity: 0; transition: all 0.12s; }
.row:hover .op { opacity: 1; }
.op:hover { background: var(--bg-card); color: var(--accent); }
.menu-wrap { position: relative; }
.menu {
  position: absolute; right: 0; bottom: 30px; z-index: 30;
  background: var(--bg-elev); border: 1px solid var(--border); border-radius: var(--radius-sm);
  box-shadow: 0 10px 30px rgba(0,0,0,0.4); padding: 6px; min-width: 160px; max-height: 280px; overflow-y: auto;
}
.menu button { display: block; width: 100%; text-align: left; font-size: 13px; padding: 8px 10px; border-radius: 7px; color: var(--text); white-space: nowrap; }
.menu button:hover { background: var(--bg-hover); }
.menu button.new { color: var(--accent); }
.menu-sep { font-size: 11px; color: var(--text-3); padding: 8px 10px 4px; }

.empty { text-align: center; color: var(--text-3); padding: 60px 0; font-size: 14px; }
@media (max-width: 720px) {
  .row { grid-template-columns: 30px 40px 1fr 50px 44px; }
  .album, .ops { display: none; }
}
</style>
