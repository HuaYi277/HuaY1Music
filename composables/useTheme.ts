// composables/useTheme.ts —— 深色/明亮主题，写入 <html data-theme>
export type ThemeMode = 'dark' | 'light'

const theme = ref<ThemeMode>('dark')

function apply(t: ThemeMode) {
  if (import.meta.client) document.documentElement.setAttribute('data-theme', t)
}

export function useTheme() {
  function setTheme(t: ThemeMode) {
    theme.value = t
    apply(t)
    try { localStorage.setItem('theme', t) } catch { /* ignore */ }
  }
  function toggle() { setTheme(theme.value === 'dark' ? 'light' : 'dark') }
  function init() {
    try {
      const saved = localStorage.getItem('theme')
      if (saved === 'dark' || saved === 'light') theme.value = saved
    } catch { /* ignore */ }
    apply(theme.value)
  }
  return { theme, setTheme, toggle, init }
}
