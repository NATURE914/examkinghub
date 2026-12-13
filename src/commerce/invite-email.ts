import nodemailer from 'nodemailer'

export function createInviteMailer() {
  const { GMAIL_SENDER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = process.env
  if (!GMAIL_SENDER || !GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
    throw new Error('Gmail sender configuration is incomplete')
  }
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2', user: GMAIL_SENDER, clientId: GMAIL_CLIENT_ID,
      clientSecret: GMAIL_CLIENT_SECRET, refreshToken: GMAIL_REFRESH_TOKEN,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  })
  return async (order: { id: string; email: string }, serviceLabel: string, inviteUrl: string) => {
    await transport.sendMail({
      from: GMAIL_SENDER,
      to: order.email,
      subject: 'Your Exam King WhatsApp invite',
      text: `Your payment for ${serviceLabel} is confirmed.\n\nJoin your WhatsApp group: ${inviteUrl}`,
      messageId: `<examking-order-${order.id}@${GMAIL_SENDER.split('@')[1]}>`,
    })
  }
}
