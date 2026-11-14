import { access, cp, mkdir, rm, readdir, readFile } from "node:fs/promises";
import { resolve, relative, extname } from "node:path";
import type { Plugin } from "vite";

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

// Packages Sites metadata and migrations after Vite finishes compiling.
export function sites(): Plugin {
  let root = process.cwd();
  let isBuild = false;

  return {
    name: "sites",
    configResolved(config) {
      root = config.root;
      isBuild = config.command === "build";
    },
    resolveId(id) { if (id === 'virtual:cbd-studio-assets') return '\0cbd-studio-assets'; },
    async load(id) {
      if (id !== '\0cbd-studio-assets') return;
      const directory = resolve(root, 'public/cbd-studio');
      const assets: Record<string, {type:string; base64:string}> = {};
      const types: Record<string,string> = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'};
      async function walk(dir:string) {
        for (const entry of await readdir(dir,{withFileTypes:true})) {
          const file=resolve(dir,entry.name);
          if(entry.isDirectory()) await walk(file);
          else assets['/cbd-studio/'+relative(directory,file).replaceAll('\\','/')]={type:types[extname(file)]||'application/octet-stream',base64:(await readFile(file)).toString('base64')};
        }
      }
      await walk(directory);
      return 'export default '+JSON.stringify(assets)+';';
    },
    async closeBundle() {
      if (!isBuild) return;
      // These files are served by the authenticated Worker, never as public assets.
      await rm(resolve(root, 'dist/client/cbd-studio'), {recursive:true,force:true});
      const outputDirectory = resolve(root, "dist", ".openai");
      const hostingConfig = resolve(root, ".openai", "hosting.json");
      const drizzleSource = resolve(root, "drizzle");

      await rm(outputDirectory, { recursive: true, force: true });
      await mkdir(outputDirectory, { recursive: true });

      if (await exists(hostingConfig)) {
        await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));
      }
      if (await exists(drizzleSource)) {
        await cp(drizzleSource, resolve(outputDirectory, "drizzle"), {
          recursive: true,
        });
      }
    },
  };
}
