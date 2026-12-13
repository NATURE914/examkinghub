const naira = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })

export function formatKobo(amount: number) {
  return naira.format(amount / 100)
}
