export type Role = 'admin' | 'deptUser' | 'mgmt' | 'tech';

export interface Department { id: string; name: string; code?: string; active: boolean; hidden?: boolean; }

export interface Device {
  id: string;
  name: string;
  deviceCode?: string;
  departmentId: string;
  location?: string;
  vendor?: string;
  model?: string;
  serialNumber?: string;
  ppm?: number;
  nextPpm?: Date;
  purchaseDate?: Date;
  warrantyEnd?: Date;
  status: 'active' | 'out_of_service' | 'retired';
  attachments?: {name: string; url: string;}[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Ticket {
  id: string;
  deviceId: string;
  departmentId: string;
  raisedBy: string;
  assignedTo?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low'|'medium'|'high';
  subject: string;
  description?: string;
  timeline: {by: string; at: Date; note?: string; statusChange?: string;}[];
  createdAt: Date;
  updatedAt: Date;
}
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SparePart {
  id: string;
  name: string;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}
