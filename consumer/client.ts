export type Book = { id: number; title: string; author: string; price: number; createdAt: string };
export type Order = { id: number; bookId: number; quantity: number; status: string };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export class BookshopClient {
  constructor(private baseUrl: string) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, init);
    const body = await res.json();
    if (!res.ok) throw new ApiError(res.status, body.error);
    return body as T;
  }

  getBook(id: number) {
    return this.request<Book>(`/books/${id}`);
  }

  listBooksByAuthor(author: string) {
    return this.request<Book[]>(`/books?author=${encodeURIComponent(author)}`);
  }

  createOrder(bookId: number, quantity: number) {
    return this.request<Order>('/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ bookId, quantity }),
    });
  }
}

export function formatBook(book: Book): string {
  return `${book.title} by ${book.author}: ${(book.price / 100).toFixed(2)}`;
}
