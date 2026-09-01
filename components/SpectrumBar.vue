<template>
  <canvas ref="cv" class="spectrum"></canvas>
</template>

<script setup>
import { getSpectrum } from '~/composables/usePlayer'
const { state } = usePlayer()
const cv = ref(null)
let raf = 0

function draw() {
  const c = cv.value
  if (!c) { raf = requestAnimationFrame(draw); return }
  const ctx = c.getContext('2d')
  const w = c.width = c.clientWidth * devicePixelRatio
  const h = c.height = c.clientHeight * devicePixelRatio
  ctx.clearRect(0, 0, w, h)
  const data = getSpectrum()
  if (data && state.playing) {
    const bars = 40
    const step = Math.floor(data.length / bars)
    const bw = w / bars
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#FF4D8D'
    for (let i = 0; i < bars; i++) {
      const v = data[i * step] / 255
      const bh = v * h
      ctx.fillStyle = accent
      ctx.globalAlpha = 0.35 + v * 0.65
      ctx.fillRect(i * bw + 1, h - bh, bw - 2, bh)
    }
    ctx.globalAlpha = 1
  }
  raf = requestAnimationFrame(draw)
}
onMounted(() => { raf = requestAnimationFrame(draw) })
onUnmounted(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.spectrum { width: 100%; height: 100%; display: block; }
</style>
