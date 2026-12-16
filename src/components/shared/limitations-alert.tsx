import { Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export function LimitationsAlert({
  limitations,
  title = 'What these numbers include — and what they do not',
}: {
  limitations: string[];
  title?: string;
}) {
  if (!limitations.length) {
    return null;
  }
  return (
    <Alert variant="info">
      <Info aria-hidden="true" />
      <div className="space-y-1">
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>
          <ul className="list-disc space-y-1 pl-4">
            {limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </AlertDescription>
      </div>
    </Alert>
  );
}
