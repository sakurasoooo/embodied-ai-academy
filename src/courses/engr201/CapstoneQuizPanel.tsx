import { ENGR_QUIZ_QUESTIONS } from './slidesData';
import { CourseQuizPanel } from '../../components/CourseQuizPanel';

interface CapstoneQuizPanelProps {
  onJumpToSlide: (slideIndex: number) => void;
  onSelectCourse?: (courseId: string) => void;
}

export function CapstoneQuizPanel({
  onJumpToSlide,
  onSelectCourse,
}: CapstoneQuizPanelProps) {
  return (
    <CourseQuizPanel
      courseTitle="ENGR 201–203 工程排障通关自测"
      questions={ENGR_QUIZ_QUESTIONS}
      activeCourseId="osu-engr-201-203"
      onJumpToSlide={onJumpToSlide}
      onSelectCourse={onSelectCourse}
    />
  );
}
