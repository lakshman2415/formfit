/**
 * Google AdSense configuration helpers.
 * Keeps site ownership verification separate from ad script/slot rendering,
 * and rejects missing or placeholder configuration.
 */

const VALID_PUBLISHER_ID = /^ca-pub-\d{10,20}$/;
const PLACEHOLDER_PUB_PATTERN = /(0{6,}|123456|xxxx|placeholder)/i;

// Authorized FormFit AdSense publisher ID provided by the account holder.
// Env var NEXT_PUBLIC_ADSENSE_PUBLISHER_ID overrides this (set to "off" to disable).
const AUTHORIZED_PUBLISHER_ID = "ca-pub-2616048279001443";

export interface AdSenseConfig {
  /** Validated ca-pub-... ID for verification meta tag and script, or null if unconfigured. */
  publisherId: string | null;
  /** Whether ad scripts and ad slots are explicitly enabled after site approval. */
  adsEnabled: boolean;
  /** Optional display ad slot ID for non-intrusive guide sections. */
  guideSlotId: string | null;
  /** Plain-text ads.txt content if configured, or null. */
  adsTxtContent: string | null;
}

export function isValidPublisherId(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (PLACEHOLDER_PUB_PATTERN.test(trimmed)) return false;
  return VALID_PUBLISHER_ID.test(trimmed);
}

export function getAdSenseConfig(): AdSenseConfig {
  const envPubId = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID?.trim();
  const rawPubId =
    envPubId === "off" || envPubId === "disabled"
      ? undefined
      : envPubId || AUTHORIZED_PUBLISHER_ID;
  const publisherId = isValidPublisherId(rawPubId) ? rawPubId : null;

  const adsEnabled =
    Boolean(publisherId) &&
    process.env.NEXT_PUBLIC_ADSENSE_ENABLE_ADS?.trim().toLowerCase() === "true";

  const rawSlot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDE?.trim();
  const guideSlotId =
    adsEnabled && rawSlot && /^\d{6,20}$/.test(rawSlot) ? rawSlot : null;

  const rawAdsTxt = process.env.ADSENSE_ADS_TXT?.trim();
  const adsTxtContent =
    rawAdsTxt && !PLACEHOLDER_PUB_PATTERN.test(rawAdsTxt) ? rawAdsTxt : null;

  return {
    publisherId,
    adsEnabled,
    guideSlotId,
    adsTxtContent,
  };
}
