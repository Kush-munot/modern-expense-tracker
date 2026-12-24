'use client';

import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

interface KpiTileProps {
  label: string;
  value: string;
  hint?: string;
  badge?: { label: string; variant: 'success' | 'error' | 'neutral' | 'info' };
}

// One headline number with an optional hint and change badge.
export function KpiTile({ label, value, hint, badge }: KpiTileProps) {
  return (
    <Card>
      <VStack gap={1}>
        <Text type="supporting" color="secondary">
          {label}
        </Text>
        <HStack gap={2} align="center" wrap="wrap">
          <Text size="2xl" weight="bold" hasTabularNumbers>
            {value}
          </Text>
          {badge ? <Badge label={badge.label} variant={badge.variant} /> : null}
        </HStack>
        {hint ? (
          <Text type="supporting" color="secondary">
            {hint}
          </Text>
        ) : null}
      </VStack>
    </Card>
  );
}
