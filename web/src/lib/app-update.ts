export function shouldNotifyUpdate(
  currentId: string,
  fetchedId: unknown,
  notifiedIds: ReadonlySet<string>,
): fetchedId is string {
  return (
    typeof fetchedId === "string" &&
    fetchedId.length > 0 &&
    fetchedId !== currentId &&
    !notifiedIds.has(fetchedId)
  );
}
