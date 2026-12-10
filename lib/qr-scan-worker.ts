import jsQR from 'jsqr';
type Frame = { rgba: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };
const scope = self as unknown as {onmessage: ((e: MessageEvent<Frame>) => void) | null; postMessage: (r: {text?: string; failed?: true}) => void};
scope.onmessage = ({data}) => {
  try {
    const result = jsQR(data.rgba, data.width, data.height, {inversionAttempts: 'attemptBoth'});
    scope.postMessage({text: result?.data});
  } catch {
    scope.postMessage({failed: true});
  }
};
