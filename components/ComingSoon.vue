<template>
  <div class="cs-page">
    <SearchBar />
    <div class="cs-body">
      <div class="cs-icon">{{ icon }}</div>
      <h1>{{ title }}</h1>
      <p>{{ desc }}</p>
      <NuxtLink to="/" class="cs-back">返回首页</NuxtLink>
    </div>
  </div>
</template>

<script setup>
defineProps({
  icon: { type: String, default: '✦' },
  title: { type: String, default: '即将上线' },
  desc: { type: String, default: '该功能正在开发中' },
})
</script>

<style scoped>
.cs-body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: calc(100% - 74px); text-align: center; gap: 8px; }
.cs-icon { font-size: 56px; color: var(--text-3); margin-bottom: 8px; }
.cs-body h1 { font-size: 24px; font-weight: 700; }
.cs-body p { color: var(--text-3); font-size: 14px; }
.cs-back { margin-top: 18px; font-size: 13px; padding: 9px 20px; border-radius: 20px; background: var(--accent); color: #fff; }
</style>
