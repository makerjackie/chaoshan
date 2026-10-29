/** 录一段: record a few seconds of the game — the finished frames and the game's own sound —
 * as a short video to post (抖音, 视频号). Frames are copied right after each render into a
 * 2D canvas with a small name stamp, and that canvas is recorded with MediaRecorder. MP4 where
 * the browser can (Safari, newer Chrome), else WebM. */

export interface ClipResult { blob: Blob; extension: 'mp4' | 'webm' }

export interface ClipRecorder {
  /** Copy the frame just rendered (call right after rendering, in the same task). */
  frame(source: HTMLCanvasElement): void;
  /** Seconds recorded so far. */
  readonly seconds: number;
  stop(): Promise<ClipResult | null>;
}

// H.264 with AAC first: the clip goes to phone galleries and video apps that may not take Opus in MP4
const TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

export function canRecordClips(): boolean {
  return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined'
    && typeof HTMLCanvasElement.prototype.captureStream === 'function' && TYPES.some(t => MediaRecorder.isTypeSupported(t));
}

export function startClip(o: { width: number; height: number; audio: MediaStream | null; stamp: string; fps?: number }): ClipRecorder | null {
  if (!canRecordClips()) return null;
  const type = TYPES.find(t => MediaRecorder.isTypeSupported(t))!;
  // keep the video small enough to post: the long edge at most 1280
  const scale = Math.min(1, 1280 / Math.max(o.width, o.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(o.width * scale / 2) * 2;
  canvas.height = Math.round(o.height * scale / 2) * 2;
  const c = canvas.getContext('2d')!;
  const stream = canvas.captureStream(o.fps ?? 30);
  for (const track of o.audio?.getAudioTracks() ?? []) stream.addTrack(track);
  let recorder: MediaRecorder;
  try { recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5_000_000 }); }
  catch { return null; }
  const chunks: Blob[] = [];
  recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
  const started = performance.now();
  recorder.start(500);
  const stampSize = Math.round(canvas.height * 0.022);
  return {
    frame(source) {
      c.drawImage(source, 0, 0, canvas.width, canvas.height);
      // the name stamp, bottom right, like a watermark on a phone video
      c.font = `700 ${stampSize}px 'Kaiti SC', 'STKaiti', 'KaiTi', serif`;
      c.textAlign = 'right'; c.textBaseline = 'alphabetic';
      c.lineWidth = Math.max(2, stampSize * 0.18); c.strokeStyle = 'rgba(31, 19, 14, .6)';
      c.strokeText(o.stamp, canvas.width - stampSize, canvas.height - stampSize);
      c.fillStyle = 'rgba(243, 217, 140, .95)';
      c.fillText(o.stamp, canvas.width - stampSize, canvas.height - stampSize);
    },
    get seconds() { return (performance.now() - started) / 1000; },
    stop() {
      return new Promise(resolve => {
        if (recorder.state === 'inactive') { resolve(null); return; }
        recorder.onstop = () => {
          stream.getVideoTracks().forEach(track => track.stop());
          resolve(chunks.length ? { blob: new Blob(chunks, { type: type.split(';')[0] }), extension: type.startsWith('video/mp4') ? 'mp4' : 'webm' } : null);
        };
        recorder.stop();
      });
    },
  };
}
