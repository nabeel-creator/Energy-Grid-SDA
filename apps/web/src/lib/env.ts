export const APP_ENV = {
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000",
  appName:
    process.env.NEXT_PUBLIC_APP_NAME ??
    "National Energy Grid Management & Demand Response Platform",
} as const;
