import React from 'react'
import { useConfirm } from '../../context/ConfirmContext'

export default function DeleteButton({ children, onConfirm, ariaLabel }: { children: React.ReactNode; onConfirm: () => Promise<void> | void; ariaLabel?: string }) {
  const confirm = useConfirm()
  const handle = async () => {
    const ok = await confirm({ title: 'Confirm deletion', message: 'Are you sure you want to delete this item?', confirmLabel: 'Delete', cancelLabel: 'Cancel' })
    if (!ok) return
    try {
      await onConfirm()
    } catch (err) {
      console.error('Delete action failed', err)
      alert('Failed to delete')
    }
  }
  return (
    <button className="btn btn-ghost btn-xs" aria-label={ariaLabel} onClick={handle}>
      {children}
    </button>
  )
}
