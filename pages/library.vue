<template>
  <div class="library">
    <SearchBar />
    <div class="page-body">
      <h1>资料库</h1>
      <div class="tabs">
        <button v-for="t in tabs" :key="t.v" class="tab" :class="{ on: tab === t.v }" @click="tab = t.v">{{ t.label }}</button>
      </div>

      <!-- 我喜欢 -->
      <div v-show="tab === 'liked'">
        <div v-if="liked.length" class="bar">
          <button class="play-all" @click="playAll(liked)">▶ 播放全部 ({{ liked.length }})</button>
        </div>
        <SongList :songs="liked" empty-text="还没有喜欢的歌曲，点歌曲上的 ♥ 收藏" />
      </div>

      <!-- 最近播放 -->
      <div v-show="tab === 'recent'">
        <div v-if="recent.length" class="bar">
          <button class="play-all" @click="playAll(recent)">▶ 播放全部</button>
          <button class="clear" @click="clearRecent">清空记录</button>
        </div>
        <SongList :songs="recent" empty-text="还没有播放记录" />
      </div>

      <!-- 我的歌单 -->
      <div v-show="tab === 'playlists'">
        <div class="bar">
          <button class="play-all" @click="showCreate = true">＋ 新建歌单</button>
        </div>
        <div v-if="showCreate" class="create">
          <input v-model="newName" placeholder="歌单名称" @keyup.enter="doCreate" />
          <button @click="doCreate">创建</button>
          <button class="ghost" @click="showCreate = false">取消</button>
        </div>
        <div class="grid">
          <div v-for="p in playlists" :key="p.id" class="pl-card" @click="goPlaylist(p)">
            <div class="pl-art"><img v-if="p.cover" :src="p.cover" alt="" /><div v-else class="ce">≡</div></div>
            <div class="pl-name">{{ p.name }}</div>
            <div class="pl-sub">{{ p.songs.length }} 首</div>
          </div>
          <div v-if="!playlists.length" class="state">还没有歌单，点上方「新建歌单」</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const router = useRouter()
const { playList } = usePlayer()
const { liked, recent, playlists, clearRecent, createPlaylist } = useLibrary()

const tab = ref('liked')
const tabs = [{ v: 'liked', label: '我喜欢的音乐' }, { v: 'recent', label: '最近播放' }, { v: 'playlists', label: '我的歌单' }]

const showCreate = ref(false)
const newName = ref('')
function doCreate() {
  const n = newName.value.trim()
  if (!n) return
  const pl = createPlaylist(n)
  newName.value = ''; showCreate.value = false
  router.push(`/playlist/${pl.id}`)
}
function playAll(list) { if (list.length) playList(list, 0) }
function goPlaylist(p) { router.push(`/playlist/${p.id}`) }
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; }
.page-body h1 { font-size: 24px; font-weight: 700; margin-bottom: 16px; }
.tabs { display: flex; gap: 14px; margin-bottom: 18px; border-bottom: 1px solid var(--border); }
.tab { font-size: 14px; padding: 8px 4px; color: var(--text-2); border-bottom: 2px solid transparent; }
.tab.on { color: var(--text); border-bottom-color: var(--accent); font-weight: 600; }
.bar { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.play-all { background: var(--accent); color: #fff; font-size: 13px; font-weight: 600; padding: 9px 20px; border-radius: 20px; }
.play-all:hover { filter: brightness(1.1); }
.clear { font-size: 13px; color: var(--text-2); padding: 8px 14px; border-radius: var(--radius-sm); background: var(--bg-card); }
.clear:hover { color: var(--text); background: var(--bg-hover); }
.create { display: flex; gap: 10px; margin-bottom: 16px; }
.create input { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 9px 14px; color: var(--text); font-size: 14px; outline: none; }
.create input:focus { border-color: var(--accent); }
.create button { background: var(--accent); color: #fff; font-size: 13px; padding: 9px 18px; border-radius: var(--radius-sm); }
.create button.ghost { background: var(--bg-card); color: var(--text-2); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 20px; }
.pl-card { cursor: pointer; }
.pl-art { aspect-ratio: 1; border-radius: var(--radius-md); overflow: hidden; background: var(--bg-card); margin-bottom: 9px; }
.pl-art img { width: 100%; height: 100%; object-fit: cover; }
.ce { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); font-size: 34px; }
.pl-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pl-sub { font-size: 12px; color: var(--text-2); margin-top: 2px; }
.state { color: var(--text-3); padding: 40px 0; grid-column: 1 / -1; text-align: center; }
</style>
