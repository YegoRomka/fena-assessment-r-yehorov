export function useTextField(errorMessage: string | null | undefined) {
  return {
    isInvalid: errorMessage ? true : undefined,
    error: errorMessage ?? undefined,
  };
}
