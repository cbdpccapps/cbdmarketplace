import { requireProfile } from "@/lib/auth";
import { getRuntimeEnv } from "@/lib/runtime-env";
import {isGooglePhotosLink,importGooglePhotos} from '@/lib/google-photos-import';

const supportedHosts = ["facebook.com", "fb.watch", "lamudi.com.ph", "dotproperty.com.ph"];

const GENERAL_LISTING_PAGE_FUNCTION = `async function pageFunction(context) {
  const { document, request } = context;
  const content = (selector) => document.querySelector(selector)?.textContent?.replace(/\\s+/g, " ").trim() || "";
  const meta = (property) => document.querySelector(\`meta[property="\${property}"], meta[name="\${property}"]\`)?.getAttribute("content")?.trim() || "";
  const candidates = [
    content("[class*='description']"),
    content("[class*='details']"),
    content("[class*='overview']"),
    content("main"),
    content("article"),
    meta("description"),
    meta("og:description"),
  ].filter(Boolean).sort((a, b) => b.length - a.length);
  const images = Array.from(document.images)
    .map((image) => image.currentSrc || image.src)
    .filter((source) => source && source.startsWith("http"));
  return {
    sourceUrl: request.url,
    title: content("h1") || meta("og:title") || document.title,
    description: candidates[0]?.slice(0, 12000) || "",
    location: content("[class*='location']") || content("[class*='address']"),
    price: content("[class*='price']"),
    images: [meta("og:image"), ...images].filter(Boolean).slice(0, 20),
  };
}`;

function supportedUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && supportedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

function textValue(item: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function collectImages(item: Record<string, unknown>) {
  const results = new Set<string>();
  const visit = (value: unknown, depth = 0) => {
    if (depth > 4 || value == null) return;
    if (typeof value === "string") {
      try {
        const url = new URL(value);
        if (url.protocol === "https:" && /\.(?:jpe?g|png|webp)(?:$|\?)/i.test(url.toString())) results.add(url.toString());
      } catch { /* Ignore non-URL strings. */ }
      return;
    }
    if (Array.isArray(value)) return value.forEach((entry) => visit(entry, depth + 1));
    if (typeof value === "object") {
      const record = value as Record<string, unknown>;
      ["url", "src", "imageUrl", "fullUrl", "thumbnailUrl"].forEach((key) => visit(record[key], depth + 1));
      ["images", "photos", "media", "attachments", "pictures"].forEach((key) => visit(record[key], depth + 1));
    }
  };
  ["images", "photos", "imageUrls", "media", "attachments", "pictures", "image", "photo"].forEach((key) => visit(item[key]));
  return Array.from(results).slice(0, 12);
}

export async function POST(request: Request) {
  try {
    await requireProfile(request);
    const payload = await request.json() as { url?: string };
    const url = String(payload.url || "").trim();
    if(isGooglePhotosLink(url)){
      try{return Response.json(await importGooglePhotos(url));}catch(error){return Response.json({error:error instanceof Error?error.message:'Unable to import Google Photos album.'},{status:422});}
    }
    if (!supportedUrl(url)) return Response.json({ error: "Use a public Google Photos album, Facebook, Lamudi or DotProperty listing link." }, { status: 400 });

    const env = getRuntimeEnv();
    if (!env.APIFY_API_TOKEN) {
      return Response.json({ error: "Listing-link import is ready, but the Apify API token must be connected in Settings first." }, { status: 503 });
    }

    const hostname = new URL(url).hostname;
    const isFacebook = hostname === "fb.watch" || hostname === "facebook.com" || hostname.endsWith(".facebook.com");
    const actorId = env.APIFY_LISTING_IMPORT_ACTOR_ID || (isFacebook ? "apify~facebook-posts-scraper" : "apify~web-scraper");
    const actorInput = isFacebook
      ? { startUrls: [{ url }], resultsLimit: 1 }
      : {
          startUrls: [{ url }],
          pageFunction: GENERAL_LISTING_PAGE_FUNCTION,
          proxyConfiguration: { useApifyProxy: true },
          maxPagesPerCrawl: 1,
          maxResultsPerCrawl: 1,
          maxRequestRetries: 2,
          maxScrollHeightPixels: 2500,
        };
    const endpoint = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?clean=true&format=json`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { authorization: `Bearer ${env.APIFY_API_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify(actorInput),
    });
    if (!response.ok) return Response.json({ error: "The connected importer could not read this page. Confirm that the link is public and try again." }, { status: 502 });
    const payloadResult = await response.json() as unknown;
    const items = Array.isArray(payloadResult) ? payloadResult : typeof payloadResult === "object" && payloadResult ? ((payloadResult as { items?: unknown[] }).items ?? [payloadResult]) : [];
    const item = items[0] as Record<string, unknown> | undefined;
    if (!item) return Response.json({ error: "No listing content was found at this link." }, { status: 404 });

    const title = textValue(item, "title", "name", "headline");
    const description = textValue(item, "text", "description", "postText", "caption", "body", "content");
    const location = textValue(item, "location", "address", "city");
    const price = textValue(item, "price", "priceText", "formattedPrice");
    const rawText = [title, location && `Location: ${location}`, price && `Price: ${price}`, description].filter(Boolean).join("\n\n");
    return Response.json({ title, rawText, images: collectImages(item), sourceUrl: url });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to import this listing link." }, { status: 500 });
  }
}
