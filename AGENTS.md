<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Represent fiado as an open order with a dedicated flag and metadata; preserve this flag on settlement so ordinary tabs and deferred debts stay distinct.
- Record settlement in closed_at using the operation timestamp, including queued offline payments, so cash reports count money on the receipt date.
- Use the shared receipt view for previews and settlements, with explicit unpaid labeling; never treat fiado as a payment method or manufacture payment rows for pending orders.
- Fiado uses the existing order queue and raw listarComandas query shape for offline optimistic updates to keep all consumers consistent.

- Drain offline operations from their current queue payload, not the initial snapshot, because preceding operations can remap provisional order IDs.
- Keep Fiados in its dedicated route and reuse the PDV order queue, payment modal and receipt; scope the shared account panel by order type so ordinary accounts never include deferred debts.
- Summarize open cash-register orders by fiado flag in integer cents; only ordinary tabs trigger closing reminders, while deferred debts link to their own ledger without affecting received totals.
