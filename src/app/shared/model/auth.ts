export interface AuthResponse {
    username : string;
    token: string;
    message: string;
}
export interface TokenPayload {
  sub: string;
  iat: number;
  exp: number;
}