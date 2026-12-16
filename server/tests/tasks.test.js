const { describe, it, before, after, afterEach, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Task = require('../src/models/Task');

let mongo;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterEach(async () => {
  await Task.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe('Health', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  });
});

describe('POST /api/tasks', () => {
  it('creates a task with defaults and saves it to the database', async () => {
    const res = await request(app).post('/api/tasks').send({ title: 'Write README' });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'Write README');
    assert.equal(res.body.status, 'todo');
    assert.equal(res.body.priority, 'medium');

    const inDb = await Task.findById(res.body._id);
    assert.ok(inDb);
    assert.equal(inDb.title, 'Write README');
  });

  it('rejects a missing title with 400 and a field error', async () => {
    const res = await request(app).post('/api/tasks').send({ description: 'no title' });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors.title, 'Title is required');
  });

  it('rejects an invalid status and priority', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Bad enum', status: 'later', priority: 'urgent' });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.status);
    assert.ok(res.body.errors.priority);
  });

  it('rejects an invalid dueDate', async () => {
    const res = await request(app).post('/api/tasks').send({ title: 'Bad date', dueDate: 'nope' });
    assert.equal(res.status, 400);
  });

  it('ignores fields the client may not set', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const res = await request(app).post('/api/tasks').send({ title: 'Safe task', _id: fakeId });
    assert.equal(res.status, 201);
    assert.notEqual(res.body._id, fakeId);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": ');
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Malformed JSON/);
  });
});

describe('GET /api/tasks', () => {
  beforeEach(async () => {
    await Task.create([
      { title: 'Buy groceries', priority: 'low', status: 'todo' },
      { title: 'Fix login bug', priority: 'high', status: 'in-progress' },
      { title: 'Deploy app', priority: 'high', status: 'done', description: 'Ship to prod' },
    ]);
  });

  it('lists all tasks', async () => {
    const res = await request(app).get('/api/tasks');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 3);
  });

  it('filters by status and priority', async () => {
    const res = await request(app).get('/api/tasks?status=done&priority=high');
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].title, 'Deploy app');
  });

  it('searches title and description case-insensitively', async () => {
    const res = await request(app).get('/api/tasks?search=PROD');
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].title, 'Deploy app');
  });

  it('treats regex characters in search literally', async () => {
    const res = await request(app).get('/api/tasks?search=.*');
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 0);
  });

  it('rejects an invalid status filter', async () => {
    const res = await request(app).get('/api/tasks?status=bogus');
    assert.equal(res.status, 400);
  });

  it('returns counts per status from /stats', async () => {
    const res = await request(app).get('/api/tasks/stats');
    assert.deepEqual(res.body, { total: 3, todo: 1, 'in-progress': 1, done: 1 });
  });
});

describe('Single task routes', () => {
  let task;
  beforeEach(async () => {
    task = await Task.create({ title: 'Original title' });
  });

  it('gets a task by id', async () => {
    const res = await request(app).get(`/api/tasks/${task._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Original title');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/tasks/123');
    assert.equal(res.status, 400);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get(`/api/tasks/${new mongoose.Types.ObjectId()}`);
    assert.equal(res.status, 404);
  });

  it('updates a task and persists the change', async () => {
    const res = await request(app).put(`/api/tasks/${task._id}`).send({ status: 'done' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'done');
    assert.equal((await Task.findById(task._id)).status, 'done');
  });

  it('runs validators on update', async () => {
    const res = await request(app).put(`/api/tasks/${task._id}`).send({ title: 'x' });
    assert.equal(res.status, 400);
    assert.match(res.body.errors.title, /at least 3/);
  });

  it('rejects an update with no valid fields', async () => {
    const res = await request(app).put(`/api/tasks/${task._id}`).send({ foo: 'bar' });
    assert.equal(res.status, 400);
  });

  it('deletes a task', async () => {
    const res = await request(app).delete(`/api/tasks/${task._id}`);
    assert.equal(res.status, 200);
    assert.equal(await Task.findById(task._id), null);
  });

  it('returns 404 when deleting a missing task', async () => {
    const res = await request(app).delete(`/api/tasks/${new mongoose.Types.ObjectId()}`);
    assert.equal(res.status, 404);
  });
});

describe('Unknown routes', () => {
  it('returns 404 JSON', async () => {
    const res = await request(app).get('/api/nope');
    assert.equal(res.status, 404);
    assert.match(res.body.message, /Route not found/);
  });
});
