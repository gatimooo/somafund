import { Badge } from '@/components/ui/badge';
import { statusLabel } from '@/format.js';

const VARIANT = {
  SUBMITTED: 'outline',
  UNDER_REVIEW: 'secondary',
  APPROVED: 'default',
  DISBURSED: 'default',
  REJECTED: 'destructive',
  CANCELLED: 'outline',
};

// The words carry the meaning; colour only reinforces it.
export default function StatusBadge({ status, fundType }) {
  return (
    <Badge variant={VARIANT[status]} className="text-sm">
      {statusLabel(status, fundType)}
    </Badge>
  );
}
