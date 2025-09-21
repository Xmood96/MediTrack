import { createContext, useContext, useState } from 'react'
import Modal from '../components/common/Modal'

type ConfirmOptions = { title?: string; message: string; confirmLabel?: string; cancelLabel?: string }

type ConfirmContextType = { confirm: (opts: ConfirmOptions) => Promise<boolean> }

const ConfirmContext = createContext<ConfirmContextType | undefined>(undefined)

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [opts, setOpts] = useState<ConfirmOptions>({ message: '' })
  const [resolver, setResolver] = useState<((v: boolean) => void) | null>(null)

  const confirm = (options: ConfirmOptions) => {
    setOpts({ title: options.title || 'Confirm', message: options.message, confirmLabel: options.confirmLabel || 'Confirm', cancelLabel: options.cancelLabel || 'Cancel' })
    setOpen(true)
    return new Promise<boolean>((res) => {
      setResolver(() => res)
    })
  }

  const handleClose = () => {
    setOpen(false)
    if (resolver) resolver(false)
    setResolver(null)
  }

  const handleConfirm = () => {
    setOpen(false)
    if (resolver) resolver(true)
    setResolver(null)
  }

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <Modal open={open} title={opts.title || 'Confirm'} onClose={handleClose}>
        <div className="space-y-4">
          <div className="text-sm text-gray-700">{opts.message}</div>
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost" onClick={handleClose}>{opts.cancelLabel || 'Cancel'}</button>
            <button className="btn btn-error" onClick={handleConfirm}>{opts.confirmLabel || 'Delete'}</button>
          </div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider')
  return ctx.confirm
}
