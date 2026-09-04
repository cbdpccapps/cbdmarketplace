export type AppBindings = {
  DB: D1Database;
  BUCKET: R2Bucket;
  APIFY_API_TOKEN?: string;
  APIFY_LISTING_IMPORT_ACTOR_ID?: string;
  GOOGLE_SHEETS_WEBHOOK_URL?: string;
  BACKUP_PASSPHRASE?: string;
};

declare global {
  var __CBD_APP_BINDINGS__: AppBindings | undefined;
  var __CBD_EXECUTION_CONTEXT__: { waitUntil(promise: Promise<unknown>): void } | undefined;
}

export function setRuntimeEnv(bindings: AppBindings) {
  globalThis.__CBD_APP_BINDINGS__ = bindings;
}

export function setRuntimeContext(context: { waitUntil(promise: Promise<unknown>): void }) {
  globalThis.__CBD_EXECUTION_CONTEXT__ = context;
}

export function runInBackground(promise: Promise<unknown>) {
  const context = globalThis.__CBD_EXECUTION_CONTEXT__;
  if (context) context.waitUntil(promise);
  else void promise.catch(() => undefined);
}

export function getRuntimeEnv() {
  const bindings = globalThis.__CBD_APP_BINDINGS__;
  if (!bindings?.DB || !bindings?.BUCKET) {
    throw new Error("CBD storage bindings are unavailable.");
  }
  return bindings;
}
