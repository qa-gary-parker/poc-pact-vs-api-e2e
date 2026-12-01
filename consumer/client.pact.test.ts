import { MatchersV3, PactV4 } from '@pact-foundation/pact';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ApiError, BookshopClient, formatBook } from './client.ts';

const { integer, like, regex, eachLike } = MatchersV3;
const iso = regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/, '2024-01-15T09:30:00.000Z');

const bookShape = {
  id: integer(1),
  title: like('The Pragmatic Programmer'),
  author: like('Andrew Hunt'),
  price: integer(3999),
  createdAt: iso,
};

const pact = new PactV4({
  consumer: 'storefront',
  provider: 'bookshop',
  dir: resolve(import.meta.dirname, '../pacts'),
  logLevel: 'warn',
});

describe('storefront client against the bookshop contract', () => {
  it('gets a book', async () => {
    await pact
      .addInteraction()
      .given('book 1 exists')
      .uponReceiving('a request for book 1')
      .withRequest('GET', '/books/1')
      .willRespondWith(200, (b) => b.jsonBody(bookShape))
      .executeTest(async (mock) => {
        const book = await new BookshopClient(mock.url).getBook(1);
        expect(formatBook(book)).toBe('The Pragmatic Programmer by Andrew Hunt: 39.99');
      });
  });

  it('gets a 404 for a missing book', async () => {
    await pact
      .addInteraction()
      .given('book 999 does not exist')
      .uponReceiving('a request for book 999')
      .withRequest('GET', '/books/999')
      .willRespondWith(404, (b) => b.jsonBody({ error: like('Book not found') }))
      .executeTest(async (mock) => {
        const err = await new BookshopClient(mock.url).getBook(999).catch((e) => e);
        expect(err).toBeInstanceOf(ApiError);
        expect(err.status).toBe(404);
        expect(err.message).toBe('Book not found');
      });
  });

  it('lists books by author', async () => {
    await pact
      .addInteraction()
      .given('books by Martin Fowler exist')
      .uponReceiving('a request for books by Martin Fowler')
      .withRequest('GET', '/books', (b) => b.query({ author: 'Martin Fowler' }))
      .willRespondWith(200, (b) => b.jsonBody(eachLike(bookShape)))
      .executeTest(async (mock) => {
        const list = await new BookshopClient(mock.url).listBooksByAuthor('Martin Fowler');
        expect(list.length).toBeGreaterThan(0);
      });
  });

  it('creates an order', async () => {
    await pact
      .addInteraction()
      .given('book 1 exists')
      .uponReceiving('a request to order 2 copies of book 1')
      .withRequest('POST', '/orders', (b) => b.jsonBody({ bookId: 1, quantity: 2 }))
      .willRespondWith(201, (b) =>
        b.jsonBody({ id: integer(1), bookId: integer(1), quantity: integer(2), status: like('pending') }),
      )
      .executeTest(async (mock) => {
        const order = await new BookshopClient(mock.url).createOrder(1, 2);
        expect(order.id).toBe(1);
      });
  });
});
