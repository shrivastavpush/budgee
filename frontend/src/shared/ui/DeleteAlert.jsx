import Button from './Button'

const DeleteAlert = ({ message, onDelete, onCancel }) => (
  <div>
    <p className="text-sm text-muted-foreground">{message}</p>
    <div className="mt-6 flex justify-end gap-2">
      {onCancel && (
        <Button variant="outline" className="w-auto px-4" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button variant="danger" className="w-auto px-4" onClick={onDelete}>
        Delete
      </Button>
    </div>
  </div>
)

export default DeleteAlert
