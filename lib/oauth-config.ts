const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

export const hasGoogleOAuth = Boolean(googleClientId && googleClientSecret);

export function getGoogleOAuthCredentials() {
  if (!hasGoogleOAuth) {
    return null;
  }

  return {
    clientId: googleClientId!,
    clientSecret: googleClientSecret!,
  };
}
