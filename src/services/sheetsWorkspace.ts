import type { OrderRecord, Product } from '../types';
import { clearCachedWorkspaceAccessToken } from './workspaceAuth';

export interface SpreadsheetSummary {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTabInfo {
  sheetId: number;
  title: string;
  rowCount?: number;
  columnCount?: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl?: string;
  sheets: SheetTabInfo[];
}

async function googleApiFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    clearCachedWorkspaceAccessToken();
    throw new Error('Google session expired. Please sign in with Google again.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Google Sheets request failed (${res.status}).`);
  }
  return data as T;
}

function quoteSheetName(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

export async function listUserSpreadsheets(accessToken: string): Promise<SpreadsheetSummary[]> {
  const params = new URLSearchParams({
    q: "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false",
    fields: 'files(id,name,modifiedTime,webViewLink)',
    orderBy: 'modifiedTime desc',
    pageSize: '25',
  });
  const data = await googleApiFetch<{ files?: SpreadsheetSummary[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    accessToken
  );
  return data.files || [];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const fields = 'spreadsheetId,properties.title,spreadsheetUrl,sheets.properties';
  const data = await googleApiFetch<any>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=${encodeURIComponent(fields)}`,
    accessToken
  );
  return {
    spreadsheetId: String(data.spreadsheetId || spreadsheetId),
    title: String(data.properties?.title || 'Untitled Spreadsheet'),
    spreadsheetUrl: data.spreadsheetUrl ? String(data.spreadsheetUrl) : undefined,
    sheets: Array.isArray(data.sheets)
      ? data.sheets.map((s: any) => ({
          sheetId: Number(s.properties?.sheetId ?? 0),
          title: String(s.properties?.title || 'Sheet'),
          rowCount: s.properties?.gridProperties?.rowCount,
          columnCount: s.properties?.gridProperties?.columnCount,
        }))
      : [],
  };
}

export async function readSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  cellRange = 'A1:L200'
): Promise<string[][]> {
  const fullRange = `${quoteSheetName(sheetTitle)}!${cellRange}`;
  const data = await googleApiFetch<{ values?: unknown[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(fullRange)}`,
    accessToken
  );
  return (data.values || []).map((row) => row.map((cell) => String(cell ?? '')));
}

export async function createUnityLedgerSpreadsheet(
  accessToken: string,
  title = 'Unity Leather Catalog & Orders'
): Promise<SpreadsheetMetadata> {
  const data = await googleApiFetch<any>(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: { title },
        sheets: [{ properties: { title: 'Products' } }, { properties: { title: 'Orders' } }],
      }),
    }
  );
  return {
    spreadsheetId: String(data.spreadsheetId),
    title: String(data.properties?.title || title),
    spreadsheetUrl: data.spreadsheetUrl ? String(data.spreadsheetUrl) : undefined,
    sheets: Array.isArray(data.sheets)
      ? data.sheets.map((s: any) => ({
          sheetId: Number(s.properties?.sheetId ?? 0),
          title: String(s.properties?.title || 'Products'),
        }))
      : [
          { sheetId: 0, title: 'Products' },
          { sheetId: 1, title: 'Orders' },
        ],
  };
}

export async function writeSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  rows: (string | number)[][]
): Promise<void> {
  const quoted = quoteSheetName(sheetTitle);
  // Clear existing range first so shorter exports leave no stale trailing rows.
  await googleApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${quoted}!A1:Z1000`)}:clear`,
    accessToken,
    { method: 'POST', body: '{}' }
  );
  await googleApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${quoted}!A1`)}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `${quoted}!A1`,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );
}

export function buildProductsSheetRows(products: Product[]): (string | number)[][] {
  const header = [
    'SKU',
    'Name',
    'Category',
    'Sourcing Line',
    'Price (BDT)',
    'Compare-At Price (BDT)',
    'Stock Status',
    'Total Pairs',
    'Live on Website',
    'Short Description',
    'Primary Image',
  ];
  const rows = products.map((p) => {
    const totalPairs = Object.values(p.sizeStock || {}).reduce((a, b) => a + b, 0);
    return [
      p.sku,
      p.name,
      p.categoryId,
      p.sourcingModel,
      p.priceBdt,
      p.originalPriceBdt || '',
      p.stockStatus,
      totalPairs,
      p.isPublished !== false ? 'YES' : 'NO',
      p.shortDescription || '',
      p.images?.[0] || '',
    ];
  });
  return [header, ...rows];
}

export function buildOrdersSheetRows(orders: OrderRecord[]): (string | number)[][] {
  const header = [
    'Order ID',
    'Date',
    'Customer Name',
    'Phone',
    'Email',
    'District',
    'Area',
    'Delivery Option',
    'Payment Method',
    'Subtotal (BDT)',
    'Discount (BDT)',
    'Delivery Fee (BDT)',
    'Total (BDT)',
    'Status',
    'Items',
  ];
  const rows = orders.map((o) => [
    o.id,
    o.createdAt,
    o.customerName,
    o.phone,
    o.email || '',
    o.district,
    o.area,
    o.deliveryOption,
    o.paymentMethod,
    o.subtotalBdt,
    o.discountBdt,
    o.deliveryFeeBdt,
    o.totalBdt,
    o.status,
    (o.items || []).map((i) => `${i.name} (EU ${i.size} x${i.quantity})`).join('; '),
  ]);
  return [header, ...rows];
}
