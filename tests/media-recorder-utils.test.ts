import { afterEach, describe, expect, test } from 'bun:test'
import {
  createSafeAudioBlob,
  getAudioExtension,
  getSupportedAudioMimeType,
  isMediaRecorderSupported,
} from '../src/lib/media-recorder-utils'

const originalMediaRecorder = (globalThis as { MediaRecorder?: unknown }).MediaRecorder
const originalWindow = (globalThis as { window?: unknown }).window
const originalNavigator = (globalThis as { navigator?: unknown }).navigator

afterEach(() => {
  if (originalMediaRecorder === undefined) {
    delete (globalThis as { MediaRecorder?: unknown }).MediaRecorder
  } else {
    ;(globalThis as { MediaRecorder?: unknown }).MediaRecorder = originalMediaRecorder
  }
  if (originalWindow === undefined) {
    delete (globalThis as { window?: unknown }).window
  } else {
    ;(globalThis as { window?: unknown }).window = originalWindow
  }
  if (originalNavigator === undefined) {
    delete (globalThis as { navigator?: unknown }).navigator
  } else {
    ;(globalThis as { navigator?: unknown }).navigator = originalNavigator
  }
})

describe('media-recorder-utils', () => {
  test('isMediaRecorderSupported returns false safely in SSR/node environment', () => {
    delete (globalThis as { window?: unknown }).window
    delete (globalThis as { MediaRecorder?: unknown }).MediaRecorder
    expect(isMediaRecorderSupported()).toBe(false)
    expect(getSupportedAudioMimeType()).toBe('')
  })

  test('prefers audio/webm;codecs=opus when supported (Android Chrome / Desktop)', () => {
    ;(globalThis as { MediaRecorder?: unknown }).MediaRecorder = {
      isTypeSupported: (mime: string) => mime === 'audio/webm;codecs=opus' || mime === 'audio/webm',
    }
    expect(getSupportedAudioMimeType()).toBe('audio/webm;codecs=opus')
  })

  test('falls back to audio/mp4 on simulated iOS Safari where webm is unsupported', () => {
    ;(globalThis as { MediaRecorder?: unknown }).MediaRecorder = {
      isTypeSupported: (mime: string) => mime === 'audio/mp4',
    }
    expect(getSupportedAudioMimeType()).toBe('audio/mp4')

    const { blob, mimeType, extension } = createSafeAudioBlob([new Uint8Array([1, 2, 3])])
    expect(mimeType).toBe('audio/mp4')
    expect(extension).toBe('m4a')
    expect(blob.type).toBe('audio/mp4')
    expect(blob.size).toBe(3)
  })

  test('getAudioExtension maps MIME types accurately', () => {
    expect(getAudioExtension('audio/webm;codecs=opus')).toBe('webm')
    expect(getAudioExtension('audio/mp4;codecs=mp4a.40.2')).toBe('m4a')
    expect(getAudioExtension('audio/mp4')).toBe('m4a')
    expect(getAudioExtension('audio/aac')).toBe('m4a')
    expect(getAudioExtension('audio/ogg;codecs=opus')).toBe('ogg')
    expect(getAudioExtension('audio/wav')).toBe('wav')
    expect(getAudioExtension('')).toBe('webm')
  })

  test('createSafeAudioBlob honors explicit preferredMime over auto-detect', () => {
    ;(globalThis as { MediaRecorder?: unknown }).MediaRecorder = {
      isTypeSupported: () => true,
    }
    const { blob, mimeType, extension } = createSafeAudioBlob([new Uint8Array([9, 8])], 'audio/mp4;codecs=mp4a.40.2')
    expect(mimeType).toBe('audio/mp4;codecs=mp4a.40.2')
    expect(extension).toBe('m4a')
    expect(blob.size).toBe(2)
  })

  test('isMediaRecorderSupported returns true when window, getUserMedia, and MediaRecorder exist', () => {
    ;(globalThis as { window?: unknown }).window = {}
    ;(globalThis as { navigator?: unknown }).navigator = {
      mediaDevices: { getUserMedia: async () => ({}) },
    }
    ;(globalThis as { MediaRecorder?: unknown }).MediaRecorder = function MockMediaRecorder() {}
    expect(isMediaRecorderSupported()).toBe(true)
  })
})
