// server/api/album.get.ts  ?id=<albummid>
import { albumDetail } from '../utils/platforms'

export default defineEventHandler(async (event) => {
  const id = String(getQuery(event).id || '').trim()
  if (!id) return { album: null }
  try {
    const album = await albumDetail(id)
    return { album }
  } catch {
    return { album: null }
  }
})
