// server/api/artist.get.ts  ?name=<歌手名>
import { singerSongs } from '../utils/platforms'

export default defineEventHandler(async (event) => {
  const name = String(getQuery(event).name || '').trim()
  if (!name) return { songs: [] }
  try {
    const songs = await singerSongs(name, 40)
    return { name, songs }
  } catch {
    return { name, songs: [] }
  }
})
