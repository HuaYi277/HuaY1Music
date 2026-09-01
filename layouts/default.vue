<template>
  <div class="shell">
    <Sidebar />
    <main class="main">
      <slot />
    </main>
    <PlayerBar />
  </div>
</template>

<style scoped>
.shell {
  display: grid;
  grid-template-columns: var(--sidebar-w) 1fr;
  grid-template-rows: 1fr var(--player-h);
  grid-template-areas:
    "side main"
    "player player";
  height: 100vh;
  width: 100vw;
}
.main {
  grid-area: main;
  overflow-y: auto;
  overflow-x: hidden;
  position: relative;
}
@media (max-width: 720px) {
  .shell { grid-template-columns: 0 1fr; }
}
</style>
