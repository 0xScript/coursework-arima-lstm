import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';
const API = axios.create({ baseURL: API_BASE });

export const uploadDataset = (file) => {
  const fd = new FormData();
  fd.append('file', file);
  return API.post('/data/upload', fd);
};

export const getPreview = (filename, nRows = 10) =>
  API.get(`/data/preview/${filename}?n_rows=${nRows}`);

export const getColumns = (filename) =>
  API.get(`/data/columns/${filename}`);

export const recommendParams = (filename, column) =>
  API.get(`/data/recommend/${filename}`, { params: { column } });

function parseSSELine(line) {
  if (!line.startsWith('data: ')) return null;
  try {
    return JSON.parse(line.slice(6));
  } catch {
    return null;
  }
}

export async function trainModelStream(data, onProgress) {
  const response = await fetch(`${API_BASE}/models/train`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: response.statusText }));
    throw new Error(err.detail || 'Training failed');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let boundary = buffer.lastIndexOf('\n\n');
    if (boundary === -1) continue;

    const complete = buffer.slice(0, boundary);
    buffer = buffer.slice(boundary + 2);

    for (const line of complete.split('\n')) {
      const event = parseSSELine(line.trim());
      if (!event) continue;

      if (event.type === 'progress' && onProgress) {
        onProgress(event);
      } else if (event.type === 'result') {
        const { type, ...rest } = event;
        result = rest;
      } else if (event.type === 'error') {
        throw new Error(event.detail);
      }
    }
  }

  for (const line of buffer.split('\n')) {
    const event = parseSSELine(line.trim());
    if (!event) continue;
    if (event.type === 'result') {
      const { type, ...rest } = event;
      result = rest;
    }
  }

  return result;
}
