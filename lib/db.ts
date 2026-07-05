export interface User { id: string; email: string; passwordHash: string; name: string }

export async function findUserByEmail(): Promise<User | null> {
  return null
}

export async function createUser(): Promise<User> {
  throw new Error("Use backend API via actions/auth.ts")
}
