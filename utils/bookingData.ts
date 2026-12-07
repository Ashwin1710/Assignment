import { BookingPayload } from '../api/types';

export function buildBookingPayload(
  overrides: Partial<BookingPayload> = {},
): BookingPayload {
  const uniqueId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    firstname: `TestUser-${uniqueId}`,
    lastname: 'Automation',
    totalprice: 250,
    depositpaid: true,
    bookingdates: {
      checkin: '2026-06-01',
      checkout: '2026-06-10',
    },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
