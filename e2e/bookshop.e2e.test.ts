import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const providerDir = process.env.PROVIDER_DIR ?? '../provider';
const { buildServer } = await import(`${providerDir}/server.ts`);

let app: ReturnType<typeof buildServer>;
let base: string;

beforeAll(async () => {
  app = buildServer();
  base = await app.listen({ port: 0, host: '127.0.0.1' });
});

afterAll(() => app.close());

const post = (path: string, body: unknown) =>
  fetch(`${base}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

describe('books', () => {
  it('returns a book', async () => {
    const res = await fetch(`${base}/books/1`);
    expect(res.status).toBe(200);
    const book = await res.json();
    expect(book.id).toBe(1);
    expect(book.title).toBe('The Pragmatic Programmer');
    expect(book.author).toBe('Andrew Hunt');
    expect(typeof book.price).toBe('number');
  });

  it('returns 404 for a missing book', async () => {
    const res = await fetch(`${base}/books/999`);
    expect(res.status).toBe(404);
  });

  it('filters books by author', async () => {
    const res = await fetch(`${base}/books?author=${encodeURIComponent('Martin Fowler')}`);
    expect(res.status).toBe(200);
    const list = await res.json();
    expect(list).toHaveLength(2);
    expect(list.every((b: { author: string }) => b.author === 'Martin Fowler')).toBe(true);
  });

  it('lists all books', async () => {
    const res = await fetch(`${base}/books`);
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(3);
  });
});

describe('orders', () => {
  it('creates an order', async () => {
    const res = await post('/orders', { bookId: 1, quantity: 2 });
    expect(res.status).toBe(201);
    const order = await res.json();
    expect(order.bookId).toBe(1);
    expect(order.quantity).toBe(2);
    expect(order.status).toBe('pending');
  });

  it('reads an order back', async () => {
    const created = await (await post('/orders', { bookId: 2, quantity: 1 })).json();
    const res = await fetch(`${base}/orders/${created.id}`);
    expect(res.status).toBe(200);
    const order = await res.json();
    expect(order.id).toBe(created.id);
    expect(order.quantity).toBe(1);
    expect(order.status).toBe('pending');
  });

  it('rejects an order with quantity 0', async () => {
    const res = await post('/orders', { bookId: 1, quantity: 0 });
    expect(res.status).toBe(400);
  });

  it('returns 404 for a missing order', async () => {
    const res = await fetch(`${base}/orders/999`);
    expect(res.status).toBe(404);
  });
});
