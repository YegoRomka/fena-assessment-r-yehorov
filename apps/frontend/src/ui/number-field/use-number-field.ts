export function useNumberField(maxValue: number) {
  return { maxLength: String(Math.trunc(maxValue)).length };
}
