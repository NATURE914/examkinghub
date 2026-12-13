import { db } from '../lib/db.js'
import { createInviteMailer } from './invite-email.js'
import { sendNextInvite } from './invite-delivery.js'

const send = createInviteMailer()
let stopping = false
process.on('SIGINT', () => { stopping = true })
process.on('SIGTERM', () => { stopping = true })

try {
  while (!stopping) {
    try {
      if (!await sendNextInvite(send)) await Bun.sleep(3_000)
    } catch {
      console.error('Invite email worker could not process the queue')
      await Bun.sleep(5_000)
    }
  }
} finally {
  await db.$disconnect()
}
