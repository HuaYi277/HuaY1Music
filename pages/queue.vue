<template>
  <div class="queue-page">
    <SearchBar />
    <div class="page-body">
      <div class="head">
        <h1>播放队列</h1>
        <span class="cnt">{{ state.queue.length }} 首</span>
        <button v-if="state.queue.length" class="clear" @click="clearAll">清空</button>
      </div>
      <div class="tabs">
        <button class="tab" :class="{ on: tab === 'all' }" @click="tab = 'all'">播放队列</button>
        <button class="tab" :class="{ on: tab === 'next' }" @click="tab = 'next'">接下来播放</button>
      </div>
      <div v-if="!shown.length" class="state">{{ tab === 'next' ? '后面没有更多歌曲了' : '队列为空，去搜索或首页播放一首歌' }}</div>
      <div v-else class="list">
        <div
          v-for="item in shown"
          :key="item.s.platform + item.s.id + item.i"
          class="row"
          :class="{ active: item.i === state.index }"
          @dblclick="jump(item.i)"
        >
          <div class="idx">{{ item.i + 1 }}</div>
          <div class="cover"><img v-if="item.s.cover" :src="item.s.cover" alt="" /><div v-else class="ce">♪</div></div>
          <div class="info">
            <div class="name">{{ item.s.name }}<span v-if="item.i === state.index" class="tag">正在播放</span></div>
            <div class="artist">{{ item.s.artist }}</div>
          </div>
          <button class="play" @click="jump(item.i)">▶</button>
          <button class="del" @click="remove(item.i)">✕</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const { state, playList, removeFromQueue } = usePlayer()
const tab = ref('all')
const shown = computed(() => {
  const all = state.queue.map((s, i) => ({ s, i }))
  if (tab.value === 'next') return all.filter((x) => x.i > state.index)
  return all
})
function jump(i) { playList(state.queue, i) }
function remove(i) { removeFromQueue(i) }
function clearAll() { while (state.queue.length) removeFromQueue(0) }
</script>

<style scoped>
.page-body { padding: 8px 28px 40px; }
.head { display: flex; align-items: baseline; gap: 14px; margin-bottom: 18px; }
.head h1 { font-size: 24px; font-weight: 700; }
.cnt { font-size: 13px; color: var(--text-3); }
.tabs { display: flex; gap: 14px; margin-bottom: 14px; border-bottom: 1px solid var(--border); }
.tab { font-size: 14px; padding: 8px 4px; color: var(--text-2); border-bottom: 2px solid transparent; }
.tab.on { color: var(--text); border-bottom-color: var(--accent); font-weight: 600; }
.clear { margin-left: auto; font-size: 13px; color: var(--text-2); padding: 6px 12px; border-radius: var(--radius-sm); background: var(--bg-card); }
.clear:hover { color: var(--text); background: var(--bg-hover); }
.state { text-align: center; color: var(--text-3); padding: 80px 0; }
.list { display: flex; flex-direction: column; }
.row { display: grid; grid-template-columns: 34px 44px 1fr 32px 32px; align-items: center; gap: 12px; padding: 7px 12px; border-radius: var(--radius-sm); transition: background 0.12s; }
.row:hover { background: var(--bg-hover); }
.row.active { background: var(--bg-hover); }
.row.active .name { color: var(--accent); }
.idx { color: var(--text-3); font-size: 13px; text-align: center; }
.cover { width: 44px; height: 44px; border-radius: 8px; overflow: hidden; background: var(--bg-card); }
.cover img { width: 100%; height: 100%; object-fit: cover; }
.ce { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: var(--text-3); }
.info { min-width: 0; }
.name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; gap: 8px; align-items: center; }
.tag { font-size: 10px; color: var(--accent); border: 1px solid var(--accent); border-radius: 6px; padding: 1px 5px; }
.artist { font-size: 12px; color: var(--text-2); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.play, .del { width: 28px; height: 28px; border-radius: 50%; color: var(--text-2); opacity: 0; transition: all 0.12s; }
.row:hover .play, .row:hover .del { opacity: 1; }
.play:hover, .del:hover { background: var(--bg-card); color: var(--accent); }
</style>
