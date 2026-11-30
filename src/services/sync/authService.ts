import { UserManager } from 'oidc-client-ts'
import { AWS_CFG } from './config'

const redirect = window.location.origin + '/'

export const userManager = new UserManager({
  authority: 'https://cognito-idp.' + AWS_CFG.region + '.amazonaws.com/' + AWS_CFG.userPoolId,
  client_id: AWS_CFG.clientId,
  redirect_uri: redirect,
  response_type: 'code',
  scope: 'openid email',
})

export function signIn() {
  return userManager.signinRedirect()
}

export async function signOut() {
  await userManager.removeUser()
  window.location.href = AWS_CFG.domain + '/logout?client_id=' + AWS_CFG.clientId + '&logout_uri=' + encodeURIComponent(redirect)
}

export async function getUser() {
  const u = await userManager.getUser()
  return u && !u.expired ? u : null
}

export async function handleCallback() {
  const p = new URLSearchParams(window.location.search)
  if (!p.has('code') || !p.has('state')) return
  try {
    await userManager.signinCallback()
  } catch {
    /* ignore a failed or repeated callback */
  }
  window.history.replaceState({}, '', '/')
}
