export const CAMPAIGN_TYPES = [
  "SOCIAL_MEDIA",
  "OFFLINE",
  "EMAIL",
  "INFLUENCER",
  "PAID_ADS",
  "CONTENT",
  "EVENT",
  "OTHER",
] as const;

// Singular — for the campaign-type dropdown/badge.
export const CAMPAIGN_TYPE_LABELS: Record<string, string> = {
  SOCIAL_MEDIA: "Social Media",
  OFFLINE: "Offline Marketing",
  EMAIL: "Email",
  INFLUENCER: "Influencer",
  PAID_ADS: "Paid Ads",
  CONTENT: "Content",
  EVENT: "Event",
  OTHER: "Other",
};

// Plural — for grouped section headers.
export const CAMPAIGN_TYPE_GROUP_LABELS: Record<string, string> = {
  SOCIAL_MEDIA: "Social Media",
  OFFLINE: "Offline Marketing",
  EMAIL: "Email",
  INFLUENCER: "Influencer",
  PAID_ADS: "Paid Ads",
  CONTENT: "Content",
  EVENT: "Events",
  OTHER: "Other",
};

export const CAMPAIGN_STATUSES = [
  "IDEA",
  "PLANNED",
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
] as const;

export function campaignTypeLabel(type: string): string {
  return CAMPAIGN_TYPE_LABELS[type] ?? type;
}

export function campaignTypeGroupLabel(type: string): string {
  return CAMPAIGN_TYPE_GROUP_LABELS[type] ?? type;
}
