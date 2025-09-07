import { useEffect, useState } from 'react'
import Sidebar from '../../components/common/Sidebar'
import BottomNav from '../../components/common/BottomNav'
import DataTable from '../../components/common/DataTable'
import DeviceForm from '../../components/admin/DeviceForm'
import { listDevices } from '../../api/deviceService'
import type { Device } from '../../Types'
import Modal from '../../components/common/Modal'

export default function ManageDevicesPage() {
  const [items, setItems] = useState<Device[]>([])
  const [open, setOpen] = useState(false)

  async function load() { setItems(await listDevices()) }
  useEffect(() => { load() }, [])

  return (
    <div className="flex">
      <Sidebar />
      <main className="flex-1 p-4 md:p-6 space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="text-xl font-semibold">Manage Devices</h1>
          <button className="btn btn-primary" onClick={() => setOpen(true)}>Add device</button>
        </div>
        <DataTable data={items} columns={[
          { key: 'name', header: 'Name' },
          { key: 'deviceCode', header: 'Code' },
          { key: 'status', header: 'Status' },
          { key: 'departmentId', header: 'Department' },
        ]} />
      </main>
      <BottomNav />
      <Modal open={open} title="New Device" onClose={() => setOpen(false)}>
        <DeviceForm onSaved={() => { setOpen(false); load() }} />
      </Modal>
    </div>
  )
}
