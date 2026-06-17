/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  BorderStyle,
  HeadingLevel,
  AlignmentType,
  ImageRun
} from "docx";

interface FormattingState {
  bold: boolean;
  italic: boolean;
  red: boolean;
  underline: boolean;
}

/**
 * Helper to convert Base64 format to Uint8Array
 */
function base64ToUint8Array(base64: string): Uint8Array {
  const base64Clean = base64.replace(/^data:image\/[a-z+]+;base64,/, "");
  const binaryString = window.atob(base64Clean);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Resolves standard images via async browser fetch as Uint8Array,
 * falling back to server-side proxy to easily bypass browser CORS constraints.
 */
async function fetchImageAsUint8Array(url: string): Promise<Uint8Array | null> {
  // 1. Try requesting directly first (e.g. same origin or CORS enabled)
  try {
    const response = await fetch(url);
    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer();
      return new Uint8Array(arrayBuffer);
    }
  } catch (err) {
    console.warn("Direct fetch for image failed due to CORS or network error, trying server proxy:", url, err);
  }

  // 2. Fall back to server-side CORS bypass image proxy
  if (url && (url.startsWith("http://") || url.startsWith("https://"))) {
    try {
      const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`;
      const response = await fetch(proxyUrl);
      if (response.ok) {
        const arrayBuffer = await response.arrayBuffer();
        return new Uint8Array(arrayBuffer);
      }
    } catch (err) {
      console.error("Proxy fetch for image failed as well:", url, err);
    }
  }
  return null;
}

/**
 * normalizes CSS style background/named colors to standard hex
 */
function cleanHexColor(colorStr: string): string | undefined {
  if (!colorStr) return undefined;
  let clean = colorStr.trim().toLowerCase();
  if (clean.startsWith("#")) {
    clean = clean.substring(1);
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    return clean.toUpperCase();
  }
  const rgbMatch = clean.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10).toString(16).padStart(2, "0");
    const g = parseInt(rgbMatch[2], 10).toString(16).padStart(2, "0");
    const b = parseInt(rgbMatch[3], 10).toString(16).padStart(2, "0");
    return (r + g + b).toUpperCase();
  }
  return undefined;
}

/**
 * Recursively parses inline elements to generate proper TextRun and ImageRun objects,
 * carrying typography formatting state down the DOM tree.
 */
async function parseInlineElements(
  node: Node, 
  state: FormattingState = { bold: false, italic: false, red: false, underline: false }
): Promise<(TextRun | ImageRun)[]> {
  let runs: (TextRun | ImageRun)[] = [];

  for (let i = 0; i < node.childNodes.length; i++) {
    const child = node.childNodes[i];

    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent || "";
      if (text) {
        runs.push(
          new TextRun({
            text: text,
            bold: state.bold,
            italics: state.italic, // Notice the plural 'italics' required by IRunOptions
            underline: state.underline ? {} : undefined,
            color: state.red ? "FF0000" : undefined,
            size: 24, // 12pt in Word as a number
            font: "Times New Roman" // Standard for Vietnamese School papers
          })
        );
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const element = child as HTMLElement;
      const tagName = element.tagName.toUpperCase();

      // Clone current formatting state
      const nextState: FormattingState = { ...state };

      if (tagName === "STRONG" || tagName === "B") {
        nextState.bold = true;
      } else if (tagName === "EM" || tagName === "I") {
        nextState.italic = true;
      } else if (tagName === "U") {
        nextState.underline = true;
      }

      // Check if this run is added by AI
      if (
        tagName === "AI-INSERT" || 
        element.classList.contains("ai-added") || 
        element.getAttribute("style")?.includes("color: red") ||
        element.getAttribute("style")?.includes("color:red")
      ) {
        nextState.red = true;
      }

      if (tagName === "IMG") {
        const src = element.getAttribute("src") || "";
        if (src) {
          try {
            let dataBuffer: Uint8Array | null = null;
            if (src.startsWith("data:image/")) {
              dataBuffer = base64ToUint8Array(src);
            } else {
              dataBuffer = await fetchImageAsUint8Array(src);
            }
            
            if (dataBuffer) {
              let width = 300;
              let height = 200;
              
              if (element.getAttribute("width")) {
                width = parseInt(element.getAttribute("width") || "300", 10);
              } else if (element.style.width) {
                width = parseInt(element.style.width, 10) || 300;
              }
              
              if (element.getAttribute("height")) {
                height = parseInt(element.getAttribute("height") || "200", 10);
              } else if (element.style.height) {
                height = parseInt(element.style.height, 10) || 200;
              }

              // Keep images within page boundary
              if (width > 550) {
                const scale = 550 / width;
                width = 550;
                height = Math.round(height * scale);
              }
              
              runs.push(
                new ImageRun({
                  data: dataBuffer,
                  transformation: {
                    width: width,
                    height: height
                  }
                } as any)
              );
            }
          } catch (e) {
            console.error("Error creating ImageRun inside inline parser:", e);
            runs.push(
              new TextRun({
                text: "[Ảnh không xuất được]",
                italics: true,
                color: "888888",
                font: "Times New Roman"
              })
            );
          }
        }
      } else {
        const nestedRuns = await parseInlineElements(element, nextState);
        runs = runs.concat(nestedRuns);
      }
    }
  }

  return runs;
}

/**
 * Extracts pure text block content
 */
async function getDirectRuns(element: Element, isAi: boolean = false): Promise<(TextRun | ImageRun)[]> {
  const defaultState = { bold: false, italic: false, red: isAi, underline: false };
  // Check if parents/self is bold
  if (element.tagName === "STRONG" || element.tagName === "B") {
    defaultState.bold = true;
  }
  return await parseInlineElements(element, defaultState);
}

/**
 * Compiles parsed HTML elements into structured DOCX containers.
 */
async function parseBlocks(container: Element): Promise<(Paragraph | Table)[]> {
  const blocks: (Paragraph | Table)[] = [];
  const children = container.children;

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const tagName = child.tagName.toUpperCase();
    const childHtml = child as HTMLElement;

    // Preserve side-by-side columns created via flex or grid layouts (e.g. Activity Teacher/Student, side columns)
    const classListStr = child.className || "";
    const isGridOrFlex = classListStr.includes("grid-cols-") || 
                         classListStr.includes("grid ") || 
                         classListStr.includes("flex-row") || 
                         child.getAttribute("style")?.includes("display: grid") || 
                         child.getAttribute("style")?.includes("display: flex");

    if (isGridOrFlex && child.children.length > 1) {
      const colsCount = child.children.length;
      const cells: TableCell[] = [];

      for (let j = 0; j < colsCount; j++) {
        const colChild = child.children[j];
        const subBlocks = await parseBlocks(colChild);
        
        cells.push(
          new TableCell({
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.NONE },
              right: { style: BorderStyle.NONE }
            },
            children: subBlocks as Paragraph[],
            width: {
              size: 100 / colsCount,
              type: WidthType.PERCENTAGE
            },
            margins: {
              top: 100,
              bottom: 100,
              left: 150,
              right: 150
            }
          })
        );
      }

      blocks.push(
        new Table({
          rows: [new TableRow({ children: cells })],
          width: {
            size: 100,
            type: WidthType.PERCENTAGE
          },
          borders: {
            top: { style: BorderStyle.NONE },
            bottom: { style: BorderStyle.NONE },
            left: { style: BorderStyle.NONE },
            right: { style: BorderStyle.NONE },
            insideHorizontal: { style: BorderStyle.NONE },
            insideVertical: { style: BorderStyle.NONE }
          }
        })
      );
      continue;
    }

    // Check heading tags
    if (tagName === "H1" || tagName === "H2" || tagName === "H3" || tagName === "H4" || tagName === "H5" || tagName === "H6") {
      let level: any = HeadingLevel.HEADING_1;
      let size = 32; // 16pt

      if (tagName === "H2") { level = HeadingLevel.HEADING_2; size = 28; }
      else if (tagName === "H3") { level = HeadingLevel.HEADING_3; size = 26; }
      else if (tagName === "H4" || tagName === "H5" || tagName === "H6") { level = HeadingLevel.HEADING_4; size = 24; }

      // We map heading text runs to have custom sizes and styles
      const runs = await getDirectRuns(child);
      runs.forEach(run => {
        // Enforce large size on heading runs
        Object.assign(run, { size });
      });

      blocks.push(
        new Paragraph({
          heading: level,
          spacing: { before: 240, after: 120 }, // robust spacing
          children: runs,
          keepNext: true
        })
      );
    } 
    // Image blocks (e.g. diagrams and illustrations)
    else if (tagName === "IMG") {
      const src = child.getAttribute("src") || "";
      if (src) {
        try {
          let dataBuffer: Uint8Array | null = null;
          if (src.startsWith("data:image/")) {
            dataBuffer = base64ToUint8Array(src);
          } else {
            dataBuffer = await fetchImageAsUint8Array(src);
          }
          if (dataBuffer) {
            let width = 300;
            let height = 200;
            
            if (child.getAttribute("width")) {
              width = parseInt(child.getAttribute("width") || "300", 10);
            } else if (childHtml.style.width) {
              width = parseInt(childHtml.style.width, 10) || 300;
            }
            
            if (child.getAttribute("height")) {
              height = parseInt(child.getAttribute("height") || "200", 10);
            } else if (childHtml.style.height) {
              height = parseInt(childHtml.style.height, 10) || 200;
            }

            if (width > 550) {
              const scale = 550 / width;
              width = 550;
              height = Math.round(height * scale);
            }

            blocks.push(
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 120, after: 120 },
                children: [
                  new ImageRun({
                    data: dataBuffer,
                    transformation: {
                      width: width,
                      height: height
                    }
                  } as any)
                ]
              })
            );
          }
        } catch (e) {
          console.error("Error exporting IMG inside block parsing:", e);
        }
      }
    }
    // Paragraph lists or simple paragraphs
    else if (tagName === "P") {
      const isRed = child.classList.contains("ai-added") || !!child.querySelector(".ai-added");
      const runs = await getDirectRuns(child, isRed);
      blocks.push(
        new Paragraph({
          spacing: { before: 80, after: 80, line: 360 }, // 1.5 line spacing (Standard Vietnamese School norm)
          children: runs
        })
      );
    } 
    // Bullet / Ordered lists
    else if (tagName === "UL" || tagName === "OL") {
      const listItems = child.querySelectorAll(":scope > li");
      for (let j = 0; j < listItems.length; j++) {
        const li = listItems[j];
        const isRed = li.classList.contains("ai-added") || !!li.querySelector(".ai-added");
        const runs = await getDirectRuns(li, isRed);
        blocks.push(
          new Paragraph({
            bullet: tagName === "UL" ? { level: 0 } : undefined,
            // Simple ordered list simulation if OL
            children: [
              ...(tagName === "OL" ? [new TextRun({ text: `${j + 1}. `, font: "Times New Roman", size: 24 })] : []),
              ...runs
            ],
            spacing: { before: 60, after: 60, line: 360 } // Standard 1.5 spacing
          })
        );
      }
    } 
    // Dynamic Table compilation
    else if (tagName === "TABLE") {
      const rows: TableRow[] = [];
      const trElements = child.querySelectorAll("tr");

      // Build grid tracking to map each cell to its exact column start coordinates (accounting for colspan/rowspan)
      let maxCols = 0;
      const rowColSpans: { cell: HTMLElement; colStart: number; colSpan: number; rowSpan: number }[][] = [];
      const gridCovered: boolean[][] = [];
      for (let r = 0; r < trElements.length; r++) {
        gridCovered[r] = [];
      }

      trElements.forEach((tr, rIndex) => {
        const cellsInRow = tr.querySelectorAll("td, th");
        let cellIdx = 0;
        let colIdx = 0;
        const processedRowCells: { cell: HTMLElement; colStart: number; colSpan: number; rowSpan: number }[] = [];

        while (cellIdx < cellsInRow.length) {
          while (gridCovered[rIndex][colIdx]) {
            colIdx++;
          }

          const cell = cellsInRow[cellIdx] as HTMLElement;
          const colSpanAttr = cell.getAttribute("colspan");
          const rowSpanAttr = cell.getAttribute("rowspan");
          const colSpan = colSpanAttr ? parseInt(colSpanAttr, 10) || 1 : 1;
          const rowSpan = rowSpanAttr ? parseInt(rowSpanAttr, 10) || 1 : 1;

          for (let r = 0; r < rowSpan; r++) {
            if (rIndex + r < trElements.length) {
              for (let c = 0; c < colSpan; c++) {
                gridCovered[rIndex + r][colIdx + c] = true;
              }
            }
          }

          processedRowCells.push({
            cell,
            colStart: colIdx,
            colSpan,
            rowSpan
          });

          colIdx += colSpan;
          cellIdx++;
        }

        if (colIdx > maxCols) {
          maxCols = colIdx;
        }
        rowColSpans.push(processedRowCells);
      });

      if (maxCols === 0) maxCols = 1;

      // Consistent table columns mapping
      const colPercentWidths = new Array(maxCols).fill(100 / maxCols);
      const colExplicitWeights = new Array(maxCols).fill(0);
      const colExplicitCount = new Array(maxCols).fill(0);

      rowColSpans.forEach((rowCells) => {
        rowCells.forEach(({ cell, colStart, colSpan }) => {
          if (colSpan === 1) {
            const attrWidth = cell.getAttribute("width");
            const styleWidth = cell.style.width;
            let percent: number | null = null;

            if (styleWidth && styleWidth.endsWith("%")) {
              percent = parseFloat(styleWidth);
            } else if (attrWidth && attrWidth.endsWith("%")) {
              percent = parseFloat(attrWidth);
            } else if (styleWidth && styleWidth.endsWith("px")) {
              const pxVal = parseFloat(styleWidth);
              percent = (pxVal / 600) * 100;
            } else if (attrWidth && !isNaN(Number(attrWidth))) {
              const pxVal = parseFloat(attrWidth);
              percent = (pxVal / 600) * 100;
            }

            if (percent !== null && percent > 0 && percent <= 100) {
              colExplicitWeights[colStart] += percent;
              colExplicitCount[colStart]++;
            }
          }
        });
      });

      let sumExplicit = 0;
      let countExplicit = 0;
      for (let c = 0; c < maxCols; c++) {
        if (colExplicitCount[c] > 0) {
          const avg = colExplicitWeights[c] / colExplicitCount[c];
          colPercentWidths[c] = avg;
          sumExplicit += avg;
          countExplicit++;
        }
      }

      if (countExplicit > 0) {
        if (sumExplicit >= 98 && sumExplicit <= 102) {
          // close to 100
        } else if (sumExplicit > 100) {
          // normalize
          for (let c = 0; c < maxCols; c++) {
            colPercentWidths[c] = (colPercentWidths[c] / sumExplicit) * 100;
          }
        } else {
          const remainingSpace = 100 - sumExplicit;
          const remainingCols = maxCols - countExplicit;
          if (remainingCols > 0) {
            for (let c = 0; c < maxCols; c++) {
              if (colExplicitCount[c] === 0) {
                colPercentWidths[c] = remainingSpace / remainingCols;
              }
            }
          } else {
            for (let c = 0; c < maxCols; c++) {
              colPercentWidths[c] = (colPercentWidths[c] / sumExplicit) * 100;
            }
          }
        }
      }

      // Compile rows and cells
      for (let rIndex = 0; rIndex < trElements.length; rIndex++) {
        const cells: TableCell[] = [];
        const rowCellsInfo = rowColSpans[rIndex] || [];

        for (let cInfoIndex = 0; cInfoIndex < rowCellsInfo.length; cInfoIndex++) {
          const { cell, colStart, colSpan, rowSpan } = rowCellsInfo[cInfoIndex];
          const subBlocks: (Paragraph | Table)[] = [];

          if (cell.children.length > 0) {
            const elements = await parseBlocks(cell);
            elements.forEach((el) => {
              if (el instanceof Paragraph || el instanceof Table) {
                subBlocks.push(el);
              }
            });
          }

          if (subBlocks.length === 0) {
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = cell.innerHTML;
            const runs = await getDirectRuns(tempDiv);

            let cellAlignment: any = undefined;
            const alignAttr = cell.getAttribute("align")?.toLowerCase();
            const styleAlign = cell.style.textAlign?.toLowerCase();
            if (alignAttr === "center" || styleAlign === "center") {
              cellAlignment = AlignmentType.CENTER;
            } else if (alignAttr === "right" || styleAlign === "right") {
              cellAlignment = (AlignmentType as any).RIGHT || (AlignmentType as any).END || "right";
            } else if (alignAttr === "justify" || styleAlign === "justify") {
              cellAlignment = AlignmentType.BOTH;
            }

            subBlocks.push(
              new Paragraph({
                alignment: cellAlignment,
                children: runs.length > 0 ? runs : [new TextRun({ text: cell.textContent || "", font: "Times New Roman" })],
                spacing: { before: 60, after: 60 }
              })
            );
          }

          // Calculate correct percentage based on colSpan summing up mapped columns width
          let cellPercent = 0;
          for (let c = 0; c < colSpan; c++) {
            if (colStart + c < maxCols) {
              cellPercent += colPercentWidths[colStart + c];
            }
          }
          if (cellPercent > 100) {
            cellPercent = 100;
          }

          let bgHex = cleanHexColor(cell.style.backgroundColor || cell.getAttribute("bgcolor") || "");
          if (!bgHex && cell.tagName.toUpperCase() === "TH") {
            bgHex = "F5F5F5";
          }

          let columnSpan: number | undefined = colSpan > 1 ? colSpan : undefined;
          let rowSpanValue: number | undefined = rowSpan > 1 ? rowSpan : undefined;

          cells.push(
            new TableCell({
              borders: {
                top: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
                bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
                left: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
                right: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" }
              },
              shading: bgHex ? { fill: bgHex } : undefined,
              children: subBlocks as Paragraph[],
              width: {
                size: cellPercent,
                type: WidthType.PERCENTAGE
              },
              columnSpan: columnSpan,
              rowSpan: rowSpanValue,
              margins: {
                top: 100,
                bottom: 100,
                left: 150,
                right: 150
              }
            })
          );
        }

        if (cells.length > 0) {
          rows.push(new TableRow({ children: cells }));
        }
      }

      if (rows.length > 0) {
        // Also supply columnWidths property to table construction for ultimate MS Word & Google Docs grid rendering compatibility
        const colWidthsDxa = colPercentWidths.map(pct => Math.round((pct / 100) * 9000));
        blocks.push(
          new Table({
            rows: rows,
            width: {
              size: 100,
              type: WidthType.PERCENTAGE
            },
            columnWidths: colWidthsDxa
          })
        );
      }
    } 
    // Fallback block processing for arbitrary divs or containers
    else if (child.children.length > 0) {
      const nested = await parseBlocks(child);
      blocks.push(...nested);
    } 
    // Simple leaf node block fallback
    else if (child.textContent?.trim() !== "") {
      const runs = await parseInlineElements(child);
      blocks.push(
        new Paragraph({
          children: runs.length > 0 ? runs : [new TextRun({ text: child.textContent || "", font: "Times New Roman", size: 24 })]
        })
      );
    }
  }

  return blocks;
}

/**
 * Compiles integrated HTML into an elegant Word Document (.docx)
 * and triggers immediate client browser download.
 */
export async function exportHtmlToDocx(htmlString: string, filename: string): Promise<void> {
  const parser = new DOMParser();
  // Strip head/body wrappers if present to simplify tree
  const docParsed = parser.parseFromString(htmlString, "text/html");
  const container = docParsed.body;

  // Process all main structured blocks
  const childrenBlocks = await parseBlocks(container);

  // If empty fallback is encountered
  if (childrenBlocks.length === 0) {
    childrenBlocks.push(
      new Paragraph({
        children: [new TextRun({ text: "Kế hoạch bài dạy chưa có nội dung.", font: "Times New Roman", size: 24 })]
      })
    );
  }

  // Create the official Document
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1140,    // 2.0 cm standard (56.7 twips per mm) -> A4 margin norms
              bottom: 1140, // 2.0 cm standard
              left: 1700,   // 3.0 cm standard left margin
              right: 1140   // 2.0 cm standard right margin
            }
          }
        },
        children: childrenBlocks
      }
    ]
  });

  // Pack the document and trigger browser save
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".docx") ? filename : `${filename}.docx`;
  document.body.appendChild(link);
  link.click();
  
  // Cleanup browser state
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
