import { useCallback, useEffect, useState } from 'react';
import { SlideDeckShell } from './components/SlideDeckShell';
import { COURSE_REGISTRY } from './courses/registry';
import { ENGR_SLIDES } from './courses/engr201/slidesData';
import { Engr201CourseView } from './courses/engr201/Engr201CourseView';
import { EECS149_SLIDES } from './courses/eecs149/slidesData';
import { Eecs149CourseView } from './courses/eecs149/Eecs149CourseView';
import { ROS2_SLIDES } from './courses/ros2dds/slidesData';
import { Ros2DdsCourseView } from './courses/ros2dds/Ros2DdsCourseView';
import type { SlideDefinition } from './types/course';

type ReadyCourseId = 'osu-engr-201-203' | 'ucb-eecs-149' | 'ros2-dds-internals';

const SLIDES_BY_COURSE: Record<ReadyCourseId, SlideDefinition[]> = {
  'osu-engr-201-203': ENGR_SLIDES,
  'ucb-eecs-149': EECS149_SLIDES,
  'ros2-dds-internals': ROS2_SLIDES,
};

function isReadyCourseId(id: string | null | undefined): id is ReadyCourseId {
  return (
    id === 'osu-engr-201-203' ||
    id === 'ucb-eecs-149' ||
    id === 'ros2-dds-internals'
  );
}

function readRouteFromHash(): { courseId: ReadyCourseId; slideIndex: number } {
  const hash = window.location.hash;
  const courseMatch = hash.match(/course=([a-z0-9-]+)/i);
  const courseId: ReadyCourseId = isReadyCourseId(courseMatch?.[1])
    ? courseMatch![1]
    : 'osu-engr-201-203';

  const slides = SLIDES_BY_COURSE[courseId];
  const slideMatch = hash.match(/slide=(\d+)/i);
  if (slideMatch) {
    const oneBased = parseInt(slideMatch[1], 10);
    if (oneBased >= 1 && oneBased <= slides.length) {
      return { courseId, slideIndex: oneBased - 1 };
    }
  }
  return { courseId, slideIndex: 0 };
}

function writeHash(courseId: ReadyCourseId, slideIndex: number) {
  window.history.replaceState(null, '', `#course=${courseId}&slide=${slideIndex + 1}`);
}

export default function App() {
  const initial = readRouteFromHash();
  const [activeCourseId, setActiveCourseId] = useState<ReadyCourseId>(initial.courseId);
  const [currentIndex, setCurrentIndex] = useState<number>(initial.slideIndex);
  const [resetCounter, setResetCounter] = useState(0);

  const activeCourse =
    COURSE_REGISTRY.find((c) => c.id === activeCourseId) ?? COURSE_REGISTRY[0];
  const slides = SLIDES_BY_COURSE[activeCourseId];

  const handleSelectSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      setCurrentIndex(clamped);
      writeHash(activeCourseId, clamped);
    },
    [activeCourseId, slides.length]
  );

  const handleSelectCourse = useCallback((courseId: string) => {
    if (!isReadyCourseId(courseId)) return;
    setActiveCourseId(courseId);
    setCurrentIndex(0);
    setResetCounter(0);
    writeHash(courseId, 0);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const next = readRouteFromHash();
      setActiveCourseId(next.courseId);
      setCurrentIndex(next.slideIndex);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleResetLab = useCallback(() => {
    setResetCounter((c) => c + 1);
  }, []);

  return (
    <SlideDeckShell
      courses={COURSE_REGISTRY}
      activeCourse={activeCourse}
      slides={slides}
      currentIndex={currentIndex}
      onSelectSlide={handleSelectSlide}
      onSelectCourse={handleSelectCourse}
      onResetLab={handleResetLab}
    >
      {activeCourseId === 'osu-engr-201-203' ? (
        <Engr201CourseView
          key="osu-engr-201-203"
          currentIndex={currentIndex}
          resetCounter={resetCounter}
          onSelectSlide={handleSelectSlide}
          onSelectCourse={handleSelectCourse}
        />
      ) : activeCourseId === 'ucb-eecs-149' ? (
        <Eecs149CourseView
          key="ucb-eecs-149"
          currentIndex={currentIndex}
          resetCounter={resetCounter}
          onSelectSlide={handleSelectSlide}
          onSelectCourse={handleSelectCourse}
        />
      ) : (
        <Ros2DdsCourseView
          key="ros2-dds-internals"
          currentIndex={currentIndex}
          resetCounter={resetCounter}
          onSelectSlide={handleSelectSlide}
          onSelectCourse={handleSelectCourse}
        />
      )}
    </SlideDeckShell>
  );
}
