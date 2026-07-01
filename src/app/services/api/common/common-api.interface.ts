export interface City {
  id: number;
  cityName: string;
  createdBy: number;
  active: string | null;
  createdDt: string;
}

export interface CityApiResponse {
  success: boolean;
  result: City[];
}
