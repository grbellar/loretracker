// API Response Types

export interface HealthResponse {
  status: string;
  message: string;
  version: string;
}

export interface TestData {
  message: string;
  timestamp: string;
}

export interface TestResponse {
  status: string;
  data: TestData;
}
