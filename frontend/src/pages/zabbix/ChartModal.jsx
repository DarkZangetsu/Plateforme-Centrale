/* eslint-disable react/prop-types */
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

const ChartModal = ({ isOpen, onClose, title, children }) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] h-[90vh] z-[9999]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export default ChartModal;