export type AppBindings = {
  DB: D1Database;
  BUCKET: R2Bucket;
  APIFY_API_TOKEN?: string;
  APIFY_LISTING_IMPORT_ACTOR_ID?: string;
  GOOGLE_SHEETS_WEBHOOK_URL?: string;
  BACKUP_PASSPHRASE?: string;
  /** Secret bearer token for the read-only Claude connector at /api/mcp. */
  MCP_ACCESS_TOKEN?: string;
  /** Profile name whose view of the marketplace the connector receives. */
  MCP_PROFILE_NAME?: string;
  LISTING_EDITOR_PROFILE_IDS?: string;
  ADMIN_PROFILE_IDS?: string;
  ADMIN_ACCESS_CODE?: string;
  COMBINED_PROFILE_NAME?: string;
  COMBINED_PROFILE_ALIAS?: string;
  LISTING_UPLOADER_LABELS?: string;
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
