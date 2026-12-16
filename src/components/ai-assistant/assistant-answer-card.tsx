'use client';

import { ArrowRight, Clock, Database, Info, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ASSISTANT_DISCLAIMER, type AssistantAnswer } from '@/features/ai/assistant';
import { formatDateTime } from '@/lib/formatting/date';

export function AssistantAnswerCard({ answer }: { answer: AssistantAnswer }) {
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
