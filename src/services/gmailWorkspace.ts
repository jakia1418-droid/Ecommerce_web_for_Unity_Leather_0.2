import {
  clearCachedWorkspaceAccessToken,
  connectWorkspaceWithGoogle,
  getCachedWorkspaceAccessToken,
  initWorkspaceAuth,
} from './workspaceAuth';

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  unread: boolean;
  labelIds: string[];
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

export const initGmailAuth = initWorkspaceAuth;
export const connectGmailWithGoogle = connectWorkspaceWithGoogle;
export const getCachedGmailAccessToken = getCachedWorkspaceAccessToken;
export const disconnectGmailToken = clearCachedWorkspaceAccessToken;

function getHeader(headers: { name?: string; value?: string }[] | undefined, key: string): string {
  if (!Array.isArray(headers)) return '';
  const match = headers.find((h) => (h.name || '').toLowerCase() === key.toLowerCase());
  return match?.value || '';
}

function decodeBase64Url(input: string): string {
  try {
    const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function encodeBase64Url(input: string): string {
  return encodeBase64Utf8(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractBodyText(payload: any): string {
  if (!payload) return '';
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      if (part.mimeType === 'text/plain' && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
    }
    for (const part of payload.parts) {
      const nested = extractBodyText(part);
      if (nested) return nested;
    }
  }
  if (payload.mimeType === 'text/html' && payload.body?.data) {
    return stripHtmlTags(decodeBase64Url(payload.body.data));
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return '';
}

async function gmailFetch<T>(accessToken: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    clearCachedWorkspaceAccessToken();
    throw new Error('Gmail session expired. Please sign in with Google again.');
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gmail request failed (${res.status}).`);
  }
  return data as T;
}

export async function fetchGmailProfile(accessToken: string): Promise<GmailProfile> {
  return gmailFetch<GmailProfile>(accessToken, '/profile');
}

export async function listGmailMessages(
  accessToken: string,
  query = '',
  maxResults = 15
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams({ maxResults: String(maxResults) });
  if (query.trim()) params.set('q', query.trim());

  const listData = await gmailFetch<{ messages?: { id: string; threadId: string }[] }>(
    accessToken,
    `/messages?${params.toString()}`
  );
  const refs = listData.messages || [];
  if (refs.length === 0) return [];

  const summaries = await Promise.all(
    refs.slice(0, maxResults).map(async (ref) => {
      const msg = await gmailFetch<any>(
        accessToken,
        `/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`
      );
      const headers = msg.payload?.headers;
      const labelIds: string[] = Array.isArray(msg.labelIds) ? msg.labelIds : [];
      return {
        id: String(msg.id),
        threadId: String(msg.threadId || ''),
        subject: getHeader(headers, 'Subject') || '(No Subject)',
        from: getHeader(headers, 'From') || 'Unknown Sender',
        to: getHeader(headers, 'To') || '',
        date: getHeader(headers, 'Date') || '',
        snippet: String(msg.snippet || ''),
        unread: labelIds.includes('UNREAD'),
        labelIds,
      } satisfies GmailMessageSummary;
    })
  );

  return summaries;
}

export async function getGmailMessageDetail(
  accessToken: string,
  messageId: string
): Promise<GmailMessageDetail> {
  const msg = await gmailFetch<any>(
    accessToken,
    `/messages/${encodeURIComponent(messageId)}?format=full`
  );
  const headers = msg.payload?.headers;
  const labelIds: string[] = Array.isArray(msg.labelIds) ? msg.labelIds : [];
  return {
    id: String(msg.id),
    threadId: String(msg.threadId || ''),
    subject: getHeader(headers, 'Subject') || '(No Subject)',
    from: getHeader(headers, 'From') || 'Unknown Sender',
    to: getHeader(headers, 'To') || '',
    date: getHeader(headers, 'Date') || '',
    snippet: String(msg.snippet || ''),
    unread: labelIds.includes('UNREAD'),
    labelIds,
    bodyText: extractBodyText(msg.payload) || String(msg.snippet || ''),
  };
}

function buildRawEmail(to: string, subject: string, body: string): string {
  const safeTo = to.replace(/[\r\n]+/g, '').trim();
  const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim();
  const mime = [
    `To: ${safeTo}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    `Subject: =?UTF-8?B?${encodeBase64Utf8(safeSubject)}?=`,
    '',
    body,
  ].join('\r\n');
  return encodeBase64Url(mime);
}

export async function sendGmailMessage(
  accessToken: string,
  params: { to: string; subject: string; body: string }
): Promise<void> {
  const raw = buildRawEmail(params.to, params.subject, params.body);
  await gmailFetch(accessToken, '/messages/send', {
    method: 'POST',
    body: JSON.stringify({ raw }),
  });
}

export async function createGmailDraft(
  accessToken: string,
  params: { to: string; subject: string; body: string }
): Promise<void> {
  const raw = buildRawEmail(params.to, params.subject, params.body);
  await gmailFetch(accessToken, '/drafts', {
    method: 'POST',
    body: JSON.stringify({ message: { raw } }),
  });
}

export async function markGmailMessageRead(accessToken: string, messageId: string): Promise<void> {
  await gmailFetch(accessToken, `/messages/${encodeURIComponent(messageId)}/modify`, {
    method: 'POST',
    body: JSON.stringify({ removeLabelIds: ['UNREAD'] }),
  });
}

export async function trashGmailMessage(accessToken: string, messageId: string): Promise<void> {
  await gmailFetch(accessToken, `/messages/${encodeURIComponent(messageId)}/trash`, {
    method: 'POST',
  });
}
