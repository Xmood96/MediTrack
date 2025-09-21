import { addDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "../api/firebase"; // غيّر المسار حسب مشروعك

// النوع المدخل (من ملف JSON)
interface DeviceInput {
  deviceCode?: string;
  name: string;
  departmentId: string;
  location?: string | null;
  vendor?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  ppm?: string;      // تاريخ ppm في JSON
  nextPpm?: string;  // تاريخ nextPpm في JSON
  purchaseDate?: string;
  warrantyEnd?: string;
  status?: 'active' | 'out_of_service' | 'retired';
  attachments?: {name: string; url: string;}[];
  createdBy?: string;
}

export async function uploadDevices(devices: DeviceInput[]) {
  for (const d of devices) {
    await addDoc(collection(db, "devices"), {
      deviceCode: d.deviceCode ?? "",
      name: d.name?? "",
      departmentId: d.departmentId,
      location: d.location ?? "",
      vendor: d.vendor ?? " ",
      model: d.model ?? "",
      serialNumber: d.serialNumber ?? "",
      // نحول التواريخ في JSON إلى Timestamp، ولو فاضية نتركها null
      ppm: d.ppm ? Timestamp.fromDate(new Date(d.ppm)) : null,
      nextPpm: d.nextPpm ? Timestamp.fromDate(new Date(d.nextPpm)) : null,
      purchaseDate: d.purchaseDate ? Timestamp.fromDate(new Date(d.purchaseDate)) : null,
      warrantyEnd: d.warrantyEnd ? Timestamp.fromDate(new Date(d.warrantyEnd)) : null,
      status: d.status ?? "active",
      attachments: d.attachments ?? [],
      createdBy: d.createdBy ?? "system",
      createdAt: serverTimestamp(), // من السيرفر
      updatedAt: serverTimestamp(), // من السيرفر
    });
  }
}
