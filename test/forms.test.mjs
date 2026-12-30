import { test } from "node:test";
import assert from "node:assert/strict";

const { handleFormSubmission } = await import(new URL("../worker/forms.ts", import.meta.url).pathname);

function mockEnv() {
  const store = new Map();
  return {
    store,
    FORM_SUBMISSIONS: {
      put: async (key, value) => { store.set(key, value); },
    },
  };
}

function post(body) {
  return new Request("https://x/api/forms/contact/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

test("valid submission is stored", async () => {
  const env = mockEnv();
  const res = await handleFormSubmission(post({ data: { name: "Jane", email: "j@x.co", subject: "Press", message: "hi" } }), env, "contact");
  assert.equal(res.status, 200);
  assert.equal(env.store.size, 1);
  const record = JSON.parse([...env.store.values()][0]);
  assert.equal(record.data.name, "Jane");
  assert.equal(record.formSlug, "contact");
});

test("invalid email rejected with 422", async () => {
  const env = mockEnv();
  const res = await handleFormSubmission(post({ data: { name: "J", email: "bad", subject: "Press", message: "x" } }), env, "contact");
  assert.equal(res.status, 422);
  assert.equal(env.store.size, 0);
});

test("honeypot silently accepted but not stored", async () => {
  const env = mockEnv();
  const res = await handleFormSubmission(post({ data: { _gotcha: "spam", name: "Bot" } }), env, "contact");
  assert.equal(res.status, 200);
  assert.equal(env.store.size, 0);
});

test("unknown form 404s; missing storage fails honestly", async () => {
  const res404 = await handleFormSubmission(post({ data: {} }), mockEnv(), "nope");
  assert.equal(res404.status, 404);
  const res500 = await handleFormSubmission(post({ data: { name: "J", email: "j@x.co", subject: "Press", message: "x" } }), {}, "contact");
  assert.equal(res500.status, 500);
});
