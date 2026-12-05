export function nextTabIndex(key: string, index: number, count: number): number | null {
  if (count === 0) return null;
  switch (key) {
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

export function moveTabFocus(event: { key: string; currentTarget: HTMLElement; preventDefault: () => void }): number | null {
  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'));
  const from = tabs.findIndex((tab) => tab === document.activeElement);
  if (from === -1) return null;
  const to = nextTabIndex(event.key, from, tabs.length);
  if (to === null) return null;
  event.preventDefault();
  tabs[to].focus();
  return to;
}
