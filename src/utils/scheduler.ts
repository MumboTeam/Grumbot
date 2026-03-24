import { logger } from "./logger.js";
export class PollingScheduler<T> {
  private activeTimers = new Map<
    string | number,
    { timeout: NodeJS.Timeout; expiration: number }
  >();

  constructor(
    private pollIntervalMs: number,
    private fetchItems: () => Promise<T[]>,
    private getId: (item: T) => string | number,
    private getExpiration: (item: T) => Date,
    private executeItem: (item: T) => Promise<void> | void,
  ) {}

  public init() {
    this.poll();
    setInterval(() => this.poll(), this.pollIntervalMs);
  }

  private async poll() {
    try {
      const items = await this.fetchItems();
      for (const item of items) {
        this.schedule(item);
      }
    } catch (error) {
      logger.error("Error polling items:", { error });
    }
  }

  public schedule(item: T) {
    const id = this.getId(item);
    const expiration = this.getExpiration(item).getTime();

    // Is it schedulted
    const existing = this.activeTimers.get(id);
    if (existing) {
      if (existing.expiration === expiration) {
        return; // yes
      }
      // yes but the expiration changed
      clearTimeout(existing.timeout);
      this.activeTimers.delete(id);
    }

    const delay = expiration - Date.now();

    // Only schedule if it's within the poll interval
    if (delay <= this.pollIntervalMs) {
      if (delay <= 0) {
        this.execute(id, item);
      } else {
        const timeout = setTimeout(() => {
          this.execute(id, item);
        }, delay);
        this.activeTimers.set(id, { timeout, expiration });
      }
    }
  }

  public cancel(id: string | number) {
    const existing = this.activeTimers.get(id);
    if (existing) {
      clearTimeout(existing.timeout);
      this.activeTimers.delete(id);
    }
  }

  private async execute(id: string | number, item: T) {
    this.activeTimers.delete(id);
    try {
      await this.executeItem(item);
    } catch (e) {
      logger.error(`Failed to execute item ${id}:`, e);
    }
  }
}

export function scheduleRecurringJob(
  name: string,
  intervalMs: number,
  job: () => Promise<void> | void,
) {
  const run = async () => {
    try {
      await job();
    } catch (error) {
      logger.error(`Error in recurring job '${name}':`, { error });
    }
  };

  run();
  setInterval(run, intervalMs);
}
