'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bot,
  Clock,
  Database,
  Info,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ASSISTANT_DISCLAIMER,
  SUGGESTED_PROMPTS,
  answerQuestion,
  type AssistantAnswer,
  type AssistantContext,
} from '@/features/ai/assistant';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { PageHeader } from '@/components/shared/page-header';
import { NetworkNotice } from '@/components/shared/network-badge';
import { Spinner } from '@/components/shared/loading';
import {
  analyticsApi,
  assetsApi,
  portfoliosApi,
  transactionsApi,
  vaultRecordsApi,
} from '@/lib/api/endpoints';
import { formatDateTime } from '@/lib/formatting/date';
import { queryKeys } from '@/lib/query/keys';
import { useMounted } from '@/hooks/use-mounted';

const HISTORY_KEY = 'rw-ai-session-history';
const MAX_MESSAGES = 40;
const MAX_QUESTION_LENGTH = 500;

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  createdAt: string;
  question?: string;
  answer?: AssistantAnswer;
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function loadHistory(): ChatMessage[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.sessionStorage.getItem(HISTORY_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (entry): entry is ChatMessage =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as ChatMessage).id === 'string' &&
        ((entry as ChatMessage).role === 'user' || (entry as ChatMessage).role === 'assistant'),
    );
  } catch {
    return [];
  }
}

function AnswerCard({ answer }: { answer: AssistantAnswer }) {
  return (
    <div className="space-y-4 text-sm">
      <div>
        <h3 className="text-sm font-semibold tracking-tight text-foreground">{answer.title}</h3>
        <p className="mt-1 leading-relaxed text-muted-foreground">{answer.summary}</p>
      </div>

      {answer.bullets.length > 0 ? (
        <ul className="space-y-1.5 pl-4 text-xs leading-relaxed text-foreground/90 list-disc marker:text-primary">
          {answer.bullets.map((bullet, index) => (
            <li key={`${answer.title}-bullet-${index}`}>{bullet}</li>
          ))}
        </ul>
      ) : null}

      {answer.unavailable.length > 0 ? (
        <div className="rounded-lg border border-warning/30 bg-warning/8 p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
            <Info className="size-3.5 text-warning" aria-hidden="true" />
            Unavailable or excluded
          </p>
          <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
            {answer.unavailable.map((item, index) => (
              <li key={`${answer.title}-unavailable-${index}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {answer.recommendations.length > 0 ? (
        <div className="space-y-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-foreground">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            Informational next-step suggestions (require your authorization)
          </p>
          {answer.recommendations.map((recommendation) => (
            <div
              key={recommendation.id}
              className="space-y-2.5 rounded-xl border border-border/70 bg-background/50 p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-foreground">{recommendation.title}</p>
                <Badge variant="info" className="shrink-0 text-[0.625rem]">
                  Requires approval
                </Badge>
              </div>
              <dl className="grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Action
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.action}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Reasoning
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.reasoning}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Benefits
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.benefits}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Risks
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.risks}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Assets involved
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.assets}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Estimated impact
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.estimatedImpact}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Required authorization
                  </dt>
                  <dd className="mt-0.5 leading-relaxed text-foreground/90">
                    {recommendation.requiredAuthorization}
                  </dd>
                </div>
                <div>
                  <dt className="text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                    Data timestamp
                  </dt>
                  <dd className="mt-0.5 font-numeric text-muted-foreground">
                    {formatDateTime(recommendation.dataTimestamp)}
                  </dd>
                </div>
              </dl>
              <Button asChild variant="outline" size="sm">
                <Link href={recommendation.href}>
                  {recommendation.linkLabel}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          ))}
        </div>
      ) : null}

      <p className="text-[0.6875rem] leading-relaxed text-muted-foreground/90">
        {ASSISTANT_DISCLAIMER}
      </p>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/60 pt-2.5 text-[0.6875rem] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3" aria-hidden="true" />
          Data as of {formatDateTime(answer.dataTimestamp)}
        </span>
        {answer.sources.map((source) => (
          <span key={`${source.label}-${source.detail}`} className="inline-flex items-center gap-1">
            <Database className="size-3" aria-hidden="true" />
            {source.label}: {source.detail}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function AiAssistantPage() {
  const overviewQuery = useQuery({
    queryKey: queryKeys.analyticsOverview,
    queryFn: ({ signal }) => analyticsApi.overview(signal),
  });
  const portfoliosQuery = useQuery({
    queryKey: queryKeys.portfolios,
    queryFn: ({ signal }) => portfoliosApi.list(signal),
  });
  const vaultRecordsQuery = useQuery({
    queryKey: queryKeys.vaultRecords,
    queryFn: ({ signal }) => vaultRecordsApi.list(signal),
  });
  const transactionsQuery = useQuery({
    queryKey: queryKeys.transactions,
    queryFn: ({ signal }) => transactionsApi.list(signal),
  });
  const assetsQuery = useQuery({
    queryKey: queryKeys.assets(),
    queryFn: ({ signal }) => assetsApi.list({}, signal),
  });

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const hydrated = useMounted();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // sessionStorage only exists in the browser, so the saved thread is loaded after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages(loadHistory());
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    try {
      if (messages.length === 0) {
        window.sessionStorage.removeItem(HISTORY_KEY);
      } else {
        window.sessionStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES)));
      }
    } catch {
      // Session storage may be unavailable (private mode); the thread still works in memory.
    }
  }, [messages, hydrated]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  const warnings = useMemo(() => {
    const list: string[] = [];
    if (overviewQuery.isError) list.push('Analytics overview failed to load.');
    else if (overviewQuery.isPending) list.push('Analytics overview is still loading.');
    if (portfoliosQuery.isError) list.push('Portfolios failed to load.');
    else if (portfoliosQuery.isPending) list.push('Portfolios are still loading.');
    if (vaultRecordsQuery.isError) list.push('Vault records failed to load.');
    else if (vaultRecordsQuery.isPending) list.push('Vault records are still loading.');
    if (transactionsQuery.isError) list.push('Transaction intents failed to load.');
    else if (transactionsQuery.isPending) list.push('Transaction intents are still loading.');
    if (assetsQuery.isError) list.push('Asset registry failed to load.');
    else if (assetsQuery.isPending) list.push('Asset registry is still loading.');
    return list;
  }, [
    overviewQuery.isError,
    overviewQuery.isPending,
    portfoliosQuery.isError,
    portfoliosQuery.isPending,
    vaultRecordsQuery.isError,
    vaultRecordsQuery.isPending,
    transactionsQuery.isError,
    transactionsQuery.isPending,
    assetsQuery.isError,
    assetsQuery.isPending,
  ]);

  const context: AssistantContext = useMemo(
    () => ({
      overview: overviewQuery.data ?? null,
      portfolios: portfoliosQuery.data ?? null,
      vaultRecords: vaultRecordsQuery.data ?? null,
      transactions: transactionsQuery.data ?? null,
      assets: assetsQuery.data ?? null,
      warnings,
    }),
    [
      overviewQuery.data,
      portfoliosQuery.data,
      vaultRecordsQuery.data,
      transactionsQuery.data,
      assetsQuery.data,
      warnings,
    ],
  );

  const anyLoading =
    overviewQuery.isPending ||
    portfoliosQuery.isPending ||
    vaultRecordsQuery.isPending ||
    transactionsQuery.isPending ||
    assetsQuery.isPending;

  const anyError =
    overviewQuery.isError ||
    portfoliosQuery.isError ||
    vaultRecordsQuery.isError ||
    transactionsQuery.isError ||
    assetsQuery.isError;

  function ask(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question) {
      return;
    }
    const truncated = question.slice(0, MAX_QUESTION_LENGTH);
    const now = new Date().toISOString();
    const userMessage: ChatMessage = {
      id: createId(),
      role: 'user',
      createdAt: now,
      question: truncated,
    };
    const answer = answerQuestion(truncated, context);
    const assistantMessage: ChatMessage = {
      id: createId(),
      role: 'assistant',
      createdAt: new Date().toISOString(),
      answer,
    };
    setMessages((current) => [...current, userMessage, assistantMessage].slice(-MAX_MESSAGES));
    setInput('');
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(input);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      ask(input);
    }
  }

  function clearConversation() {
    setMessages([]);
    try {
      window.sessionStorage.removeItem(HISTORY_KEY);
    } catch {
      // Ignore storage failures.
    }
  }

  const lastUpdated = overviewQuery.data?.generatedAt ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI assistant"
        title="Portfolio explainer and next-step assistant"
        description="Ask plain-language questions about your live backend records. Answers are generated locally by deterministic rules — no external AI model is called and no data leaves your browser."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={clearConversation}
            disabled={messages.length === 0}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Clear conversation
          </Button>
        }
      />

      <NetworkNotice />

      <Alert variant="info">
        <Sparkles aria-hidden="true" />
        <div className="space-y-1">
          <AlertTitle>
            Local deterministic assistant — generative AI endpoints are not implemented
          </AlertTitle>
          <AlertDescription>
            The backend repository contains an internal AI module but exposes no AI HTTP endpoints.
            This page therefore does not call an LLM or any third-party service. It summarizes data
            already fetched through the documented backend APIs using fixed rules, explains what is
            unavailable, and lists workflow suggestions that always require your explicit review,
            backend risk validation where applicable, and wallet signature. It cannot sign, submit,
            approve, or modify transactions, and it gives no investment advice or performance
            guarantees.
          </AlertDescription>
        </div>
      </Alert>

      {anyError ? (
        <Alert variant="warning">
          <Info aria-hidden="true" />
          <div className="space-y-1">
            <AlertTitle>Some data sources could not be loaded</AlertTitle>
            <AlertDescription>
              Answers will note the missing sources instead of guessing values. You can retry by
              refreshing the page.
            </AlertDescription>
          </div>
        </Alert>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="flex min-h-[32rem] flex-col xl:col-span-8">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                  <Bot className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-base">Conversation</CardTitle>
                  <CardDescription className="text-xs">
                    History is kept only in this browser tab&apos;s session storage and is cleared
                    when you clear it or close the tab.
                  </CardDescription>
                </div>
              </div>
              <Badge variant="outline" className="text-[0.625rem]">
                {anyLoading ? 'Loading data…' : 'Live backend data'}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col gap-4 pt-4">
            <div className="flex-1 space-y-4 overflow-y-auto pr-1" aria-live="polite">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/70 bg-background/30 px-4 py-10 text-center">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/12 text-primary">
                    <MessageSquare className="size-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Ask about your records</p>
                    <p className="mx-auto max-w-md text-xs leading-relaxed text-muted-foreground">
                      Choose a suggested question below or type your own. Answers cite the backend
                      data they used and clearly state when a metric is unavailable.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((message) =>
                  message.role === 'user' ? (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[90%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground sm:max-w-[80%]">
                        <p className="flex items-center gap-1.5 text-[0.625rem] font-medium opacity-80">
                          <UserIcon className="size-3" aria-hidden="true" />
                          You · {formatDateTime(message.createdAt)}
                        </p>
                        <p className="mt-1 leading-relaxed whitespace-pre-wrap">
                          {message.question}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div key={message.id} className="flex justify-start">
                      <div className="w-full max-w-[95%] rounded-2xl rounded-bl-sm border border-border/70 bg-background/50 p-4">
                        <p className="mb-3 flex items-center gap-1.5 text-[0.625rem] font-medium text-muted-foreground">
                          <Bot className="size-3.5 text-primary" aria-hidden="true" />
                          RehobothWealth explainer · {formatDateTime(message.createdAt)}
                        </p>
                        {message.answer ? <AnswerCard answer={message.answer} /> : null}
                      </div>
                    </div>
                  ),
                )
              )}
              <div ref={endRef} />
            </div>

            {messages.length === 0 ? (
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt.label}
                    variant="outline"
                    size="sm"
                    onClick={() => ask(prompt.question)}
                  >
                    {prompt.label}
                  </Button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.slice(0, 4).map((prompt) => (
                  <Button
                    key={prompt.label}
                    variant="ghost"
                    size="sm"
                    className="text-xs"
                    onClick={() => ask(prompt.question)}
                  >
                    {prompt.label}
                  </Button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-2">
              <label htmlFor="ai-assistant-input" className="sr-only">
                Ask a question about your data
              </label>
              <Textarea
                id="ai-assistant-input"
                placeholder="Ask about portfolio data, activity, risk validation, vaults, or strategies…"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={MAX_QUESTION_LENGTH}
                rows={2}
                disabled={anyLoading}
                aria-describedby="ai-assistant-input-hint"
              />
              <div className="flex items-center justify-between gap-2">
                <p id="ai-assistant-input-hint" className="text-[0.6875rem] text-muted-foreground">
                  {anyLoading
                    ? 'Waiting for backend data before answering…'
                    : 'Enter to send · Shift+Enter for a new line · questions stay in this browser'}
                </p>
                <Button type="submit" size="sm" disabled={anyLoading || input.trim() === ''}>
                  <Send className="size-3.5" aria-hidden="true" />
                  Ask
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
                Guardrails and limits
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">Never signs or submits.</span> The
                  assistant has no wallet access, no private keys, and no ability to build or send
                  transactions.
                </span>
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">No bypassing validation.</span> Any
                  financial action must be created by you, pass backend risk validation where
                  applicable, be explicitly approved, and be signed in your wallet.
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Info className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  <span className="font-medium text-foreground">Informational, not advice.</span>{' '}
                  Answers summarize stored data and workflow state; they are not recommendations to
                  buy, sell, or hold, and no performance outcome is promised.
                </span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="size-4 text-primary" aria-hidden="true" />
                Data context
              </CardTitle>
              <CardDescription className="text-xs">
                Sources read when answering in this session.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Analytics overview</span>
                <span className="font-numeric text-foreground">
                  {overviewQuery.data
                    ? `${overviewQuery.data.confirmedNetUnits.length} net-unit row${overviewQuery.data.confirmedNetUnits.length === 1 ? '' : 's'}`
                    : overviewQuery.isError
                      ? 'Unavailable'
                      : 'Loading…'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Portfolios</span>
                <span className="font-numeric text-foreground">
                  {portfoliosQuery.data
                    ? String(portfoliosQuery.data.length)
                    : portfoliosQuery.isError
                      ? 'Unavailable'
                      : 'Loading…'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Vault records</span>
                <span className="font-numeric text-foreground">
                  {vaultRecordsQuery.data
                    ? String(vaultRecordsQuery.data.length)
                    : vaultRecordsQuery.isError
                      ? 'Unavailable'
                      : 'Loading…'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Transaction intents</span>
                <span className="font-numeric text-foreground">
                  {transactionsQuery.data
                    ? String(transactionsQuery.data.length)
                    : transactionsQuery.isError
                      ? 'Unavailable'
                      : 'Loading…'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Assets in registry</span>
                <span className="font-numeric text-foreground">
                  {assetsQuery.data
                    ? String(assetsQuery.data.length)
                    : assetsQuery.isError
                      ? 'Unavailable'
                      : 'Loading…'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2">
                <span className="text-muted-foreground">Data timestamp</span>
                <span className="font-numeric text-foreground">
                  {lastUpdated ? formatDateTime(lastUpdated) : 'Pending'}
                </span>
              </div>
              {anyLoading ? (
                <div className="pt-1">
                  <Spinner label="Reading backend data…" />
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Not available in the backend</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground">
                <li>Generative AI conversation endpoints and server-side prompt storage.</li>
                <li>Market prices, fiat valuation, APY, yield, and historical performance.</li>
                <li>Risk scores or risk ratings for strategies and portfolios.</li>
                <li>Fee analytics and reward-income history.</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
