export const unavailable = 'CityFix is unavailable. Please try again later.'

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : unavailable
}
