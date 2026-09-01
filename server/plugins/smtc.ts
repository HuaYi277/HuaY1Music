// server/plugins/smtc.ts
// 服务启动时拉起 SMTC 监视进程。
import { startSmtc } from '../utils/smtcBus'

export default defineNitroPlugin(() => {
  startSmtc()
})
