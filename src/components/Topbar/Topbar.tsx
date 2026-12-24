"use client"
import React from 'react'
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { useToast } from '@astryxdesign/core/Toast';
import { TransactionData } from '@/types/transaction';
import { buildQuickAddDraft } from '@/utils/quickAdd';
import { submitTransaction } from '@/utils/transactions';
import { dedupeTemplates, TEMPLATE_STORAGE_KEY, TransactionTemplate } from '@/utils/templates';
import { AddTransactionDialog, DEFAULT_FORM_VALUES } from './AddTransactionDialog';
import type { AddTransactionFormValues, AddTransactionSubmission } from './AddTransactionDialog';
import { QuickAddPanel } from './QuickAddPanel';
import { useIsMobile } from './useIsMobile';

interface AddTransactionProps {
  onTransactionAdded: () => void;
  transactions: TransactionData[];
}

const categories = [
  'Entertainment & Leisure',
  'Food & Beverages',
  'Health & Personal Care',
  'Investments',
  'Miscellaneous',
  'Shopping',
  'Transportation',
  'Travel',
  'Utilities & Bills'
]

const modeOfPayment = ['Cash', 'Credit Card', 'UPI']

const salaryCat = [
  'Investments',
  'Needs',
  'Parents Fund',
  'Savings',
  'Trips',
  'Wants'
]

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface BrowserSpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

const Topbar: React.FC<AddTransactionProps> = ({ onTransactionAdded, transactions }) => {
  const isMobile = useIsMobile();
  const showToast = useToast();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [dialogValues, setDialogValues] = React.useState<AddTransactionFormValues>(DEFAULT_FORM_VALUES);
  const [quickInput, setQuickInput] = React.useState('');
  const [quickPaymentOverride, setQuickPaymentOverride] = React.useState('');
  const [templates, setTemplates] = React.useState<TransactionTemplate[]>([]);
  const [mobileFavoritesExpanded, setMobileFavoritesExpanded] = React.useState(false);
  const [voiceSupported, setVoiceSupported] = React.useState(false);
  const [isListening, setIsListening] = React.useState(false);
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);

  const notify = (message: string, type: 'success' | 'error') => {
    showToast({ body: message, type: type === 'error' ? 'error' : 'info' });
  };

  const openDialog = (values: AddTransactionFormValues) => {
    setDialogValues(values);
    setIsDialogOpen(true);
  };

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const loadTemplates = async () => {
      const storedTemplates = window.localStorage.getItem(TEMPLATE_STORAGE_KEY);
      let parsedTemplates: TransactionTemplate[] = [];

      if (storedTemplates) {
        try {
          parsedTemplates = JSON.parse(storedTemplates) as TransactionTemplate[];
        } catch {
          parsedTemplates = [];
        }
      }

      try {
        const response = await fetch('/api/favorites', { cache: 'no-store' });
        if (!response.ok) {
          throw new Error('Failed to load persistent favorites');
        }

        const persistentTemplates = (await response.json()) as TransactionTemplate[];
        setTemplates(dedupeTemplates(persistentTemplates));
      } catch {
        setTemplates(parsedTemplates);
      }
    };

    void loadTemplates();
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(templates));
  }, [templates]);

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const browserWindow = window as BrowserSpeechWindow;
    setVoiceSupported(Boolean(browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition));
  }, []);

  const quickDraft = React.useMemo(() => {
    const draft = buildQuickAddDraft(quickInput, transactions);

    return {
      ...draft,
      paymentMethod: quickPaymentOverride || draft.paymentMethod || 'UPI',
    };
  }, [quickInput, quickPaymentOverride, transactions]);

  const favoriteTemplates = React.useMemo(
    () => templates.filter((template) => template.isFavorite),
    [templates]
  );

  const applyTemplate = (template: TransactionTemplate) => {
    const inputParts = [template.amount ?? '', template.message, template.modeOfPayment === 'Credit Card' ? 'cc' : template.modeOfPayment.toLowerCase()]
      .filter(Boolean)
      .join(' ');
    setQuickInput(inputParts.trim());
    setQuickPaymentOverride(template.modeOfPayment);
  };

  const submitTemplateNow = async (template: TransactionTemplate) => {
    if (template.amount === null) {
      applyTemplate(template);
      notify(`Added ${template.name} to quick add so you can enter the amount`, 'success');
      return;
    }

    try {
      await submitTransaction({
        amount: template.amount,
        transactionType: template.transactionType,
        paymentMethod: template.modeOfPayment,
        category: template.category,
        message: template.message,
        salaryCategory: template.salaryBifercationCat,
      });
      notify(`${template.name} added successfully`, 'success');
      onTransactionAdded();
    } catch (error) {
      notify(`Error: ${error}`, 'error');
    }
  };

  const editTemplate = (template: TransactionTemplate) => {
    openDialog({
      transactionType: template.transactionType,
      category: template.category,
      paymentMethod: template.modeOfPayment,
      salaryCategory: template.salaryBifercationCat,
      amount: template.amount === null ? '' : `${template.amount}`,
      splitAmount: '',
      message: template.message,
    });
  };

  const deleteTemplate = (templateId: string) => {
    setTemplates((currentTemplates) => currentTemplates.filter((template) => template.id !== templateId));
    void fetch(`/api/favorites?id=${encodeURIComponent(templateId)}`, { method: 'DELETE' });
  };

  const openModalWithQuickDraft = () => {
    openDialog({
      transactionType: 'Expense',
      category: quickDraft.category,
      paymentMethod: quickDraft.paymentMethod,
      salaryCategory: quickDraft.salaryCategory,
      amount: quickDraft.amount === null ? '' : `${quickDraft.amount}`,
      splitAmount: '',
      message: quickDraft.note,
    });
  };

  // Saves the dialog's transaction. Returns true when it worked so the dialog can close.
  const handleDialogSubmit = async (submission: AddTransactionSubmission): Promise<boolean> => {
    try {
      await submitTransaction({
        amount: submission.amount,
        transactionType: submission.transactionType,
        paymentMethod: submission.paymentMethod,
        category: submission.category,
        message: submission.message,
        salaryCategory: submission.salaryCategory,
        splitAmount: submission.splitAmount,
      });
      notify('New transaction added', 'success');
      onTransactionAdded();
      return true;
    } catch (error) {
      notify(`Error: ${error}`, 'error');
      return false;
    }
  };

  const handleQuickAdd = async () => {
    if (!quickDraft.canSubmit || quickDraft.amount === null) {
      notify('Enter an amount and note to use quick add', 'error');
      return;
    }

    try {
      await submitTransaction({
        amount: quickDraft.amount,
        transactionType: 'Expense',
        paymentMethod: quickDraft.paymentMethod,
        category: quickDraft.category,
        message: quickDraft.note,
        salaryCategory: quickDraft.salaryCategory,
      });
      setQuickInput('');
      setQuickPaymentOverride('');
      notify('Quick transaction added', 'success');
      onTransactionAdded();
    } catch (error) {
      notify(`Error: ${error}`, 'error');
    }
  };

  const handleVoiceQuickAdd = () => {
    if (typeof window === 'undefined') {
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const browserWindow = window as BrowserSpeechWindow;
    const RecognitionCtor = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      notify('Voice entry works best in Chrome or Edge', 'error');
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN';

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim();

      if (!transcript) {
        notify('Could not hear anything clear enough to add', 'error');
        return;
      }

      setQuickInput((currentValue) => {
        if (!currentValue.trim()) {
          return transcript;
        }
        return `${currentValue.trim()} ${transcript}`.trim();
      });
      setQuickPaymentOverride('');
      notify(`Heard: ${transcript}`, 'success');
    };

    recognition.onerror = (event) => {
      const message =
        event.error === 'not-allowed'
          ? 'Microphone permission was denied'
          : event.error === 'no-speech'
            ? 'No speech detected'
            : 'Voice entry failed';
      notify(message, 'error');
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  return (
    <div>
      <HStack justify="between" align="center" gap={3} paddingBlock={2}>
        <Heading level={1}>Kush&apos;s Expense Tracker Dashboard</Heading>
        <Button label={isMobile ? 'Add' : 'Add transaction'} variant="primary" onClick={() => openDialog(DEFAULT_FORM_VALUES)} />
      </HStack>
      <QuickAddPanel
        quickInput={quickInput}
        paymentOverride={quickPaymentOverride}
        paymentModes={modeOfPayment}
        draft={quickDraft}
        isListening={isListening}
        isVoiceAvailable={voiceSupported}
        favorites={favoriteTemplates}
        isMobile={isMobile}
        isFavoritesOpen={mobileFavoritesExpanded}
        onQuickInputChange={setQuickInput}
        onPaymentOverrideChange={setQuickPaymentOverride}
        onSave={() => void handleQuickAdd()}
        onVoice={handleVoiceQuickAdd}
        onEditDetails={openModalWithQuickDraft}
        onFavoritesOpenChange={setMobileFavoritesExpanded}
        onUseFavorite={submitTemplateNow}
        onEditFavorite={editTemplate}
        onDeleteFavorite={deleteTemplate}
      />
      <AddTransactionDialog
        isOpen={isDialogOpen}
        initialValues={dialogValues}
        categories={categories}
        paymentModes={modeOfPayment}
        buckets={salaryCat}
        onClose={() => setIsDialogOpen(false)}
        onSubmit={handleDialogSubmit}
      />
    </div>
  )
}

export default Topbar
