const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
const MAX_MS = 10_000;

export const canRecord = () =>
  typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

export interface ActiveRecording {
  stop: () => void;
  result: Promise<{ data: ArrayBuffer; mime: string }>;
}

export async function startRecording(): Promise<ActiveRecording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => stream.getTracks().forEach((t) => t.stop());
  try {
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => chunks.push(e.data);
    const result = new Promise<{ data: ArrayBuffer; mime: string }>((resolve, reject) => {
      recorder.onstop = () => {
        release();
        const blob = new Blob(chunks, { type: recorder.mimeType });
        blob.arrayBuffer().then((data) => resolve({ data, mime: blob.type }), reject);
      };
    });
    const stop = () => {
      if (recorder.state !== 'inactive') recorder.stop();
    };
    recorder.start();
    setTimeout(stop, MAX_MS);
    return { stop, result };
  } catch (error) {
    release();
    throw error;
  }
}

/**
 * タップの中で呼んで再生権を確保し、あとで鳴らす（iOSは非同期の後の再生を拒むため）。
 */
export function preparePlayer(data: ArrayBuffer, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const audio = new Audio(url);
  audio.muted = true;
  audio.play().then(
    // 解決が本番の再生より後になることがある。その場合は止めない。
    () => {
      if (audio.muted) audio.pause();
    },
    () => {},
  );
  return async () => {
    audio.muted = false;
    audio.currentTime = 0;
    audio.onended = () => URL.revokeObjectURL(url);
    await audio.play();
  };
}
