const PageHeader = ({ title, description, actions }) => (
  <header
    data-card
    className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
  >
    <div>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        {title}
      </h1>
      {description && (
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      )}
    </div>
    {actions && (
      <div className="flex w-full items-center gap-2 sm:w-auto sm:flex-wrap">
        {actions}
      </div>
    )}
  </header>
)

export default PageHeader
