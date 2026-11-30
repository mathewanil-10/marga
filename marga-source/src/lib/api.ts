export interface JourneyRequest {
  source: string;
  destination: string;
  preference: string;
}

export interface TransportOption {
  mode: string;
  name: string;
  estimated_time_minutes: number;
  estimated_cost_inr: number;
  delay_risk: string;
  data_source: string;
  description?: string;
}

export interface JourneyResponse {
  success: boolean;
  id: string;
  source: string;
  destination: string;
  distanceKm: number;
  durationMinutes: number;
  selectedPreference: string;
  transport_options: TransportOption[];
  recommendation: {
    recommended_mode: string;
    reasoning: string;
    metrics: {
      time_saved_minutes: number;
      cost_difference_inr: number;
    };
  };
  costs: Record<string, number>;
}

export async function fetchJourney(request: JourneyRequest): Promise<JourneyResponse> {
  const response = await fetch("http://localhost:8000/api/journey", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "Failed to fetch journey data");
  }

  return response.json();
}
