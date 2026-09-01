<template>
  <div class="hero">
    <div class="hero-cover" :class="{ round }">
      <img v-if="cover" :src="cover" alt="" />
      <div v-else class="hc-empty">{{ round ? '☺' : '♪' }}</div>
    </div>
    <div class="hero-info">
      <span class="kind">{{ kind }}</span>
      <h1>{{ title }}</h1>
      <p v-if="subtitle" class="sub">{{ subtitle }}</p>
      <p v-if="meta" class="meta">{{ meta }}</p>
      <p v-if="desc" class="desc">{{ desc }}</p>
      <div class="actions">
        <button class="play-all" @click="$emit('play')">▶ 播放全部</button>
        <button class="op" @click="$emit('shuffle')" title="随机播放">🔀</button>
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  kind: { type: String, default: '' },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  meta: { type: String, default: '' },
  desc: { type: String, default: '' },
  cover: { type: String, default: '' },
  round: { type: Boolean, default: false },
})
defineEmits(['play', 'shuffle'])
</script>

<style scoped>
.hero { display: flex; gap: 28px; padding: 14px 28px 28px; align-items: flex-end; }
.hero-cover { width: 200px; height: 200px; border-radius: var(--radius-lg); overflow: hidden; flex-shrink: 0; background: var(--bg-card); box-shadow: 0 20px 50px rgba(0,0,0,0.4); }
.hero-cover.round { border-radius: 50%; }
.hero-cover img { width: 100%; height: 100%; object-fit: cover; }
.hc-empty { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 60px; color: var(--text-3); }
.hero-info { min-width: 0; padding-bottom: 8px; }
.kind { font-size: 12px; color: var(--text-2); text-transform: uppercase; letter-spacing: 0.05em; }
.hero-info h1 { font-size: 38px; font-weight: 800; margin: 8px 0; letter-spacing: -0.02em; line-height: 1.1; }
.sub { font-size: 15px; color: var(--text); font-weight: 500; }
.meta { font-size: 13px; color: var(--text-3); margin-top: 6px; }
.desc { font-size: 13px; color: var(--text-2); margin-top: 10px; max-width: 640px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.actions { display: flex; align-items: center; gap: 12px; margin-top: 20px; }
.play-all { background: var(--accent); color: #fff; font-size: 14px; font-weight: 600; padding: 11px 26px; border-radius: 24px; transition: filter 0.15s; }
.play-all:hover { filter: brightness(1.1); }
.op { width: 42px; height: 42px; border-radius: 50%; background: var(--bg-hover); color: var(--text-2); font-size: 16px; }
.op:hover { color: var(--text); }
@media (max-width: 720px) {
  .hero { flex-direction: column; align-items: center; text-align: center; }
  .hero-info h1 { font-size: 28px; }
  .actions { justify-content: center; }
}
</style>
