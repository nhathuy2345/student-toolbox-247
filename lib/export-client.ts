function crc32(data: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c ^= data[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function u16(n: number) {
  return [n & 255, (n >>> 8) & 255];
}

function u32(n: number) {
  return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
}

function zipStore(files: { name: string; data: Uint8Array }[]) {
  const locals: number[] = [];
  const central: number[] = [];
  let offset = 0;

  for (const file of files) {
    const name = Array.from(new TextEncoder().encode(file.name));
    const crc = crc32(file.data);
    const size = file.data.length;
    const local = [
      ...u32(0x04034b50),
      ...u16(20),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(crc),
      ...u32(size),
      ...u32(size),
      ...u16(name.length),
      ...u16(0),
      ...name,
      ...file.data,
    ];
    locals.push(...local);
    central.push(
      ...u32(0x02014b50),
      ...u16(20),
      ...u16(20),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(crc),
      ...u32(size),
      ...u32(size),
      ...u16(name.length),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u16(0),
      ...u32(0),
      ...u32(offset),
      ...name
    );
    offset += local.length;
  }

  const eocd = [
    ...u32(0x06054b50),
    ...u16(0),
    ...u16(0),
    ...u16(files.length),
    ...u16(files.length),
    ...u32(central.length),
    ...u32(offset),
    ...u16(0),
  ];

  return new Uint8Array([...locals, ...central, ...eocd]);
}

function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function safeFilename(title: string) {
  const cleaned = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || "ket-qua";
}

export async function copyText(content: string) {
  await navigator.clipboard.writeText(content);
}

export function downloadMarkdown(title: string, content: string) {
  const body = `# ${title}\n\n${content}\n`;
  downloadBlob(
    `${safeFilename(title)}.md`,
    new Blob([body], { type: "text/markdown;charset=utf-8" })
  );
}

export function downloadDocx(title: string, content: string) {
  const paragraphs = content.split(/\n/).map((line) => {
    return `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(line)}</w:t></w:r></w:p>`;
  });
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>${xmlEscape(title)}</w:t></w:r></w:p>
    ${paragraphs.join("")}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>
  </w:body>
</w:document>`;
  const files = [
    {
      name: "[Content_Types].xml",
      data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`),
    },
    {
      name: "_rels/.rels",
      data: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`),
    },
    {
      name: "word/document.xml",
      data: new TextEncoder().encode(documentXml),
    },
  ];
  const zipped = zipStore(files);
  downloadBlob(
    `${safeFilename(title)}.docx`,
    new Blob([zipped], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    })
  );
}

export function printPdf(title: string, content: string) {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=800,height=900");
  if (!popup) return;
  popup.document.write(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${xmlEscape(title)}</title>
<style>
  body { font-family: "Segoe UI", Arial, sans-serif; padding: 40px; color: #111; line-height: 1.6; }
  h1 { font-size: 22px; margin: 0 0 16px; }
  pre { white-space: pre-wrap; font-family: inherit; font-size: 14px; margin: 0; }
</style></head><body>
<h1>${xmlEscape(title)}</h1>
<pre>${xmlEscape(content)}</pre>
<script>window.onload = function () { window.print(); }<\/script>
</body></html>`);
  popup.document.close();
}
