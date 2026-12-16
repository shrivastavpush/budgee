import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/shared/ui/primitives/card'

// A summary card: a small label, one big figure, then StatRows.
const FigureCard = ({ label, figure, children }) => (
  <Card data-card>
    <CardHeader>
      <div>
        <CardDescription>{label}</CardDescription>
        <p className="type-figure mt-1">{figure}</p>
      </div>
    </CardHeader>
    <CardContent className="space-y-3">{children}</CardContent>
  </Card>
)

export default FigureCard
