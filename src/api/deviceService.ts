import { db, storage } from './firebase'
import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  limit,
} from 'firebase/firestore'
import { onSnapshot, Query } from 'firebase/firestore'
import type { QuerySnapshot, DocumentData, QueryDocumentSnapshot, FirestoreError } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import type { Device } from '../Types'

const col = collection(db, 'devices')
import { withRetry } from './retry'

export async function listDevices(params?: {
  departmentId?: string
  status?: Device['status']
}): Promise<Device[]> {
  try {
    const q = buildDeviceQuery(params)
    const snap = await withRetry(() => getDocs(q))
    return snap.docs.map((d) => toDevice(d.id, d.data() as any))
  } catch (err) {
    console.error('Failed to fetch devices from Firestore. Check Firebase config and network.', err)
    return []
  }
}

export async function getDevice(id: string): Promise<Device | null> {
  try {
    const snap = await getDoc(doc(col, id))
    if (!snap.exists()) return null
    return toDevice(snap.id, snap.data() as any)
  } catch (err) {
    console.error('Failed to get device', err)
    return null
  }
}

export async function findDeviceByCode(deviceCode: string, departmentId?: string): Promise<Device | null> {
  try {
    const qs = [] as any[]
    qs.push(where('deviceCode', '==', deviceCode))
    if (departmentId) qs.push(where('departmentId', '==', departmentId))
    const q = query(col, ...qs, limit(1))
    const snap = await withRetry(() => getDocs(q))
    if (snap.empty) return null
    const d = snap.docs[0]
    return toDevice(d.id, d.data() as any)
  } catch (err) {
    console.error('Failed to find device by code', err)
    return null
  }
}

export async function createDevice(input: Omit<Device, 'id' | 'createdAt' | 'updatedAt'> & { files?: File[] }): Promise<string> {
  try {
    const attachments = input.files?.length ? await uploadFiles(input.files) : []
    const now = Timestamp.now().toDate()
    const { files, ...rest } = input as any
    const cleaned: any = {}
    Object.keys(rest).forEach((k) => { if (rest[k] !== undefined) cleaned[k] = rest[k] })
    const sanitized = sanitizeDates(cleaned)
    const refDoc = await addDoc(col, { ...sanitized, attachments, createdAt: now, updatedAt: now })
    return refDoc.id
  } catch (err) {
    console.error('Failed to create device', err)
    throw err
  }
}

export async function updateDevice(id: string, patch: Partial<Device> & { newFiles?: File[] }) {
  try {
    const additional = patch.newFiles?.length ? await uploadFiles(patch.newFiles) : []
    const { newFiles, attachments, ...rest } = patch as any
    const cleaned: any = {}
    Object.keys(rest).forEach((k) => { if (rest[k] !== undefined) cleaned[k] = rest[k] })
    const sanitized = sanitizeDates(cleaned)
    const toUpdate = { ...sanitized, attachments: additional.length ? additional : attachments, updatedAt: Timestamp.now().toDate() }
    await updateDoc(doc(col, id), toUpdate)
  } catch (err) {
    console.error('Failed to update device', err)
    throw err
  }
}

export async function removeDevice(id: string) {
  try {
    await deleteDoc(doc(col, id))
  } catch (err) {
    console.error('Failed to remove device', err)
    throw err
  }
}

async function uploadFiles(files: File[]) {
  try {
    const out: { name: string; url: string }[] = []
    for (const file of files) {
      const r = ref(storage, `attachments/${Date.now()}-${file.name}`)
      await uploadBytes(r, file)
      const url = await getDownloadURL(r)
      out.push({ name: file.name, url })
    }
    return out
  } catch (err) {
    console.error('Failed to upload files to Firebase Storage', err)
    return []
  }
}

function sanitizeDates(obj: any) {
  const out = { ...obj }
  const dateKeys = ['ppm', 'nextPpm', 'purchaseDate', 'warrantyEnd', 'createdAt', 'updatedAt']
  for (const k of dateKeys) {
    if (!(k in out)) continue
    const v = out[k]
    if (v === undefined || v === null || v === '') {
      delete out[k]
      continue
    }
    let d: Date | null = null
    if (v instanceof Date) d = v
    else if (typeof v === 'object' && v && typeof v.toDate === 'function') d = v.toDate()
    else d = new Date(v)
    if (!d || Number.isNaN(d.getTime())) {
      delete out[k]
    } else {
      out[k] = d
    }
  }
  return out
}


export function watchDevices(
  params: { departmentId?: string; status?: Device['status'] } | undefined,
  cb: (devices: Device[]) => void
) {
  try {
    const q = buildDeviceQuery(params)
    let cleanup = () => {}
    const unsub = onSnapshot(q as any, (snap: QuerySnapshot<DocumentData>) => {
      const items = snap.docs.map((d: QueryDocumentSnapshot<DocumentData>) => toDevice(d.id, d.data() as any))
      cb(items)
    }, (error: FirestoreError) => {
      console.error('Realtime devices subscription failed. Falling back to polling. Check Firebase config and network.', error)
      // try extract index url
      try {
        const m = String(error?.message || error)
        const urlMatch = m.match(/https?:\/\/[^\s)]+/)
        if (urlMatch) {
          console.error('Firestore index required. Create it here:', urlMatch[0])
        }
      } catch (e) { /* ignore */ }
      // start polling fallback
      let mounted = true
      const poll = async () => {
        try {
          const rows = await listDevices(params)
          if (mounted) cb(rows)
        } catch (e) {
          // ignore polling errors
        }
      }
      poll()
      const id = window.setInterval(poll, 5000)
      cleanup = () => { try { unsub() } catch {} ; mounted = false; clearInterval(id) }
    })
    // default cleanup before error callback replaces it
    cleanup = () => { try { unsub() } catch {} }
    return () => cleanup()
  } catch (err) {
    console.error('Failed to start realtime devices listener', err)
    // fallback to polling only
    let mounted = true
    const poll = async () => {
      try {
        const rows = await listDevices(params)
        if (mounted) cb(rows)
      } catch (e) {}
    }
    poll()
    const id = window.setInterval(poll, 5000)
    return () => { mounted = false; clearInterval(id) }
  }
}

function buildDeviceQuery(params?: { departmentId?: string; status?: Device['status'] }): Query {
  const qs = [] as any[]
  if (params?.departmentId) qs.push(where('departmentId', '==', params.departmentId))
  if (params?.status) qs.push(where('status', '==', params.status))
  return qs.length ? query(col, ...qs, orderBy('createdAt', 'desc')) : query(col, orderBy('createdAt', 'desc'))
}

function toDevice(id: string, data: any): Device {
  return {
    id,
    name: data.name,
    deviceCode: data.deviceCode,
    departmentId: data.departmentId,
    location: data.location,
    vendor: data.vendor,
    model: data.model,
    serialNumber: data.serialNumber,
    ppm: data.ppm ? (typeof data.ppm === 'object' && typeof data.ppm.toDate === 'function' ? data.ppm.toDate() : new Date(data.ppm)) : undefined,
    nextPpm: data.nextPpm ? (typeof data.nextPpm === 'object' && typeof data.nextPpm.toDate === 'function' ? data.nextPpm.toDate() : new Date(data.nextPpm)) : undefined,
    purchaseDate: data.purchaseDate ? (typeof data.purchaseDate === 'object' && typeof data.purchaseDate.toDate === 'function' ? data.purchaseDate.toDate() : new Date(data.purchaseDate)) : undefined,
    warrantyEnd: data.warrantyEnd ? (typeof data.warrantyEnd === 'object' && typeof data.warrantyEnd.toDate === 'function' ? data.warrantyEnd.toDate() : new Date(data.warrantyEnd)) : undefined,
    status: data.status,
    attachments: data.attachments,
    createdBy: data.createdBy,
    createdAt: data.createdAt ? (typeof data.createdAt === 'object' && typeof data.createdAt.toDate === 'function' ? data.createdAt.toDate() : new Date(data.createdAt)) : new Date(),
    updatedAt: data.updatedAt ? (typeof data.updatedAt === 'object' && typeof data.updatedAt.toDate === 'function' ? data.updatedAt.toDate() : new Date(data.updatedAt)) : new Date(),
  }
}
