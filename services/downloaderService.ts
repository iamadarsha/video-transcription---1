// Uses Cobalt Tools API (https://github.com/imputnet/cobalt)
// A reliable, ad-free, public API for resolving media streams.
// Implements Multi-Mirror Round-Robin for high availability.

interface CobaltResponse {
  status: 'stream' | 'redirect' | 'picker' | 'error';
  url?: string;
  picker?: any[];
  text?: string;
}

// Expanded list of public Cobalt instances
const MIRRORS = [
  'https://api.cobalt.tools/api/json',           // Primary
  'https://api.wuk.sh/api/json',                 // Backup 1
  'https://cobalt.api.kwiatekmiki.pl/api/json',  // Backup 2
  'https://tools.adolla.net/api/json',           // Backup 3
  'https://api.tik.fail/api/json',               // Backup 4
  'https://cobalt.154.53.53.53.sslip.io/api/json'// IP-based Backup
];

export const resolveVideoUrl = async (youtubeUrl: string, log: (msg: string, type?: 'info'|'warning'|'error'|'success') => void): Promise<string> => {
  let lastError: Error | null = null;

  log(`[NET] Initializing stream resolution sequence for target: ${youtubeUrl}`, 'info');

  for (const mirror of MIRRORS) {
    try {
      const hostname = new URL(mirror).hostname;
      log(`[NET] Pinging mirror node: ${hostname}...`, 'info');
      
      const response = await fetch(mirror, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          url: youtubeUrl,
          vQuality: '1080',
          codec: 'h264',
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: CobaltResponse = await response.json();

      if (data.status === 'error') {
        const errorText = data.text || "Unknown API error";
        log(`[NET] Mirror ${hostname} rejected request: ${errorText}`, 'warning');
        
        // Strict check for the YouTube restriction error provided by the user
        // Matching keywords "youtube downloading is temporarily disabled"
        if (errorText.toLowerCase().includes("youtube downloading is temporarily disabled")) {
           log(`[NET] CRITICAL: Global restriction detected on ${hostname}.`, 'error');
           throw new Error("YOUTUBE_RESTRICTED"); 
        }

        throw new Error(errorText);
      }

      if (data.url) {
        log(`[NET] Stream locked via ${hostname}.`, 'success');
        return data.url;
      }

      if (data.picker && data.picker.length > 0) {
        log(`[NET] Stream locked via picker (${hostname}).`, 'success');
        return data.picker[0].url;
      }

      throw new Error("No URL in response");

    } catch (error: any) {
      // If we flagged it as critical restricted, stop the loop and propagate immediately
      if (error.message === "YOUTUBE_RESTRICTED") {
         throw error;
      }

      log(`[NET] Connection failed to ${mirror}: ${error.message}`, 'warning');
      lastError = error;
      // Continue to next mirror
    }
  }

  log(`[NET] FATAL: All mirror nodes unresponsive or blocked.`, 'error');
  throw new Error("ALL_MIRRORS_FAILED");
};
