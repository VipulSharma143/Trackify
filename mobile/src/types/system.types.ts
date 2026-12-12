// Contracts for /api/system/* endpoints.
export type SystemInfoResponse = {
  applicationName: string;
  runtime: string;
  version: string;
  environment: string;
  apiVersion: string;
};

export type MongoStorageOverviewResponse = {
  status: 'Healthy' | 'Unhealthy';
  provider: string;
  databaseName: string;
  latencyMs: number | null;
  existingCollections: string[];
  syncReadyCollections: string[];
  timestamp: string;
};
