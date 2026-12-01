export type Book = { id: number; title: string; author: string; price: number; createdAt: string };

export const books: Book[] = [
  { id: 1, title: 'The Pragmatic Programmer', author: 'Andrew Hunt', price: 3999, createdAt: '2024-01-15T09:30:00.000Z' },
  { id: 2, title: 'Refactoring', author: 'Martin Fowler', price: 4499, createdAt: '2024-02-01T10:00:00.000Z' },
  { id: 3, title: 'Patterns of Enterprise Application Architecture', author: 'Martin Fowler', price: 5299, createdAt: '2024-03-10T12:15:00.000Z' },
];
