import { strToU8, zipSync } from "fflate";

const sheetNS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const relNS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml";

function relationship(type: string, target: string) {
  return strToU8(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    <Relationship Id="rId1" Type="${relNS}/${type}" Target="${target}"/>
  </Relationships>`);
}

// Inline text cells keep guest-supplied names literal, including leading "=".
function cell(value: string | number, address: string) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${address}"><v>${value}</v></c>`;
  }
  const text = String(value)
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
}

export function guestWorkbook(rows: (string | number)[][]) {
  const body = rows.map((row, i) => {
    const cells = row.map((v, j) => cell(v, "ABC"[j] + (i + 1))).join("");
    return `<row r="${i + 1}">${cells}</row>`;
  }).join("");
  return zipSync({
    "[Content_Types].xml": strToU8(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${mime}.sheet.main+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${mime}.worksheet+xml"/>
    </Types>`),
    "_rels/.rels": relationship("officeDocument", "xl/workbook.xml"),
    "xl/workbook.xml": strToU8(`<workbook xmlns="${sheetNS}" xmlns:r="${relNS}"><sheets><sheet name="Tamu" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": relationship("worksheet", "worksheets/sheet1.xml"),
    "xl/worksheets/sheet1.xml": strToU8(`<worksheet xmlns="${sheetNS}">
      <cols><col min="1" max="1" width="32" customWidth="1"/><col min="2" max="3" width="20" customWidth="1"/></cols>
      <sheetData>${body}</sheetData></worksheet>`),
  }, { level: 1 });
}
