export type OsuCourseTag = 'Overview' | 'ENGR 201' | 'ENGR 202' | 'ENGR 203' | 'Capstone';

export interface SlideDefinition {
  id: string;
  index: number; // 1-based display number
  courseTag: OsuCourseTag;
  title: string;
  subtitle: string;
  keyTakeaways: string[];
  engineeringLink: {
    badge: string;
    title: string;
    summary: string;
  };
  studyNotes: {
    softwareAnalogy: string;
    osuReference: string;
    pitfallWarning: string;
  };
  hasScope?: boolean;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
}

export interface QuizQuestion {
  id: string;
  relatedSlideIndex: number; // 0-based slide index for quick jump-back
  courseTag: OsuCourseTag;
  scenario: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseMetadata {
  id: string;
  code: string;
  school: string;
  title: string;
  subtitle: string;
  status: 'ready' | 'planned';
  slideCount: number;
  tags: string[];
}
