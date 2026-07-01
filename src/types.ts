export interface Demographics {
  age: string;
  gender: string;
  duration: string;
}

export interface Condition {
  name: string;
  probability: string;
  explanation: string;
}

export interface MedicationSuggestion {
  name: string;
  purpose: string;
  instructions: string;
}

export interface RecommendedSpecialist {
  specialty: string;
  reason: string;
  alternative?: string;
}

export interface AssessmentInfo {
  severity: string;
  urgency: string;
  guideline: string;
}

export interface AnalysisResponse {
  possibleConditions: Condition[];
  medicationSuggestions: MedicationSuggestion[];
  recommendedSpecialist: RecommendedSpecialist;
  assessment: AssessmentInfo;
  followUpQuestions: string[];
  disclaimer: string;
}

export interface SavedAssessment {
  id: string;
  date: string;
  symptoms: string[];
  customSymptoms: string;
  demographics: Demographics;
  result: AnalysisResponse;
}
