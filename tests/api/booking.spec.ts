import { expect, test } from '@playwright/test';
import { BookingClient } from '../../api/BookingClient';
import { BookingPayload } from '../../api/types';
import { testConfig } from '../../config/testConfig';
import { buildBookingPayload } from '../../utils/bookingData';

function expectBookingStructure(body: BookingPayload): void {
  expect(typeof body.firstname).toBe('string');
  expect(typeof body.lastname).toBe('string');
  expect(typeof body.totalprice).toBe('number');
  expect(typeof body.depositpaid).toBe('boolean');
  expect(body.bookingdates).toEqual(
    expect.objectContaining({
      checkin: expect.any(String),
      checkout: expect.any(String),
    }),
  );
}

test.describe('Restful-Booker API', () => {
  let client: BookingClient;
  let authToken: string;
  const createdIds: number[] = [];

  test.beforeEach(async ({ request }) => {
    client = new BookingClient(request);
    authToken = await client.createToken(
      testConfig.apiCredentials.username,
      testConfig.apiCredentials.password,
    );
  });

  test.afterEach(async () => {
    while (createdIds.length > 0) {
      const id = createdIds.pop()!;
      await client.deleteBooking(id, authToken);
    }
  });

  test('@smoke creates a booking and retrieves it by ID', async () => {
    const payload = buildBookingPayload({ additionalneeds: 'Late Checkout' });

    const created = await client.createBooking(payload);
    createdIds.push(created.bookingid);

    expect(typeof created.bookingid).toBe('number');
    expect(created.bookingid).toBeGreaterThan(0);
    expectBookingStructure(created.booking);
    expect(created.booking).toEqual(payload);

    const getRes = await client.getBooking(created.bookingid);
    expect(getRes.status()).toBe(200);
    const fetched = (await getRes.json()) as BookingPayload;
    expectBookingStructure(fetched);
    expect(fetched).toEqual(payload);
  });

  test('@smoke updates an existing booking with PUT and PATCH', async () => {
    const initial = buildBookingPayload();
    const created = await client.createBooking(initial);
    createdIds.push(created.bookingid);

    const putPayload = buildBookingPayload({
      firstname: 'UpdatedFirst',
      lastname: 'UpdatedLast',
      totalprice: 420,
      depositpaid: false,
      bookingdates: { checkin: '2026-07-01', checkout: '2026-07-05' },
      additionalneeds: 'Dinner',
    });

    const putRes = await client.updateBooking(created.bookingid, putPayload, authToken);
    expect(putRes.status()).toBe(200);
    const putBody = (await putRes.json()) as BookingPayload;
    expectBookingStructure(putBody);
    expect(putBody).toEqual(putPayload);

    const patchRes = await client.partialUpdateBooking(
      created.bookingid,
      { firstname: 'PatchedFirst', totalprice: 515 },
      authToken,
    );
    expect(patchRes.status()).toBe(200);
    const patchBody = (await patchRes.json()) as BookingPayload;
    expectBookingStructure(patchBody);
    expect(patchBody).toEqual({
      ...putPayload,
      firstname: 'PatchedFirst',
      totalprice: 515,
    });
  });

  test('@smoke deletes a booking and verifies it no longer exists', async () => {
    const payload = buildBookingPayload();
    const created = await client.createBooking(payload);

    // Restful-Booker documents 201 Created as the success code for DELETE /booking/:id
    const deleteRes = await client.deleteBooking(created.bookingid, authToken);
    expect(deleteRes.status()).toBe(201);

    const getAfterDelete = await client.getBooking(created.bookingid);
    expect(getAfterDelete.status()).toBe(404);
  });

  test('@regression rejects invalid booking payload', async () => {
    // Missing required fields triggers an unhandled 500 on Restful-Booker (documented in README)
    const missingFieldsRes = await client.createBookingRaw({ firstname: 'Incomplete' });
    expect(missingFieldsRes.status()).toBeGreaterThanOrEqual(400);
  });

  test('@regression handles missing booking IDs across GET, PUT, and DELETE', async () => {
    const nonExistentId = 999_999_999;

    const getRes = await client.getBooking(nonExistentId);
    expect(getRes.status()).toBe(404);

    // Restful-Booker returns 405 Method Not Allowed for PUT/DELETE on non-existent IDs
    const putRes = await client.updateBooking(nonExistentId, buildBookingPayload(), authToken);
    expect(putRes.status()).toBe(405);

    const deleteRes = await client.deleteBooking(nonExistentId, authToken);
    expect(deleteRes.status()).toBe(405);
  });

  test('@regression enforces authentication on protected operations and bad credentials', async () => {
    const badAuthRes = await client.authRaw('admin', 'wrong-password');
    expect(badAuthRes.status()).toBe(200);
    const badAuthBody = (await badAuthRes.json()) as { reason?: string; token?: string };
    expect(badAuthBody.reason).toBe('Bad credentials');
    expect(badAuthBody.token).toBeUndefined();

    const created = await client.createBooking(buildBookingPayload());
    createdIds.push(created.bookingid);

    const putNoAuth = await client.updateBooking(created.bookingid, buildBookingPayload());
    expect(putNoAuth.status()).toBe(403);

    const patchBadToken = await client.partialUpdateBooking(
      created.bookingid,
      { firstname: 'Unauthorized' },
      'invalid-token',
    );
    expect(patchBadToken.status()).toBe(403);

    const deleteNoAuth = await client.deleteBooking(created.bookingid);
    expect(deleteNoAuth.status()).toBe(403);
  });
});
