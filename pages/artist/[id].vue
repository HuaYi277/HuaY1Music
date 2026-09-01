<template>
  <div class="detail">
    <SearchBar />
    <div class="body">
      <div v-if="loading" class="state">加载中…</div>
      <template v-else>
        <DetailHero
          kind="歌手"
          :title="name"
          :meta="`${songs.length} 首热门单曲`"
          :cover="cover"
          round
          @play="playAll"
          @shuffle="shuffle"
        />
        <SongList :songs="songs" empty-text="未找到该歌手的歌曲" />
      </template>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const { playList } = usePlayer()
const name = ref(String(route.query.name || ''))
const cover = ref(String(route.query.cover || ''))
const songs = ref([])
const loading = ref(true)

async function load() {
  loading.value = true
  name.value = String(route.query.name || '')
  cover.value = String(route.query.cover || '')
  try {
    const r = await $fetch('/api/artist', { query: { name: name.value } })
    songs.value = r?.songs || []
  } catch { songs.value = [] }
  loading.value = false
}
function playAll() { if (songs.value.length) playList(songs.value, 0) }
function shuffle() { if (songs.value.length) playList(songs.value, Math.floor(Math.random() * songs.value.length)) }
onMounted(load)
watch(() => route.query.name, load)
</script>

<style scoped>
.body { padding-bottom: 40px; }
.state { text-align: center; color: var(--text-3); padding: 80px 0; }
</style>
