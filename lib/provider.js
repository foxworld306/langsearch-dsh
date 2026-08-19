/** LangSearch implementation of the DeepSeek Harness web search provider. */
import { WebError } from '@deepseek-ai/dsh-web';
import { LangSearchClient, LangSearchClientError } from './client.js';

/** Stable provider id selected through `ctx.web` (`web.searchProvider: langsearch`). */
export const LANGSEARCH_PROVIDER_ID = 'langsearch';

/** Map a validated LangSearch result into the provider-neutral web source. */
export function mapLangSearchResult(result) {
  const title = result.title?.trim() ?? '';
  const snippet = result.snippet?.trim() ?? '';
  return {
    url: result.url,
    ...title.length > 0 ? { title } : {},
    ...snippet.length > 0 ? { snippet } : {},
    ...result.publishedAt !== undefined ? { publishedAt: result.publishedAt } : {},
  };
}

/** Search provider backed by the shared LangSearch HTTP client. */
export class LangSearchProvider {
  /** The seam enforces `request.maxResults` on the way back; the provider only
   * applies it as a request-layer optimization (the API's own 1-10 bound). */
  client;
  id = LANGSEARCH_PROVIDER_ID;
  constructor(client) {
    this.client = client;
  }
  available() {
    return this.client.available();
  }
  async search(request, signal) {
    try {
      const { results } = await this.client.search({
        query: request.query,
        ...request.maxResults === undefined ? {} : { count: request.maxResults },
        summary: false,
      }, signal);
      return {
        sources: results.map(mapLangSearchResult),
        truncated: false,
      };
    } catch (error) {
      if (error instanceof LangSearchClientError && error.kind === 'aborted') {
        throw new WebError('LangSearch search aborted', 'WEB_ABORTED', { cause: error });
      }
      throw new WebError(error instanceof Error ? error.message : `LangSearch search failed: ${String(error)}`, 'WEB_PROVIDER_ERROR', { cause: error });
    }
  }
}
