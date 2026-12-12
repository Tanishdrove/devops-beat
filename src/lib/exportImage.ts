import { toPng } from "html-to-image";

export async function exportElementAsPng(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(element, {
    pixelRatio: 2,
    filter: (node) => {
      if (
        node instanceof HTMLElement &&
        node.classList?.contains("react-flow__controls")
      ) {
        return false;
      }
      return true;
    },
  });

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
