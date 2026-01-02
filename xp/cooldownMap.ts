export default class CooldownMap {
  private map: Map<string, number>;
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.map = new Map();
    this.cleanupInterval = setInterval(() => this.cleanup(), 60 * 60 * 1000);
  }

  onCooldown(userId: string): boolean {
    const expires = this.map.get(userId);
    return !!(expires && expires > Date.now());
  }

  remaining(userId: string): number {
    const expires = this.map.get(userId) || 0;
    return Math.max(0, expires - Date.now());
  }

  set(userId: string, duration: number) {
    this.map.set(userId, Date.now() + duration);
  }

  cleanup() {
    const now = Date.now();
    for (const [userId, expires] of this.map) {
      if (expires <= now) this.map.delete(userId);
    }
  }
}
