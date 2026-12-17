import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { app, createUser, PASSWORD, resetDb } from './helpers';

beforeAll(resetDb);

const signup = { name: 'Ada Obi', email: 'Ada@Example.com', phone: '0803 123 4567', password: 'Password123', confirmPassword: 'Password123' };

describe('POST /auth/signup', () => {
  it('creates a customer, sets an httpOnly cookie and never returns the hash', async () => {
    const res = await request(app).post('/auth/signup').send({ ...signup, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ email: 'ada@example.com', role: 'CUSTOMER', phone: '+2348031234567' });
    expect(res.body.data.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
    expect(res.headers['set-cookie'][0]).toMatch(/orderhub_token=.+HttpOnly/i);
  });

  it('rejects a duplicate email with 409', async () => {
    const res = await request(app).post('/auth/signup').send(signup);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('rejects invalid input with 400 and field details', async () => {
    const res = await request(app).post('/auth/signup').send({ ...signup, email: 'bad', password: 'short', confirmPassword: 'x' });
    expect(res.status).toBe(400);
    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['email', 'password']));
  });
});

describe('POST /auth/login and GET /auth/me', () => {
  it('logs in and returns the user from /auth/me', async () => {
    const user = await createUser('STAFF');
    const agent = request.agent(app);
    const login = await agent.post('/auth/login').send({ email: user.email, password: PASSWORD });
    expect(login.status).toBe(200);
    const me = await agent.get('/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.data).toMatchObject({ id: user.id, role: 'STAFF' });
    expect(me.body.data.passwordHash).toBeUndefined();
  });

  it('uses the same 401 message for a wrong password and an unknown email', async () => {
    const user = await createUser();
    const wrong = await request(app).post('/auth/login').send({ email: user.email, password: 'nope12345' });
    const unknown = await request(app).post('/auth/login').send({ email: 'ghost@test.ng', password: 'nope12345' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('rejects deactivated accounts', async () => {
    const user = await createUser('CUSTOMER', { isActive: false });
    const res = await request(app).post('/auth/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(401);
  });

  it('returns 401 from /auth/me without a cookie or with a forged token', async () => {
    expect((await request(app).get('/auth/me')).status).toBe(401);
    const forged = await request(app).get('/auth/me').set('Cookie', 'orderhub_token=not.a.jwt');
    expect(forged.status).toBe(401);
  });

  it('logout clears the cookie', async () => {
    const user = await createUser();
    const agent = request.agent(app);
    await agent.post('/auth/login').send({ email: user.email, password: PASSWORD });
    const out = await agent.post('/auth/logout');
    expect(out.status).toBe(204);
    expect((await agent.get('/auth/me')).status).toBe(401);
  });
});
