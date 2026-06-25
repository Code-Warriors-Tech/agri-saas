export function looksLikeJsonParseError(message: string) {
  return /unexpected token|is not valid json|json\.parse/i.test(message);
}

export function looksLikeInternalError(message: string) {
  return /prisma|invocation|database|connect|ECONNREFUSED|P1001|P1012|P2021/i.test(message);
}
