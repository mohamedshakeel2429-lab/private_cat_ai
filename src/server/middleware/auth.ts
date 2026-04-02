import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "cyber_secret_key_2024";

export interface UserPayload {
  username: string;
  color: string;
}

export function generateToken(payload: UserPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

export function verifyToken(token: string): UserPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as UserPayload;
  } catch (error) {
    return null;
  }
}
