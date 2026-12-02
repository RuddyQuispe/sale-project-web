/** Text of each body row of a table, one string per row with its cells separated by a space. */
export function rowsOf(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('tr.mat-mdc-row')).map((row) =>
    Array.from(row.querySelectorAll('td'))
      .map((cell) => cell.textContent!.trim())
      .join(' '),
  );
}

export function clickButton(text: string): void {
  const button = Array.from(document.querySelectorAll('button')).find((b) => b.textContent!.trim() === text);
  if (button === undefined) {
    throw new Error(`No button "${text}"`);
  }
  button.click();
}
