import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { ResponsiveContainer } from 'recharts';

interface MeasuredChartBoxProps {
  height: number;
  className?: string;
  children: ReactElement;
}

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Ensures Recharts ResponsiveContainer only mounts once its wrapper has
 * measurable, strictly positive width and height. Handles initial layout,
 * view switching, window resizing, and hidden containers safely without
 * suppressing console warnings.
 */
export function MeasuredChartBox({ height, className = '', children }: MeasuredChartBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  useIsomorphicLayoutEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const updateSize = () => {
      const rect = node.getBoundingClientRect();
      const nextWidth = Math.floor(rect.width);
      const nextHeight = Math.floor(rect.height);
      setSize((prev) =>
        prev.width === nextWidth && prev.height === nextHeight
          ? prev
          : { width: nextWidth, height: nextHeight }
      );
    };

    updateSize();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateSize);
      return () => window.removeEventListener('resize', updateSize);
    }

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  const hasValidSize = size.width > 0 && size.height > 0;
  const chartHeight = hasValidSize ? Math.max(height, size.height) : height;

  return (
    <div ref={containerRef} className={`w-full min-w-0 ${className}`}>
      {hasValidSize ? (
        <ResponsiveContainer
          width="100%"
          height={chartHeight}
          minWidth={1}
          minHeight={height}
          initialDimension={{ width: size.width, height: chartHeight }}
        >
          {children}
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}
