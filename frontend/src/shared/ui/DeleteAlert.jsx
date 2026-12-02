import Button from './Button'

const DeleteAlert = ({ message, onDelete, onCancel }) => (
  <div>
    <p className="text-sm text-muted-foreground">{message}</p>
    <div className={onCancel ? 'mt-6 grid grid-cols-2 gap-3' : 'mt-6'}>
      {onCancel && (
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button variant="danger" onClick={onDelete}>
        Delete
      </Button>
    </div>
  </div>
)

export default DeleteAlert
