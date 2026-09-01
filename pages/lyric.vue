<template>
  <div class="lyric-page">
    <SearchBar />
    <div class="lp-body">
      <div class="lp-left">
        <div class="lp-cover" :class="{ spin: state.playing }">
          <img v-if="cur && cur.cover" :src="cur.cover" alt="" />
          <div v-else class="lc-empty">♪</div>
        </div>
        <div class="lp-title">{{ cur ? cur.name : '未在播放' }}</div>
        <div class="lp-artist">{{ cur ? cur.artist : '' }}</div>
        <div class="lp-album" v-if="cur">{{ cur.album }}</div>
        <div class="lp-tools" v-if="cur">
          <LikeButton :song="cur" />
        </div>
        <div class="lp-spectrum"><SpectrumBar /></div>
      </div>
      <div class="lp-right">
        <LyricPanel @seek="onSeek" />
      </div>
    </div>
  </div>
</template>

<script setup>
const { state, seek } = usePlayer()
const cur = computed(() => state.current)
function onSeek(ms) { seek(ms) }
</script>

<style scoped>
.lyric-page { height: 100%; display: flex; flex-direction: column; }
.lp-body { flex: 1; display: grid; grid-template-columns: 380px 1fr; gap: 30px; padding: 10px 40px 40px; min-height: 0; }
.lp-left { display: flex; flex-direction: column; align-items: center; justify-content: center; }
.lp-cover { width: 280px; height: 280px; border-radius: 20px; overflow: hidden; background: var(--bg-card); box-shadow: 0 24px 60px rgba(0,0,0,0.4); }
.lp-cover.spin { animation: float 5s ease-in-out infinite; }
@keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
.lp-cover img { width: 100%; height: 100%; object-fit: cover; }
.lc-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); font-size: 60px; }
.lp-title { font-size: 22px; font-weight: 700; margin-top: 26px; text-align: center; }
.lp-artist { font-size: 15px; color: var(--text-2); margin-top: 6px; }
.lp-album { font-size: 13px; color: var(--text-3); margin-top: 4px; }
.lp-tools { margin-top: 14px; }
.lp-tools :deep(.like) { width: 44px; height: 44px; background: var(--bg-card); border-radius: 50%; }
.lp-tools :deep(.like svg) { width: 22px; height: 22px; }
.lp-spectrum { width: 280px; height: 50px; margin-top: 20px; }
.lp-right { min-height: 0; }
@media (max-width: 820px) {
  .lp-body { grid-template-columns: 1fr; }
  .lp-left { display: none; }
}
</style>
