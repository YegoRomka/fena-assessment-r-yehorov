export interface HealthEntry {
  checkedAt: number;
  check: Promise<boolean>;
}
