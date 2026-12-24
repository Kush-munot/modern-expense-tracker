"use client"
import React from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Icon } from '@astryxdesign/core/Icon';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import type { TransactionTemplate } from '../../utils/templates';
import { formatRupees } from '../../utils/format';

const AUTO_PAYMENT = 'auto';

interface QuickDraftSummary {
  amount: number | null;
  note: string;
  category: string;
  salaryCategory: string;
  paymentMethod: string;
}

interface QuickAddPanelProps {
  quickInput: string;
  paymentOverride: string;
  paymentModes: string[];
  draft: QuickDraftSummary;
  isListening: boolean;
  isVoiceAvailable: boolean;
  favorites: TransactionTemplate[];
  isMobile: boolean;
  isFavoritesOpen: boolean;
  onQuickInputChange: (value: string) => void;
  onPaymentOverrideChange: (value: string) => void;
  onSave: () => void;
  onVoice: () => void;
  onEditDetails: () => void;
  onFavoritesOpenChange: (isOpen: boolean) => void;
  onUseFavorite: (template: TransactionTemplate) => void;
  onEditFavorite: (template: TransactionTemplate) => void;
  onDeleteFavorite: (templateId: string) => void;
}

interface FavoriteCardProps {
  template: TransactionTemplate;
  onUse: (template: TransactionTemplate) => void;
  onEdit: (template: TransactionTemplate) => void;
  onDelete: (templateId: string) => void;
}

// One saved favorite with its use, edit and delete actions.
function FavoriteCard({ template, onUse, onEdit, onDelete }: FavoriteCardProps) {
  return (
    <Card>
      <VStack gap={2}>
        <VStack gap={0.5}>
          <Heading level={4}>{template.name}</Heading>
          <Text type="supporting" color="secondary" hasTabularNumbers>
            {template.amount !== null ? `${formatRupees(template.amount)} · ` : ''}
            {template.message}
          </Text>
        </VStack>
        <HStack gap={1.5} wrap="wrap">
          <Badge label={template.category} variant="red" />
          <Badge label={template.modeOfPayment} variant="neutral" />
        </HStack>
        <HStack gap={1} align="center" justify="between">
          <Button label="Use now" variant="primary" size="sm" onClick={() => onUse(template)} />
          <HStack gap={0.5}>
            <Button label="Edit" variant="ghost" size="sm" onClick={() => onEdit(template)} />
            <Button label="Delete" variant="ghost" size="sm" onClick={() => onDelete(template.id)} />
          </HStack>
        </HStack>
      </VStack>
    </Card>
  );
}

// The quick-add line, the preview of what it will save, and the saved favorites.
export function QuickAddPanel({
  quickInput,
  paymentOverride,
  paymentModes,
  draft,
  isListening,
  isVoiceAvailable,
  favorites,
  isMobile,
  isFavoritesOpen,
  onQuickInputChange,
  onPaymentOverrideChange,
  onSave,
  onVoice,
  onEditDetails,
  onFavoritesOpenChange,
  onUseFavorite,
  onEditFavorite,
  onDeleteFavorite,
}: QuickAddPanelProps) {
  const paymentOptions = [
    { value: AUTO_PAYMENT, label: 'Auto' },
    ...paymentModes.map((mode) => ({ value: mode, label: mode })),
  ];

  const favoriteCards =
    favorites.length === 0 ? (
      <Text color="secondary">No favorites saved yet.</Text>
    ) : (
      <Grid columns={{ minWidth: 260, repeat: 'fill' }} gap={3}>
        {favorites.map((template) => (
          <FavoriteCard
            key={template.id}
            template={template}
            onUse={onUseFavorite}
            onEdit={onEditFavorite}
            onDelete={onDeleteFavorite}
          />
        ))}
      </Grid>
    );

  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={3}>
          <Heading level={3}>Quick add</Heading>
          <TextInput
            label="Quick add"
            isLabelHidden
            placeholder="Try: 120 chai upi or 30 bus"
            value={quickInput}
            onChange={(value) => onQuickInputChange(value)}
            onEnter={onSave}
          />
          <HStack gap={2} wrap="wrap" align="end">
            <Selector
              label="Payment"
              width={200}
              value={paymentOverride || AUTO_PAYMENT}
              options={paymentOptions}
              onChange={(value) => onPaymentOverrideChange(!value || value === AUTO_PAYMENT ? '' : value)}
            />
            <Button
              label={isListening ? 'Stop voice entry' : 'Start voice entry'}
              isIconOnly
              icon={<Icon icon={isListening ? 'stop' : 'microphone'} />}
              variant={isListening ? 'primary' : 'secondary'}
              isDisabled={!isVoiceAvailable && !isListening}
              tooltip={isListening ? 'Stop listening' : 'Add by voice'}
              onClick={onVoice}
            />
            <Button label="Save quick" variant="primary" onClick={onSave} />
          </HStack>

          {quickInput.trim() ? (
            <HStack gap={2} wrap="wrap" align="center">
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {draft.amount !== null
                  ? `Ready: ${formatRupees(draft.amount)} for ${draft.note || 'new expense'}`
                  : 'Add an amount to continue'}
              </Text>
              {isListening ? <Badge label="Listening..." variant="success" /> : null}
              <Badge label={draft.category} variant="red" />
              <Badge label={draft.salaryCategory} variant="blue" />
              <Badge label={draft.paymentMethod} variant="neutral" />
              <Button label="Edit details" variant="ghost" size="sm" onClick={onEditDetails} />
            </HStack>
          ) : null}
        </VStack>

        {isMobile ? (
          <Collapsible
            isOpen={isFavoritesOpen}
            onOpenChange={onFavoritesOpenChange}
            trigger={<Heading level={4}>Favorites</Heading>}
          >
            {favoriteCards}
          </Collapsible>
        ) : (
          <VStack gap={3}>
            <Heading level={4}>Favorites</Heading>
            {favoriteCards}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
