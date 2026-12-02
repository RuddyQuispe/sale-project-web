import { User } from './user';

/** RFC 6749 token response of login and refresh; the refresh token travels only in an HttpOnly cookie. */
export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}
