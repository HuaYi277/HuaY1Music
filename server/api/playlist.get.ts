// server/api/playlist.get.ts  ?id=<disstid>
import { playlistDetail } from '../utils/platforms'

export default defineEventHandler(async (event) => {
  const id = String(getQuery(event).id || '').trim()
  if (!id) return { playlist: null }
  try {
    const playlist = await playlistDetail(id)
    return { playlist }
  } catch {
    return { playlist: null }
  }
})
