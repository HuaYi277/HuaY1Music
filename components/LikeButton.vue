<template>
  <button class="like" :class="{ on: liked }" @click.stop="onClick" :title="liked ? '取消喜欢' : '喜欢'">
    <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.4 2 5 5.3 5c2 0 3.4 1.2 4.2 2.5C10.3 6.2 11.7 5 13.7 5 17 5 18.6 8.4 17 11.8 14.5 16.4 12 21 12 21z"/></svg>
  </button>
</template>

<script setup>
const props = defineProps({ song: { type: Object, required: true } })
const { isLiked, toggleLike } = useLibrary()
const liked = computed(() => props.song && isLiked(props.song))
function onClick() { if (props.song) toggleLike(props.song) }
</script>

<style scoped>
.like { width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; color: var(--text-2); transition: color 0.15s, transform 0.1s; }
.like:hover { color: var(--text); }
.like:active { transform: scale(0.85); }
.like svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 1.8; }
.like.on { color: var(--accent); }
.like.on svg { fill: var(--accent); stroke: var(--accent); }
</style>
