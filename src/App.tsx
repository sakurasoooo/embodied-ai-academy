import { useCallback, useEffect, useState } from 'react';
import { SlideDeckShell } from './components/SlideDeckShell';
import { COURSE_REGISTRY } from './courses/registry';
import { ENGR_SLIDES } from './courses/engr201/slidesData';
import { Engr201CourseView } from './courses/engr201/Engr201CourseView';

function readInitialSlideIndex(): number {
  const hash = window.location.hash;
  const match = hash.match(/slide=(\d+)/i);
  if (match) {
    const oneBased = parseInt(match[1], 10);
    if (oneBased >= 1 && oneBased <= ENGR_SLIDES.length) {
      return oneBased - 1;
    }
  }
  return 0;
}

export default function App() {
  const [currentIndex, setCurrentIndex] = useState<number>(readInitialSlideIndex);
  const [resetCounter, setResetCounter] = useState(0);

  const activeCourse = COURSE_REGISTRY[0];

  const handleSelectSlide = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(ENGR_SLIDES.length - 1, idx));
    setCurrentIndex(clamped);
    window.history.replaceState(null, '', `#slide=${clamped + 1}`);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setCurrentIndex(readInitialSlideIndex());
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
      slides={ENGR_SLIDES}
      currentIndex={currentIndex}
      onSelectSlide={handleSelectSlide}
      onResetLab={handleResetLab}
    >
      <Engr201CourseView
        currentIndex={currentIndex}
        resetCounter={resetCounter}
        onSelectSlide={handleSelectSlide}
      />
    </SlideDeckShell>
  );
}
