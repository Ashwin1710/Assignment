import { APIRequestContext, APIResponse, expect } from '@playwright/test';
import { BookingPayload, CreatedBookingResponse } from './types';

/** Reusable API client wrapping Restful-Booker endpoints. */
export class BookingClient {
  constructor(private readonly request: APIRequestContext) {}

  async ping(): Promise<APIResponse> {
    return this.request.get('/ping');
  }

  async authRaw(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/auth', {
      data: { username, password },
    });
  }

  async createToken(username: string, password: string): Promise<string> {
    const response = await this.authRaw(username, password);
    expect(response.status()).toBe(200);
    const body = (await response.json()) as { token?: string };
    expect(body.token).toBeTruthy();
    return body.token!;
  }

  async createBookingRaw(payload: unknown): Promise<APIResponse> {
    return this.request.post('/booking', {
      data: payload,
    });
  }

  async createBooking(payload: BookingPayload): Promise<CreatedBookingResponse> {
    const response = await this.createBookingRaw(payload);
    expect(response.status()).toBe(200);
    return (await response.json()) as CreatedBookingResponse;
  }

  async getBooking(bookingId: number): Promise<APIResponse> {
    return this.request.get(`/booking/${bookingId}`);
  }

  async updateBooking(
    bookingId: number,
    payload: BookingPayload,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.put(`/booking/${bookingId}`, {
      headers: token ? { Cookie: `token=${token}` } : undefined,
      data: payload,
    });
  }

  async partialUpdateBooking(
    bookingId: number,
    payload: Partial<BookingPayload>,
    token?: string,
  ): Promise<APIResponse> {
    return this.request.patch(`/booking/${bookingId}`, {
      headers: token ? { Cookie: `token=${token}` } : undefined,
      data: payload,
    });
  }

  async deleteBooking(bookingId: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${bookingId}`, {
      headers: token ? { Cookie: `token=${token}` } : undefined,
    });
  }
}
