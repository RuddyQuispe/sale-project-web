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

export function typeInto(root: ParentNode, name: string, value: string): void {
  const input = root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
  if (input === null) {
    throw new Error(`No input "${name}"`);
  }
  input.value = value;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('blur'));
}
