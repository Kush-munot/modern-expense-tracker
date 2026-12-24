'use client';

import type { ReactNode } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';

interface ChartCardProps {
  title: string;
  description?: string;
  children: ReactNode;
}

// A titled card that holds one chart.
export function ChartCard({ title, description, children }: ChartCardProps) {
  return (
    <Card>
      <VStack gap={3}>
        <VStack gap={0.5}>
          <Heading level={3}>{title}</Heading>
          {description ? (
            <Text type="supporting" color="secondary">
              {description}
            </Text>
          ) : null}
        </VStack>
        {children}
      </VStack>
    </Card>
  );
}
