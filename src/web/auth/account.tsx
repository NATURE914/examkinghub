import { Layout } from '../layout.js'

export function AccountPage({ signup, next, message, google }: {
  signup: boolean; next: string; message?: string; google: boolean
}) {
  const title = signup ? 'Create your account' : 'Sign in'
  const other = signup ? '/sign-in' : '/sign-up'
  return <Layout title={title}><section class="wrap page checkout-page" hx-history="false">
    <div class="checkout-panel">
      <h1>{title}</h1>
      {message && <p class="form-message" role="alert">{message}</p>}
      <form method="post" action={signup ? '/sign-up' : '/sign-in'} class="account-form">
        <input type="hidden" name="next" value={next} />
        {signup && <label>Name<input name="name" autocomplete="name" maxlength={100} required /></label>}
        <label>Email<input name="email" type="email" autocomplete="email" maxlength={254} required /></label>
        <label>Password<input name="password" type="password" autocomplete={signup ? 'new-password' : 'current-password'} required /></label>
        <button class="button full-button">{signup ? 'Create account' : 'Sign in'}</button>
      </form>
      {google && <form method="post" action="/sign-in/google" class="google-form">
        <input type="hidden" name="next" value={next} />
        <button class="button button-secondary full-button">Continue with Google</button>
      </form>}
      <p class="checkout-subtitle"><a href={other + '?next=' + encodeURIComponent(next)}>{signup ? 'Already have an account? Sign in' : 'New to Exam King? Create an account'}</a></p>
    </div>
  </section></Layout>
}
