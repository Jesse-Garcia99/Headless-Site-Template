// Form submission handling — validation, spam filtering, storage.
// The validation rules mirror vizer/src/vizer/form-submissions.ts in the Vizer repo;
// keep them in sync manually until the schema is shared as a package.
// shortcut: duplicated validation logic, upgrade to a shared package when a third consumer appears.

import contactForm from "../src/content/forms/contact.json" with { type: "json" };

type FormField = {
  name: string;
  label?: string;
  type: "text" | "email" | "tel" | "textarea" | "select" | "checkbox";
  required?: boolean;
  placeholder?: string;
  options?: string;
};

type FormDef = {
  slug: string;
  title: string;
  successMessage?: string;
  fields: FormField[];
};

// Forms are static content — bundle every definition at deploy time. Adding a form
// means adding a JSON file and one import line here.
const forms: Record<string, FormDef> = {
  contact: contactForm as FormDef,
};

function validateOne(field: FormField, raw: unknown): string | null {
  const value = typeof raw === "string" ? raw.trim() : raw;
  const empty = value === undefined || value === null || value === "";

  if (empty) return field.required ? "Required" : null;
  if (field.type === "checkbox") return null;

  if (typeof value !== "string") return "Invalid value";
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Invalid email";
  if (field.type === "tel" && !/^[+()\-\s\d.]{7,}$/.test(value)) return "Invalid phone number";
  if (field.type === "select" && field.options) {
    const allowed = field.options.split(",").map((o) => o.trim()).filter(Boolean);
    if (allowed.length && !allowed.includes(value)) return "Invalid option";
  }
  if (value.length > 10_000) return "Too long";
  return null;
}

type KVNamespaceLike = {
  put(key: string, value: string): Promise<void>;
};

export type FormEnv = {
  FORM_SUBMISSIONS?: KVNamespaceLike;
  /** Optional webhook called with the submission JSON (Zapier, Mini Data, etc). */
  FORM_WEBHOOK_URL?: string;
};

function json(data: unknown, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");
  return new Response(JSON.stringify(data), { ...init, headers });
}

export async function handleFormSubmission(request: Request, env: FormEnv, slug: string): Promise<Response> {
  const form = forms[slug];
  if (!form) return json({ error: "Unknown form" }, { status: 404 });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, { status: 405 });

  let payload: { data?: Record<string, unknown>; _gotcha?: string };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Honeypot: real users never fill the hidden field. Silently accept and discard so
  // bots can't tell they were filtered.
  if (payload._gotcha || payload.data?._gotcha) return json({ ok: true });

  const data = payload.data ?? {};
  const errors: Record<string, string> = {};
  const clean: Record<string, string | boolean> = {};

  for (const field of form.fields) {
    const error = validateOne(field, data[field.name]);
    if (error) errors[field.name] = error;
    else if (data[field.name] !== undefined) {
      const raw = data[field.name];
      clean[field.name] = field.type === "checkbox" ? raw === true || raw === "on" || raw === "true" : String(raw).trim();
    }
  }

  if (Object.keys(errors).length) return json({ error: "Validation failed", fields: errors }, { status: 422 });

  const record = {
    id: crypto.randomUUID(),
    formSlug: slug,
    submittedAt: new Date().toISOString(),
    data: clean,
  };

  if (!env.FORM_SUBMISSIONS) {
    // Accepting without storage would lose the submission — fail honestly instead.
    return json({ error: "Form storage is not configured" }, { status: 500 });
  }

  await env.FORM_SUBMISSIONS.put(`submission:${slug}:${record.submittedAt}:${record.id}`, JSON.stringify(record));

  if (env.FORM_WEBHOOK_URL) {
    try {
      const hook = await fetch(env.FORM_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      if (!hook.ok) {
        await env.FORM_SUBMISSIONS.put(`undelivered:${record.id}`, JSON.stringify({ record, status: hook.status }));
      }
    } catch {
      await env.FORM_SUBMISSIONS.put(`undelivered:${record.id}`, JSON.stringify({ record, status: 0 }));
    }
  }

  return json({ ok: true, message: form.successMessage ?? "Submitted" });
}
