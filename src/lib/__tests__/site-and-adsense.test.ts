import { afterEach, describe, expect, it } from "vitest";
import { getAdSenseConfig, isValidPublisherId } from "../adsense";
import { getCanonicalUrl, getContactEmail, getSiteUrl } from "../site-config";

describe("site-config and adsense configuration", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("returns null when no site URL is configured and rejects placeholders", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    delete process.env.VERCEL_URL;
    expect(getSiteUrl()).toBeNull();
    expect(getCanonicalUrl("/image-to-pdf")).toBeUndefined();

    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    expect(getSiteUrl()).toBeNull();

    process.env.NEXT_PUBLIC_SITE_URL = "https://formfit-app.vercel.app/";
    expect(getSiteUrl()).toBe("https://formfit-app.vercel.app");
    expect(getCanonicalUrl("/image-to-pdf")).toBe(
      "https://formfit-app.vercel.app/image-to-pdf"
    );
  });

  it("never invents a contact email when unset or placeholder", () => {
    delete process.env.NEXT_PUBLIC_CONTACT_EMAIL;
    expect(getContactEmail()).toBeNull();

    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "support@example.com";
    expect(getContactEmail()).toBeNull();

    process.env.NEXT_PUBLIC_CONTACT_EMAIL = "help@formfit-site.org";
    expect(getContactEmail()).toBe("help@formfit-site.org");
  });

  it("keeps AdSense verification separate from ad rendering and rejects placeholders", () => {
    expect(isValidPublisherId("ca-pub-0000000000000000")).toBe(false);
    expect(isValidPublisherId("ca-pub-1234567890123456")).toBe(false);
    expect(isValidPublisherId("ca-pub-2616048279001443")).toBe(true);

    // Defaults to authorized publisher ID for verification only (adsEnabled=false)
    delete process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID;
    delete process.env.NEXT_PUBLIC_ADSENSE_ENABLE_ADS;
    const defaultConfig = getAdSenseConfig();
    expect(defaultConfig.publisherId).toBe("ca-pub-2616048279001443");
    expect(defaultConfig.adsEnabled).toBe(false);

    // Can be explicitly disabled
    process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID = "off";
    expect(getAdSenseConfig().publisherId).toBeNull();

    process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID = "ca-pub-2616048279001443";
    process.env.NEXT_PUBLIC_ADSENSE_ENABLE_ADS = "true";
    process.env.ADSENSE_ADS_TXT =
      "google.com, pub-2616048279001443, DIRECT, f08c47fec0942fa0";
    const enabled = getAdSenseConfig();
    expect(enabled.adsEnabled).toBe(true);
    expect(enabled.adsTxtContent).toContain("pub-2616048279001443");
  });
});
