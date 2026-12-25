export const download = (filename: string, content: string, type: string): void => {
  // The BOM makes Excel read CSV files as UTF-8.
  const body = type === 'text/csv' ? `\uFEFF${content}` : content;
  const url = URL.createObjectURL(new Blob([body], { type: `${type};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
