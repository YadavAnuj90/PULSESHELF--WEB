// Parse locally so extra provider columns never leave the browser.
export function readCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false,
    closed = false;
  const data = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n") + "\n";
  for (let i = 0; i < data.length; i++) {
    const ch = data[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (data[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (ch === "," || ch === "\n") {
      row.push(field.trim());
      field = "";
      closed = false;
      if (ch === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else if (closed) throw Error("Unexpected text after a quoted value.");
    else if (ch === '"') {
      if (field) throw Error("Unexpected quote inside a field.");
      quoted = true;
    } else field += ch;
  }
  if (quoted || rows.length < 2 || rows.length > 501)
    throw Error("Choose a complete CSV with 1–500 data rows.");
  const [names, ...items] = rows;
  if (
    names.some((x) => !x) ||
    new Set(names.map((x) => x.toLowerCase())).size !== names.length ||
    items.some((x) => x.length !== names.length)
  )
    throw Error("Each column needs a unique header and the same number of fields on every row.");
  return { names, items };
}
export function csv(rows: (string | number)[][]) {
  return rows
    .map((row) => row.map((x) => '"' + String(x).replaceAll('"', '""') + '"').join(","))
    .join("\r\n");
}
export function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const aliases: Record<string, string[]> = {
  order: ["orderid", "ordernumber", "ponumber", "amazonorderid"],
  amount: ["amountinr", "settlementamount", "grossamount"],
  reference: ["invoicenumber", "paymentid", "transactionid", "referenceid"],
  utr: ["bankutr", "settlementutr", "utrnumber"],
  channel: ["marketplace", "platform"],
  date: ["orderdate", "settlementdate", "transactiondate"],
  gstin: ["sellergstin"],
  event: ["eventtype"],
  provider: ["gateway", "courier"],
};
export function match(fields: string[], names: string[]) {
  const clean = names.map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return Object.fromEntries(
    fields.map((k) => {
      const exact = clean.indexOf(k);
      const candidates = clean
        .map((h, i) => (aliases[k]?.includes(h) ? i : -1))
        .filter((i) => i >= 0);
      const i = exact >= 0 ? exact : candidates.length === 1 ? candidates[0] : -1;
      return [k, i >= 0 ? String(i) : ""];
    }),
  );
}
