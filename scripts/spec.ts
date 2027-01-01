import {closeSync, openSync, readSync} from 'node:fs';

export type Probe = {
  streams: {codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string; pix_fmt?: string; color_space?: string}[];
  format: {duration: string};
};

/** What Reels, TikTok and Facebook all accept without converting. Returns the problems found. */
export const checkSpec = (probe: Probe, want: {width: number; height: number; fps: number; seconds: number}): string[] => {
  const v = probe.streams.find((s) => s.codec_type === 'video');
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  if (!v) return ['no video stream'];
  const [n = 0, d = 1] = (v.r_frame_rate ?? '').split('/').map(Number);
  const problems: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(message);
  };
  check(v.codec_name === 'h264', `video codec is ${v.codec_name}, expected h264`);
  check(v.width === want.width && v.height === want.height, `size is ${v.width}x${v.height}, expected ${want.width}x${want.height}`);
  check(n / d === want.fps, `frame rate is ${v.r_frame_rate}, expected ${want.fps}`);
  check(v.pix_fmt === 'yuv420p', `pixel format is ${v.pix_fmt}, expected yuv420p`);
  check(a?.codec_name === 'aac', `audio codec is ${a?.codec_name ?? 'missing'}, expected aac`);
  check(Math.abs(Number(probe.format.duration) - want.seconds) < 0.15, `length is ${probe.format.duration}s, expected ${want.seconds}s`);
  return problems;
};

/** Whether an MP4 keeps its index at the front, so phones can play it before it has fully arrived. */
export const startsFast = (file: string): boolean => {
  const fd = openSync(file, 'r');
  try {
    const head = Buffer.alloc(16);
    for (let at = 0; readSync(fd, head, 0, 16, at) >= 8; ) {
      const type = head.toString('latin1', 4, 8);
      if (type === 'moov') return true;
      if (type === 'mdat') return false;
      const size = head.readUInt32BE(0);
      at += size === 1 ? Number(head.readBigUInt64BE(8)) : size;
      if (size === 0) return false;
    }
    return false;
  } finally {
    closeSync(fd);
  }
};
