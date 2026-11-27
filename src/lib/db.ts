import { createStore, get, set, del, values } from 'idb-keyval'
import type { TrackRecord } from '../types'

const trackStore = createStore('abloop-tracks', 'tracks')
const audioStore = createStore('abloop-audio', 'audio')

export const getTrack = (fp: string) => get<TrackRecord>(fp, trackStore)
export const putTrack = (rec: TrackRecord) => set(rec.fingerprint, JSON.parse(JSON.stringify(rec)), trackStore)
export const allTracks = async () =>
  ((await values<TrackRecord>(trackStore)) ?? []).sort((a, b) => b.updatedAt - a.updatedAt)

export const getAudio = (fp: string) => get<Blob>(fp, audioStore)
export const putAudio = (fp: string, blob: Blob) => set(fp, blob, audioStore)

export async function deleteTrack(fp: string) {
  await del(fp, trackStore)
  await del(fp, audioStore)
}

export async function storageEstimate() {
  try {
    return await navigator.storage?.estimate?.()
  } catch {
    return undefined
  }
}
