<template>
  <div class="detail">
    <SearchBar />
    <div class="body">
      <div v-if="loading" class="state">加载中…</div>
      <template v-else-if="album">
        <DetailHero
          kind="专辑"
          :title="album.name"
          :subtitle="album.singer"
          :meta="`${album.songs.length} 首 · ${album.date}`"
          :desc="album.desc"
          :cover="album.cover"
          @play="playAll"
          @shuffle="shuffle"
        />
        <SongList :songs="album.songs" />
      </template>
      <div v-else class="state">专辑加载失败</div>
    </div>
  </div>
</template>

<script setup>
const route = useRoute()
const { playList } = usePlayer()
const album = ref(null)
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const r = await $fetch('/api/album', { query: { id: route.params.id } })
    album.value = r?.album || null
  } catch { album.value = null }
  loading.value = false
}
function playAll() { if (album.value?.songs.length) playList(album.value.songs, 0) }
function shuffle() {
  if (!album.value?.songs.length) return
  playList(album.value.songs, Math.floor(Math.random() * album.value.songs.length))
}
onMounted(load)
watch(() => route.params.id, load)
</script>

<style scoped>
.body { padding-bottom: 40px; }
.state { text-align: center; color: var(--text-3); padding: 80px 0; }
</style>
