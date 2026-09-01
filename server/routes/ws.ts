// server/routes/ws.ts
// WebSocket 端点 /ws —— 遥控端连这里。
import { addPeer, removePeer, handleClientMessage } from '../utils/smtcBus'

export default defineWebSocketHandler({
  open(peer) {
    addPeer(peer)
  },
  message(peer, message) {
    handleClientMessage(message.text())
  },
  close(peer) {
    removePeer(peer)
  },
  error(peer) {
    removePeer(peer)
  },
})
