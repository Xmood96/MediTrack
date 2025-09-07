import { useEffect, useState } from 'react'
import { listReports } from '../../api/reportService'
import DataTable from '../common/DataTable'

export default function Reports() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { listReports().then(setRows) }, [])

  return (
    <div className="card bg-base-100 shadow">
      <div className="card-body">
        <h3 className="card-title">Reports</h3>
        <DataTable data={rows} columns={[
          { key: 'subject', header: 'Subject' },
          { key: 'priority', header: 'Priority' },
          { key: 'status', header: 'Status' },
          { key: 'departmentId', header: 'Department' },
        ]} />
      </div>
    </div>
  )
}
