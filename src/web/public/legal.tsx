type Section = { heading: string; paragraphs: string[] }
type LegalDocument = { title: string; updated: string; intro: string; sections: Section[] }

const contactEmail = 'kingexam451@gmail.com'
const updated = '13 December 2026'

export const legalPages = {
  '/privacy': {
    title: 'Privacy Policy',
    updated,
    intro: 'This policy explains what information Exam King Hub collects when you use this website, how we use it, and the choices you have.',
    sections: [
      { heading: 'Information we collect', paragraphs: [
        'Account details: your name, email address and, if you sign in with Google, your Google profile picture. If you create a password, it is stored only in hashed form.',
        'Order details: the examination service, plan and subjects you choose, the amount, your payment reference and the status of your order.',
        'Technical details: session cookies that keep you signed in, and your IP address and browser information, which are recorded with your sign-in session.',
        'We do not collect or store your card or bank details. Payments are handled by Paystack.',
      ] },
      { heading: 'How we use your information', paragraphs: [
        'To create and secure your account, process your orders, confirm payments, send you access to the services you purchase, respond to your enquiries, and prevent fraud or misuse of the site.',
        'We do not sell your personal information or use it for third-party advertising.',
      ] },
      { heading: 'Who we share it with', paragraphs: [
        'Paystack, to process your payment. Paystack handles your payment details under its own privacy policy.',
        'Google, if you choose to sign in with your Google account.',
        'Our hosting, database and email providers, who store or deliver information on our behalf.',
        'Authorities, where the law requires us to.',
      ] },
      { heading: 'Cookies', paragraphs: [
        'We use cookies that are needed to keep you signed in and to complete checkout. We do not use advertising cookies.',
      ] },
      { heading: 'How long we keep it', paragraphs: [
        'We keep account information while your account is active, and order and payment records for as long as we need them for accounting, legal and dispute purposes.',
      ] },
      { heading: 'Your rights', paragraphs: [
        `You can ask to see, correct or delete your personal information, or object to how we use it, by emailing ${contactEmail}. We may need to keep some records where the law requires it. You also have rights under applicable data protection law, including the Nigeria Data Protection Act 2023.`,
      ] },
      { heading: 'Security', paragraphs: [
        'We use reasonable measures to protect your information, including encrypted connections. No online service can be completely secure.',
      ] },
      { heading: 'Changes to this policy', paragraphs: [
        'We may update this policy from time to time. The date at the top shows when it last changed.',
      ] },
    ],
  },
  '/terms': {
    title: 'Terms of Service',
    updated,
    intro: 'These terms apply when you use the Exam King Hub website and buy any of its services. By using the site, you agree to them.',
    sections: [
      { heading: 'What we offer', paragraphs: [
        'Exam King Hub offers paid examination support for WAEC, NECO and JAMB candidates, along with general study guidance and information. After you pay, you receive access to the support for the service and subjects you chose, for example an invitation to a support group.',
        'Exam King Hub is independent. We are not affiliated with or endorsed by WAEC, NECO, JAMB or any other examination body. Always confirm dates, rules and registration details with the official examination body.',
      ] },
      { heading: 'Your account', paragraphs: [
        'You must give accurate information and keep your sign-in details secure. You are responsible for activity on your account.',
      ] },
      { heading: 'Orders and payment', paragraphs: [
        'Prices are shown in Nigerian Naira at checkout. Payments are processed by Paystack. An order is confirmed only once the payment has succeeded.',
        'Access is sent to the email address on your order and is also available from your account.',
      ] },
      { heading: 'Refunds', paragraphs: [
        `Because access is delivered digitally once payment succeeds, payments are generally non-refundable. If you were charged but did not receive access, or were charged twice, email ${contactEmail} with your payment reference and we will put it right.`,
      ] },
      { heading: 'Acceptable use', paragraphs: [
        'Do not share or resell your access, misuse the site, try to get around payments or security, or use our services for anything unlawful, including examination malpractice. We may suspend or remove access for anyone who does.',
      ] },
      { heading: 'No guarantee of results', paragraphs: [
        'Our support is meant to help you prepare. We cannot guarantee any examination result.',
      ] },
      { heading: 'Limitation of liability', paragraphs: [
        'The site and services are provided as they are. To the extent the law allows, we are not liable for indirect losses, and our total liability for any order is limited to the amount you paid for it.',
      ] },
      { heading: 'Changes', paragraphs: [
        'We may update these terms or change our services and prices. Changes apply from the date shown at the top and do not affect orders already paid for.',
      ] },
      { heading: 'Governing law', paragraphs: [
        'These terms are governed by the laws of the Federal Republic of Nigeria.',
      ] },
    ],
  },
} satisfies Record<string, LegalDocument>

export function LegalPage({ title, updated, intro, sections }: LegalDocument) {
  return <section class="wrap page reading">
    <h1>{title}</h1>
    <p><em>Last updated: {updated}</em></p>
    <p>{intro}</p>
    {sections.map(({ heading, paragraphs }) => <>
      <h2>{heading}</h2>
      {paragraphs.map(text => <p>{text}</p>)}
    </>)}
    <h2>Contact</h2>
    <p>Questions? Email <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.</p>
  </section>
}
