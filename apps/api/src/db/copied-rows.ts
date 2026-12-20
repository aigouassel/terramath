/**
 * The rows of dev that `db:copy-bank` writes along with a question: its references and verdicts,
 * only for the questions this copy has just inserted on main.
 *
 * A question main already has keeps its own rows. Main is the source of the bank: a revision there
 * may have replaced the references of a question that dev still holds in its old form, and copying
 * dev's rows by question id would bring the old references back next to the new ones.
 */
export function rowsOfCopied<T extends { question_id: string }>(rows: readonly T[], copied: ReadonlySet<string>): T[] {
  return rows.filter((row) => copied.has(row.question_id));
}
