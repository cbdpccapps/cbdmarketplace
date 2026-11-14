/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import studioAssets from 'virtual:cbd-studio-assets';
import { getSessionProfile } from '../lib/auth';
import handler from "vinext/server/app-router-entry";
import { setRuntimeContext, setRuntimeEnv } from "../lib/runtime-env";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  BUCKET: R2Bucket;
  APIFY_API_TOKEN?: string;
  APIFY_LISTING_IMPORT_ACTOR_ID?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    setRuntimeEnv(env);
    setRuntimeContext(ctx);
    const url = new URL(request.url);

    if (url.pathname === '/cbd-studio' || url.pathname.startsWith('/cbd-studio/')) {
      if (!(await getSessionProfile(request))) return new Response(null, {status:302,headers:{location:'/', 'cache-control':'private, no-store'}});
      const key=url.pathname === '/cbd-studio' || url.pathname === '/cbd-studio/' ? '/cbd-studio/index.html' : url.pathname;
      const asset=studioAssets[key];
      if(!asset) return new Response('Not found',{status:404});
      if(request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed',{status:405});
      const bytes=Uint8Array.from(atob(asset.base64),c=>c.charCodeAt(0));
      return new Response(request.method === 'HEAD' ? null : bytes,{headers:{'content-type':asset.type,'cache-control':'private, no-store','x-content-type-options':'nosniff'}});
    }

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;
