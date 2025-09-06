declare module '@tavily/core' {
  export default class TavilyClient {
    constructor(apiKey: string);
    search(query: string, options?: any): Promise<any>;
  }
}
