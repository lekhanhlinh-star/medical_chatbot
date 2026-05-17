import { LoaderCircle } from 'lucide-react'
import './LoadingDialog.css'

function LoadingDialog({ isVisible }) {
  if (!isVisible) return null

  return (
    <div className="loading-dialog">
      <div className="loading-dialog-content">
        <LoaderCircle size={18} className="loading-spinner" />
        Processing...
      </div>
    </div>
  )
}

export default LoadingDialog
