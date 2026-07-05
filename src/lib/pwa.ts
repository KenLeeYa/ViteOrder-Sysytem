export function shouldShowInstallPrompt(input: { dismissed: boolean; standalone: boolean; mobileLike: boolean }) {
  return input.mobileLike && !input.dismissed && !input.standalone;
}

export function isIosSafariLike(userAgent: string) {
  return /iphone|ipad|ipod/i.test(userAgent) && /safari/i.test(userAgent) && !/crios|fxios|edgios/i.test(userAgent);
}
