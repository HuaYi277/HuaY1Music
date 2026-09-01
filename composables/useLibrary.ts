// composables/useLibrary.ts —— 本地资料库：收藏歌曲 / 最近播放 / 自建歌单 / 下载记录
// 全部 localStorage 持久化（SPA，无后端账号体系）。
import type { Song } from '~/types'

export interface Playlist {
  id: string
  name: string
  cover: string
  songs: Song[]
  createdAt: number
}
interface DownloadItem {
  song: Song
  quality: string
  url: string
  at: number
}

const LIKED_KEY = 'lib.liked'
const RECENT_KEY = 'lib.recent'
const PLAYLIST_KEY = 'lib.playlists'
const DOWNLOAD_KEY = 'lib.downloads'
const RECENT_MAX = 100

const liked = ref<Song[]>([])
const recent = ref<Song[]>([])
const playlists = ref<Playlist[]>([])
const downloads = ref<DownloadItem[]>([])
let loaded = false

const keyOf = (s: Song) => `${s.platform}:${s.id}`

function load() {
  if (loaded || !import.meta.client) return
  loaded = true
  try { liked.value = JSON.parse(localStorage.getItem(LIKED_KEY) || '[]') } catch { liked.value = [] }
  try { recent.value = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') } catch { recent.value = [] }
  try { playlists.value = JSON.parse(localStorage.getItem(PLAYLIST_KEY) || '[]') } catch { playlists.value = [] }
  try { downloads.value = JSON.parse(localStorage.getItem(DOWNLOAD_KEY) || '[]') } catch { downloads.value = [] }
}
function persist(key: string, val: unknown) {
  try { localStorage.setItem(key, JSON.stringify(val)) } catch { /* 配额满等忽略 */ }
}

export function useLibrary() {
  load()

  const isLiked = (s: Song) => liked.value.some((x) => keyOf(x) === keyOf(s))
  function toggleLike(s: Song) {
    const i = liked.value.findIndex((x) => keyOf(x) === keyOf(s))
    if (i >= 0) liked.value.splice(i, 1)
    else liked.value.unshift({ ...s })
    persist(LIKED_KEY, liked.value)
  }

  function pushRecent(s: Song) {
    const i = recent.value.findIndex((x) => keyOf(x) === keyOf(s))
    if (i >= 0) recent.value.splice(i, 1)
    recent.value.unshift({ ...s })
    if (recent.value.length > RECENT_MAX) recent.value.length = RECENT_MAX
    persist(RECENT_KEY, recent.value)
  }
  function clearRecent() { recent.value = []; persist(RECENT_KEY, recent.value) }

  function createPlaylist(name: string): Playlist {
    const pl: Playlist = { id: 'pl_' + (recent.value.length + playlists.value.length) + '_' + name.length + Date.now().toString(36), name, cover: '', songs: [], createdAt: Date.now() }
    playlists.value.unshift(pl)
    persist(PLAYLIST_KEY, playlists.value)
    return pl
  }
  function deletePlaylist(id: string) {
    const i = playlists.value.findIndex((p) => p.id === id)
    if (i >= 0) { playlists.value.splice(i, 1); persist(PLAYLIST_KEY, playlists.value) }
  }
  function getPlaylist(id: string) { return playlists.value.find((p) => p.id === id) || null }
  function addToPlaylist(id: string, s: Song) {
    const pl = playlists.value.find((p) => p.id === id)
    if (!pl) return
    if (pl.songs.some((x) => keyOf(x) === keyOf(s))) return
    pl.songs.push({ ...s })
    if (!pl.cover && s.cover) pl.cover = s.cover
    persist(PLAYLIST_KEY, playlists.value)
  }
  function removeFromPlaylist(id: string, s: Song) {
    const pl = playlists.value.find((p) => p.id === id)
    if (!pl) return
    const i = pl.songs.findIndex((x) => keyOf(x) === keyOf(s))
    if (i >= 0) { pl.songs.splice(i, 1); persist(PLAYLIST_KEY, playlists.value) }
  }

  function addDownload(item: DownloadItem) {
    downloads.value.unshift(item)
    persist(DOWNLOAD_KEY, downloads.value)
  }
  function removeDownload(i: number) {
    downloads.value.splice(i, 1)
    persist(DOWNLOAD_KEY, downloads.value)
  }

  return {
    liked, recent, playlists, downloads,
    isLiked, toggleLike,
    pushRecent, clearRecent,
    createPlaylist, deletePlaylist, getPlaylist, addToPlaylist, removeFromPlaylist,
    addDownload, removeDownload,
  }
}
