import crypto from 'crypto'

export interface ISetupTokenStore {
  setToken(token: string): void
  verifyToken(token: string): boolean
  clearToken(): void
  hasToken(): boolean
}

export class InMemorySetupTokenStore implements ISetupTokenStore {
  private tokenHash: Buffer | null = null

  public setToken(token: string): void {
    this.tokenHash = crypto.createHash('sha256').update(token).digest()
  }

  public verifyToken(token: string): boolean {
    if (!this.tokenHash) {
      return false
    }
    const candidateHash = crypto.createHash('sha256').update(token).digest()
    return crypto.timingSafeEqual(this.tokenHash, candidateHash)
  }

  public clearToken(): void {
    this.tokenHash = null
  }

  public hasToken(): boolean {
    return this.tokenHash !== null
  }
}

export const setupTokenStore = new InMemorySetupTokenStore()
