import Fastify from 'fastify';
import { books } from './data.ts';

type Order = { id: number; bookId: number; quantity: number; status: string; createdAt: string };

export function buildServer() {
  const app = Fastify();
  const orders = new Map<number, Order>();
  let nextOrderId = 1;

  app.get('/books', async (req) => {
    const { author } = req.query as { author?: string };
    return author ? books.filter((b) => b.author === author) : books;
  });

  app.get('/books/:id', async (req, reply) => {
    const book = books.find((b) => b.id === Number((req.params as { id: string }).id));
    if (!book) return reply.code(404).send({ error: 'Book not found' });
    return book;
  });

  app.post('/orders', async (req, reply) => {
    const body = req.body as { bookId?: number; quantity?: number } | undefined;
    if (!body || typeof body.bookId !== 'number' || typeof body.quantity !== 'number' || body.quantity < 1) {
      return reply.code(400).send({ error: 'Invalid order' });
    }
    if (!books.some((b) => b.id === body.bookId)) return reply.code(404).send({ error: 'Book not found' });
    const order: Order = {
      id: nextOrderId++,
      bookId: body.bookId,
      quantity: body.quantity,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    orders.set(order.id, order);
    return reply.code(201).send(order);
  });

  app.get('/orders/:id', async (req, reply) => {
    const order = orders.get(Number((req.params as { id: string }).id));
    if (!order) return reply.code(404).send({ error: 'Order not found' });
    return order;
  });

  return app;
}
