# Design system

## Visual direction

RehobothWealth aims for a calm, premium financial workspace rather than a crowded trading
terminal:

- **Foundation:** deep navy/charcoal surfaces in dark mode, warm off-white surfaces in light mode.
- **Accent:** refined emerald/teal for primary actions, focus, and status emphasis.
- **Typography:** clear financial hierarchy with tabular numerals for amounts, monospace for
  addresses/hashes/contract IDs, and restrained tracking on headings.
- **Depth:** subtle gradients (`bg-hero-glow`, `bg-grid-faint`), restrained borders and shadows,
  rounded cards, and consistent spacing scale.
- **Honesty in UI:** unavailable metrics, limitations, and testnet status are displayed as
  first-class elements, not hidden.

Tokens are defined in `src/app/globals.css` (CSS variables for background, foreground, card,
primary, secondary, muted, destructive, border, input, ring, success/warning/info, chart colors)
and consumed through Tailwind CSS 4 utilities and `dark` class variants.

## Components

Primitive components live in `src/components/ui` (shadcn-style, built on Radix primitives where
interaction semantics matter):

`Alert`, `Badge`, `Button`, `Card`, `Dialog`, `DropdownMenu`, `Input`, `Label`, `Progress`,
`Select`, `Separator`, `Sheet`, `Skeleton`, `Switch`, `Tabs`, `Textarea`, `Tooltip`.

Shared components in `src/components/shared`:

`AddressChip`, `ConfirmActionDialog`, `CopyButton`, `EmptyState`, `ErrorState`, `Field`,
`LimitationsAlert`, `Loading`/`Spinner`, `MetricCard`, `NetworkBadge`, `NetworkNotice`,
`PageHeader`, `StatusBadge`, `ThemeToggle`, plus workflow-specific blocks (confirmed net units
table, risk decision block, transaction outcome banners).

Layout components: public header/footer and dashboard shell with responsive sidebar/mobile sheet,
skip link, network notice, account menu, and theme toggle.

## Conventions

- Use semantic tokens (`bg-card`, `text-muted-foreground`, `border-border`) rather than raw
  palette classes; chart colors reference `--color-chart-*`.
- Buttons support `asChild` for links and a `loading` state that disables interaction.
- Forms use `Field` with explicit labels, hints, required markers, `aria-invalid`, and
  `aria-describedby`; validation errors render as alerts/messages.
- Every data view implements loading, empty, error, and refresh states.
- Numbers use formatting helpers in `src/lib/formatting/amount.ts` (grouping, configurable
  decimals, null → em dash, no fabricated signs for zero) and dates use
  `formatDateTime`/`formatRelativeTime`.
- Addresses and hashes are shortened with `CopyButton` and explorer links where appropriate.
- Accessibility: keyboard-reachable Radix overlays, visible focus, color contrast, responsive
  layouts, labels on icon-only buttons, `aria-live` for async messages.
- Themes: light/dark/system via `next-themes`; the mounted state is read with `useMounted()`
  (`useSyncExternalStore`) to avoid hydration mismatches.
