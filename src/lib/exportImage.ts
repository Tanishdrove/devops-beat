import { toPng, toSvg } from "html-to-image";

function shouldIncludeNode(node: HTMLElement): boolean {
  if (
    node instanceof HTMLElement &&
    node.classList?.contains("react-flow__controls")
  ) {
    return false;
  }
  return true;
}

export async function exportElementAsPng(
  element: HTMLElement,
  filename: string,
  backgroundColor?: string
): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    filter: shouldIncludeNode,
    backgroundColor,
    style: backgroundColor ? { background: backgroundColor } : undefined,
  });

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export async function exportElementAsSvg(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toSvg(element, {
    filter: shouldIncludeNode,
  });

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
