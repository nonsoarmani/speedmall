import app from '../../api/app';
import type { Env } from '../../api/types';

// Cloudflare Pages Function: every /api/* request is handled by the Hono app in /api.
export const onRequest: PagesFunction<Env> = (ctx) => app.fetch(ctx.request, ctx.env, ctx as unknown as ExecutionContext);
