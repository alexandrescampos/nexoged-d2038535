/** RLS or a removed field may leave a null embedded relation. Never render it as a field. */
export function visibleDocumentTypeFields<T>(links: ReadonlyArray<{ custom_field: T | null }> | null): T[] {
  return (links ?? []).flatMap(({ custom_field }) => custom_field === null ? [] : [custom_field]);
}